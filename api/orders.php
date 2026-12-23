<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(['error' => 'Metode HTTP tidak didukung.'], 405);
}

$user = requireLogin();
requireCsrf();
if (($user['role'] ?? '') !== 'buyer') {
    respond(['error' => 'Hanya pembeli yang dapat membuat pesanan.'], 403);
}
$input = requestJson();
$action = (string)($input['action'] ?? 'create');
$pdo = database();

try {
    $pdo->beginTransaction();
    if ($action === 'pay') {
        $checkoutId = substr(trim((string)($input['checkoutId'] ?? '')), 0, 40);
        $orderId = substr(trim((string)($input['orderId'] ?? '')), 0, 40);
        if ($checkoutId === '' && $orderId === '') {
            respond(['error' => 'ID pesanan tidak valid.'], 422);
        }
        $query = $checkoutId !== ''
            ? "SELECT * FROM orders WHERE checkout_id = ? AND user_id = ? AND status<>'Dibatalkan' FOR UPDATE"
            : 'SELECT * FROM orders WHERE id = ? AND user_id = ? FOR UPDATE';
        $statement = $pdo->prepare($query);
        $statement->execute([$checkoutId !== '' ? $checkoutId : $orderId, (string)$user['id']]);
        $orders = $statement->fetchAll();
        if (!$orders || array_filter($orders, static fn(array $order): bool =>
            $order['payment_method'] === 'COD' || $order['status'] === 'Dibatalkan'
            || ($order['payment_status'] !== 'Dibayar' && $order['status'] !== 'Belum Dibayar')
        )) {
            respond(['error' => 'Pesanan tidak dapat dibayar. Periksa kembali status pesanan.'], 409);
        }
        $unpaid = array_filter($orders, static fn(array $order): bool => $order['payment_status'] !== 'Dibayar');
        if (!$unpaid) {
            $pdo->commit();
            respond(['paid' => true, 'alreadyPaid' => true]);
        }
        $receipt = 'STR-' . strtoupper(bin2hex(random_bytes(5)));
        $amount = array_sum(array_map(static fn(array $order): int => (int)$order['total'], $orders));
        $update = $pdo->prepare(
            "UPDATE orders SET status='Dikemas', payment_status='Dibayar', receipt_code=?, checkout_total=?,
                paid_at=CURRENT_TIMESTAMP, sold_counted=1 WHERE id=? AND status='Belum Dibayar' AND payment_status<>'Dibayar'"
        );
        $itemQuery = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
        $stockUpdate = $pdo->prepare('UPDATE products SET sold=sold+? WHERE id=?');
        $history = $pdo->prepare('INSERT INTO order_history (order_id,status,changed_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
        foreach ($unpaid as $order) {
            $update->execute([$receipt, $amount, $order['id']]);
            $itemQuery->execute([$order['id']]);
            foreach ($itemQuery->fetchAll() as $item) {
                $stockUpdate->execute([$item['quantity'], $item['product_id']]);
            }
            $history->execute([$order['id'], 'Pembayaran dikonfirmasi']);
            $history->execute([$order['id'], 'Pesanan dikemas']);
        }
        $pdo->commit();
        respond(['paid' => true, 'receiptCode' => $receipt, 'total' => $amount]);
    }

    if ($action !== 'create') respond(['error' => 'Aksi pesanan tidak valid.'], 422);
    $items = $input['items'] ?? null;
    $recipientName = $input['recipientName'] ?? $user['name'] ?? '';
    $recipientPhone = $input['recipientPhone'] ?? $user['phone'] ?? '';
    if (!is_string($recipientName) || !is_string($recipientPhone)
        || !preg_match('/^.{1,120}$/uD', trim($recipientName))
        || !isValidPhone($recipientPhone)) {
        respond(['error' => 'Nama atau nomor telepon penerima tidak valid.'], 422);
    }
    $address = trim((string)($input['shippingAddress'] ?? ''));
    $payment = (string)($input['paymentMethod'] ?? '');
    $note = trim((string)($input['note'] ?? ''));
    if (!is_array($items) || !$items || count($items) > 100 || $address === '' || strlen($address) > 500
        || !in_array($payment, ['Transfer Bank', 'E-Wallet', 'COD'], true) || strlen($note) > 1000) {
        respond(['error' => 'Data checkout tidak valid.'], 422);
    }
    $setting = $pdo->prepare('SELECT setting_value FROM site_settings WHERE setting_key = ?');
    $setting->execute(['siteSettings']);
    $settings = json_decode((string)$setting->fetchColumn(), true) ?: [];
    $shippingPerStore = max(0, (int)($settings['shippingCostPerStore'] ?? 10000));
    $buyNow = ($input['buyNow'] ?? false) === true;
    if (!$buyNow) {
        // Lock in the same order as cart updates, before locking products.
        $cart = $pdo->prepare('SELECT product_id, quantity FROM cart_items WHERE user_id=? FOR UPDATE');
        $cart->execute([(string)$user['id']]);
        $cartItems = $cart->fetchAll(PDO::FETCH_KEY_PAIR);
    }
    $groups = [];
    $productQuery = $pdo->prepare(
        'SELECT id, name, seller_id, price, stock FROM products WHERE id = ? AND is_published = 1 FOR UPDATE'
    );
    $seen = [];
    foreach ($items as $item) {
        $productId = filter_var($item['productId'] ?? null, FILTER_VALIDATE_INT);
        $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_FLOAT);
        if (!$productId || is_bool($item['productId']) || isset($seen[$productId])
            || $quantity === false || is_bool($item['quantity']) || $quantity < 0.1 || $quantity > 10000
            || round($quantity, 1) !== $quantity) {
            respond(['error' => 'Jumlah produk checkout harus kelipatan 0,1 dan produk tidak boleh berulang.'], 422);
        }
        $seen[$productId] = $quantity;
        $productQuery->execute([$productId]);
        $product = $productQuery->fetch();
        if (!$product || (float)$product['stock'] < $quantity) {
            respond(['error' => 'Stok produk berubah. Periksa kembali keranjang Anda.'], 409);
        }
        $sellerId = (int)$product['seller_id'];
        $groups[$sellerId][] = [
            'productId' => (int)$product['id'], 'sellerId' => $sellerId,
            'name' => $product['name'], 'price' => (int)$product['price'],
            'quantity' => (float)$quantity, 'subtotal' => (int)round($product['price'] * $quantity),
        ];
    }

    if (!$buyNow) {
        foreach ($seen as $productId => $quantity) {
            if ((float)($cartItems[$productId] ?? 0) !== $quantity) {
                respond(['error' => 'Keranjang berubah. Muat ulang sebelum checkout.'], 409);
            }
        }
        if (count($seen) !== count($cartItems)) {
            respond(['error' => 'Keranjang berubah. Muat ulang sebelum checkout.'], 409);
        }
    }

    $sellerStateQuery = $pdo->prepare('SELECT is_suspended, is_verified, shop_name FROM sellers WHERE id = ? LOCK IN SHARE MODE');
    foreach (array_keys($groups) as $groupId) {
        $sellerStateQuery->execute([(int)$groupId]);
        $sellerState = $sellerStateQuery->fetch();
        if (($settings['requireVerification'] ?? false) === true && empty($sellerState['is_verified'])) {
            respond(['error' => 'Toko belum terverifikasi. Periksa kembali keranjang.'], 409);
        }
        if (!$sellerState || (bool)$sellerState['is_suspended']) {
            throw new RuntimeException('Toko "' . ($sellerState['shop_name'] ?? ''). '" sedang ditangguhkan dan tidak dapat menerima pesanan baru.');
        }
    }

    $checkoutId = 'CHK-' . bin2hex(random_bytes(8));
    $checkoutTotal = 0;
    foreach ($groups as $group) {
        $checkoutTotal += array_sum(array_column($group, 'subtotal')) + $shippingPerStore;
    }
    if (isset($input['expectedTotal']) && $input['expectedTotal'] !== $checkoutTotal) {
        respond(['error' => 'Harga atau ongkir berubah. Muat ulang untuk memeriksa total terbaru.'], 409);
    }
    $ids = [];
    $insertOrder = $pdo->prepare(
        'INSERT INTO orders
         (id,user_id,seller_id,shipping_address,payment_method,note,subtotal,shipping_cost,total,status,stock_deducted,
          checkout_id,checkout_total,receipt_code,payment_status,sold_counted,recipient_name,recipient_phone,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)'
    );
    $insertItem = $pdo->prepare(
        'INSERT INTO order_items (order_id,product_id,seller_id,product_name,price,quantity,subtotal) VALUES (?,?,?,?,?,?,?)'
    );
    $decrement = $pdo->prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?');
    $insertHistory = $pdo->prepare('INSERT INTO order_history (order_id,status,changed_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
    foreach ($groups as $sellerId => $group) {
        $subtotal = array_sum(array_column($group, 'subtotal'));
        $total = $subtotal + $shippingPerStore;
        $id = 'ORD-' . date('ymdHis') . '-' . strtoupper(bin2hex(random_bytes(3)));
        $status = $payment === 'COD' ? 'Dikemas' : 'Belum Dibayar';
        $receiptCode = $payment === 'COD' ? 'STR-' . strtoupper(bin2hex(random_bytes(4))) : '';
        $paymentStatus = $payment === 'COD' ? 'Bayar saat pesanan diterima' : 'Menunggu Pembayaran';
        $insertOrder->execute([
            $id, (string)$user['id'], $sellerId, $address, $payment, $note, $subtotal, $shippingPerStore,
            $total, $status, 1, $checkoutId, $checkoutTotal, $receiptCode, $paymentStatus, 0,
            trim($recipientName), trim($recipientPhone),
        ]);
        foreach ($group as $item) {
            $insertItem->execute([
                $id, $item['productId'], $sellerId, $item['name'], $item['price'], $item['quantity'], $item['subtotal'],
            ]);
            $decrement->execute([$item['quantity'], $item['productId'], $item['quantity']]);
            if ($decrement->rowCount() !== 1) {
                throw new RuntimeException('Stok berubah saat checkout.');
            }
        }
        $insertHistory->execute([$id, 'Pesanan dibuat']);
        if ($payment === 'COD') $insertHistory->execute([$id, 'Pesanan dikemas']);
        $ids[] = $id;
    }
    if (!$buyNow) {
        $clearCart = $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?');
        $clearCart->execute([(string)$user['id']]);
    }
    $pdo->commit();
    respond(['created' => true, 'checkoutId' => $checkoutId, 'orderIds' => $ids, 'total' => $checkoutTotal], 201);
} catch (Throwable $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Order operation failed: ' . $error->getMessage());
    respond(['error' => $error instanceof RuntimeException ? $error->getMessage() : 'Pesanan tidak dapat diproses. Coba kembali.'], 409);
}
