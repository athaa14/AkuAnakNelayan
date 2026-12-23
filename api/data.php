<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

function jsonValue(mixed $value): mixed
{
    if (is_string($value)) {
        $decoded = json_decode($value, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            return $decoded;
        }
    }
    return $value;
}

function numericId(mixed $id): int|string
{
    return ctype_digit((string)$id) ? (int)$id : (string)$id;
}

function snapshot(PDO $pdo): array
{
    $user = currentUser();
    $role = $user['role'] ?? '';
    // Keep the full snapshot for clients that don't request a particular page.
    $page = $_GET['page'] ?? null;
    $needsOrders = $page === null || in_array($page, [
        'orders.html', 'order-detail.html', 'payment.html', 'admin-dashboard.html', 'admin-orders.html',
        'admin-order-detail.html', 'admin-reports.html', 'seller-dashboard.html', 'seller-orders.html',
        'seller-order-detail.html', 'seller-reports.html', 'seller-products.html',
    ], true);
    $needsReviews = $page === null || in_array($page, ['product-detail.html', 'order-detail.html', 'admin-reviews.html'], true);
    $products = [];
    if (in_array($page, ['login.html', 'register.html', 'content.html', 'admin-settings.html', 'admin-content.html'], true)) {
        $productRows = [];
    } elseif ($role === 'admin') {
        $productRows = $pdo->query('SELECT * FROM products ORDER BY id')->fetchAll();
    } elseif ($role === 'seller') {
        $statement = $pdo->prepare(
            'SELECT * FROM products WHERE is_published = 1 OR seller_id = ? ORDER BY id'
        );
        $statement->execute([(int)($user['sellerId'] ?? 0)]);
        $productRows = $statement->fetchAll();
    } else {
        $productRows = $pdo->query(
            'SELECT p.* FROM products p JOIN sellers s ON s.id = p.seller_id
             WHERE p.is_published = 1 AND s.is_suspended = 0 ORDER BY p.id'
        )->fetchAll();
    }
    foreach ($productRows as $row) {
        $products[] = [
            'id' => (int)$row['id'], 'name' => $row['name'], 'category' => $row['category'],
            'price' => (float)$row['price'], 'stock' => (float)$row['stock'], 'stockUnit' => $row['stock_unit'],
            'freshness' => $row['freshness'], 'catchDate' => $row['catch_date'],
            'catchTime' => substr((string)$row['catch_time'], 0, 5), 'catchLocation' => $row['catch_location'],
            'description' => $row['description'], 'image' => $row['image'],
            'proofImages' => jsonValue($row['proof_images']) ?: [$row['image']],
            'sellerId' => (int)$row['seller_id'], 'isPublished' => (bool)$row['is_published'],
            'isAvailable' => (float)$row['stock'] > 0, 'rating' => (float)$row['rating'], 'sold' => (float)$row['sold'],
        ];
    }
    $sellers = [];
    foreach ($pdo->query('SELECT * FROM sellers ORDER BY id')->fetchAll() as $row) {
        $sellers[] = [
            'id' => (int)$row['id'], 'ownerUserId' => numericId($row['owner_user_id']),
            'shopName' => $row['shop_name'], 'ownerName' => $row['owner_name'], 'location' => $row['location'],
            'phone' => $row['phone'], 'rating' => (float)$row['rating'], 'totalProducts' => (int)$row['total_products'],
            'isVerified' => (bool)$row['is_verified'], 'description' => $row['description'], 'image' => $row['image'],
            'isSuspended' => (bool)($row['is_suspended'] ?? false),
            'suspensionReason' => (string)($row['suspension_reason'] ?? ''),
            'suspendedAt' => $row['suspended_at'] ?? null,
            'joinedAt' => $row['joined_at'],
        ];
    }
    $users = [];
    if ($role === 'admin' || $role === 'seller') {
        $sellerBuyerIds = [];
        if ($role === 'seller') {
            $buyerStatement = $pdo->prepare('SELECT DISTINCT user_id FROM orders WHERE seller_id = ?');
            $buyerStatement->execute([(int)($user['sellerId'] ?? 0)]);
            $sellerBuyerIds = array_fill_keys(
                array_map('strval', $buyerStatement->fetchAll(PDO::FETCH_COLUMN)),
                true
            );
        }
        $userRows = $pdo->query(
            'SELECT u.id, u.name, u.email, u.phone, u.address, u.profile_image, u.role, u.is_active, u.created_at, s.id AS seller_id
             FROM users u LEFT JOIN sellers s ON s.owner_user_id = u.id ORDER BY u.created_at'
        )->fetchAll();
        foreach ($userRows as $row) {
            $data = [
                'id' => numericId($row['id']), 'name' => $row['name'], 'email' => $row['email'],
                'phone' => $row['phone'], 'address' => $row['address'], 'profileImage' => $row['profile_image'],
                'role' => $row['role'], 'isActive' => (bool)$row['is_active'],
                'createdAt' => isset($row['created_at']) ? str_replace(' ', 'T', (string)$row['created_at']) : null,
            ];
            if ($row['seller_id'] !== null) {
                $data['sellerId'] = (int)$row['seller_id'];
            }
            if ($role === 'seller') {
                $visibleFields = ['id', 'name', 'role', 'sellerId'];
                if (isset($sellerBuyerIds[(string)$row['id']])) {
                    $visibleFields[] = 'phone';
                }
                $users[] = array_intersect_key($data, array_flip($visibleFields));
            } else {
                $users[] = $data;
            }
        }
        if ($role === 'admin') {
            $users[] = [
                'id' => 'admin', 'name' => 'Administrator',
                'email' => (string)(getenv('APP_ADMIN_EMAIL') ?: ''), 'phone' => '',
                'address' => '', 'profileImage' => '', 'role' => 'admin', 'isActive' => true,
            ];
        }
    } elseif ($user) {
        $users[] = $user;
    }
    $reviews = [];
    $reviewSql = $role === 'admin' ? 'SELECT * FROM reviews ORDER BY id'
        : 'SELECT * FROM reviews WHERE is_hidden = 0 ORDER BY id';
    foreach ($needsReviews ? $pdo->query($reviewSql) : [] as $row) {
        $reviews[] = [
            'id' => (int)$row['id'], 'productId' => (int)$row['product_id'],
            'userId' => $row['user_id'] === null ? null : numericId($row['user_id']),
            'userName' => $row['user_name'], 'rating' => (int)$row['rating'], 'comment' => $row['comment'],
            'date' => $row['review_date'], 'image' => $row['image'], 'isHidden' => (bool)$row['is_hidden'],
        ];
    }

    $orders = [];
    if (!$needsOrders) {
        $statement = null;
    } elseif ($role === 'admin') {
        $statement = $pdo->query('SELECT * FROM orders ORDER BY created_at DESC');
    } elseif ($role === 'seller') {
        $statement = $pdo->prepare('SELECT * FROM orders WHERE seller_id = ? ORDER BY created_at DESC');
        $statement->execute([(int)($user['sellerId'] ?? 0)]);
    } elseif ($user) {
        $statement = $pdo->prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC');
        $statement->execute([(string)$user['id']]);
    } else {
        $statement = null;
    }
    $orderRows = $statement ? $statement->fetchAll() : [];
    $itemsByOrder = $historyByOrder = [];
    // Only fetch children for orders already filtered by the current user's role.
    foreach (array_chunk(array_column($orderRows, 'id'), 500) as $ids) {
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $items = $pdo->prepare("SELECT order_id, product_id, seller_id, product_name, price, quantity, subtotal
            FROM order_items WHERE order_id IN ($placeholders) ORDER BY id");
        $items->execute($ids);
        $itemsByOrder += $items->fetchAll(PDO::FETCH_GROUP | PDO::FETCH_ASSOC);
        $history = $pdo->prepare("SELECT order_id, status, changed_at FROM order_history
            WHERE order_id IN ($placeholders) ORDER BY id");
        $history->execute($ids);
        $historyByOrder += $history->fetchAll(PDO::FETCH_GROUP | PDO::FETCH_ASSOC);
    }
    foreach ($orderRows as $row) {
        $orders[] = [
            'id' => $row['id'], 'userId' => numericId($row['user_id']), 'sellerId' => (int)$row['seller_id'],
            'products' => array_map(static fn(array $item): array => [
                'productId' => (int)$item['product_id'], 'sellerId' => (int)$item['seller_id'],
                'name' => $item['product_name'], 'price' => (float)$item['price'],
                'quantity' => (float)$item['quantity'], 'subtotal' => (float)$item['subtotal'],
            ], $itemsByOrder[$row['id']] ?? []),
            'recipientName' => $row['recipient_name'] ?? '', 'recipientPhone' => $row['recipient_phone'] ?? '',
            'shippingAddress' => $row['shipping_address'], 'paymentMethod' => $row['payment_method'],
            'note' => $row['note'], 'subtotal' => (float)$row['subtotal'],
            'shippingCost' => (float)$row['shipping_cost'], 'total' => (float)$row['total'],
            'status' => $row['status'], 'stockDeducted' => (bool)$row['stock_deducted'],
            'checkoutId' => $row['checkout_id'], 'checkoutTotal' => (int)$row['checkout_total'],
            'receiptCode' => $row['receipt_code'], 'paymentStatus' => $row['payment_status'],
            'paidAt' => $row['paid_at'], 'soldCounted' => (bool)$row['sold_counted'],
            'createdAt' => str_replace(' ', 'T', $row['created_at']),
            'history' => array_map(static fn(array $entry): array => [
                'status' => $entry['status'], 'time' => str_replace(' ', 'T', $entry['changed_at']),
            ], $historyByOrder[$row['id']] ?? []),
        ];
    }

    $cart = [];
    $wishlist = [];
    if ($user && $role === 'buyer') {
        $statement = $pdo->prepare('SELECT product_id, quantity FROM cart_items WHERE user_id = ?');
        $statement->execute([(string)$user['id']]);
        $cart = array_map(static fn(array $row): array => [
            'productId' => (int)$row['product_id'], 'quantity' => (float)$row['quantity'],
        ], $statement->fetchAll());
        $statement = $pdo->prepare('SELECT product_id FROM wishlist_items WHERE user_id = ?');
        $statement->execute([(string)$user['id']]);
        $wishlist = array_map(static fn(array $row): int => (int)$row['product_id'], $statement->fetchAll());
    }

    $reports = [];
    $sellerNotifications = [];
    $reportFields = static fn(array $row, bool $includeReporter): array => [
        'id' => (int)$row['id'], 'targetType' => $row['target_type'], 'targetId' => (int)$row['target_id'],
        'targetName' => $row['target_name'], 'reasonCode' => $row['reason_code'], 'reasonLabel' => $row['reason_label'],
        'detail' => $row['detail'], 'status' => $row['status'], 'adminAction' => $row['admin_action'],
        'adminNote' => $row['admin_note'], 'createdAt' => str_replace(' ', 'T', (string)$row['created_at']),
        'updatedAt' => str_replace(' ', 'T', (string)$row['updated_at']),
    ] + ($includeReporter ? [
        'reporterUserId' => $row['reporter_user_id'] === null ? null : numericId($row['reporter_user_id']),
        'reporterName' => $row['reporter_name'],
        'reviewedBy' => $row['reviewed_by'],
    ] : []);

    if ($role === 'admin') {
        $reportRows = $pdo->query(
            "SELECT * FROM reports
             ORDER BY FIELD(status, 'Baru', 'Diproses', 'Selesai', 'Ditolak'), created_at DESC, id DESC"
        )->fetchAll();
        foreach ($reportRows as $row) {
            $reports[] = $reportFields($row, true);
        }
    } elseif ($role === 'buyer' && $user) {
        $reportQuery = $pdo->prepare('SELECT * FROM reports WHERE reporter_user_id = ? ORDER BY created_at DESC, id DESC');
        $reportQuery->execute([(string)$user['id']]);
        foreach ($reportQuery->fetchAll() as $row) {
            $reports[] = $reportFields($row, true);
        }
    } elseif ($role === 'seller') {
        $sellerId = (int)($user['sellerId'] ?? 0);
        $reportQuery = $pdo->prepare(
            "SELECT * FROM reports
             WHERE (target_type = 'seller' AND target_id = ?)
                OR (target_type = 'product' AND target_id IN (SELECT id FROM products WHERE seller_id = ?))
             ORDER BY created_at DESC, id DESC"
        );
        $reportQuery->execute([$sellerId, $sellerId]);
        foreach ($reportQuery->fetchAll() as $row) {
            $reports[] = $reportFields($row, false);
        }
        $notificationQuery = $pdo->prepare('SELECT * FROM seller_notifications WHERE seller_id = ? ORDER BY created_at DESC, id DESC');
        $notificationQuery->execute([$sellerId]);
        foreach ($notificationQuery->fetchAll() as $row) {
            $sellerNotifications[] = [
                'id' => (int)$row['id'], 'reportId' => (int)$row['report_id'], 'type' => $row['type'],
                'title' => $row['title'], 'message' => $row['message'], 'isRead' => (bool)$row['is_read'],
                'createdAt' => str_replace(' ', 'T', (string)$row['created_at']),
            ];
        }
    }

    $settingsQuery = $pdo->prepare('SELECT setting_value FROM site_settings WHERE setting_key=?');
    $settingsQuery->execute(['siteSettings']);
    $settings = $settingsQuery->fetchColumn();
    $contentQuery = $pdo->prepare('SELECT content_value FROM site_content WHERE content_key=?');
    $contentQuery->execute(['siteContent']);
    $content = $contentQuery->fetchColumn();
    return [
        'categories' => array_column($pdo->query('SELECT name FROM categories ORDER BY name')->fetchAll(), 'name'),
        'products' => $products, 'sellers' => $sellers, 'users' => $users, 'reviews' => $reviews,
        'orders' => $orders, 'cart' => $cart, 'wishlist' => $wishlist,
        'reports' => $reports, 'sellerNotifications' => $sellerNotifications,
        'siteSettings' => jsonValue($settings) ?: [], 'siteContent' => jsonValue($content) ?: [],
        'currentUser' => $user,
        'csrfToken' => $user ? ($_SESSION['csrf_token'] ?? null) : null,
    ];
}

function saveProduct(PDO $pdo, array $product, array $user): int
{
    $id = filter_var($product['id'] ?? 0, FILTER_VALIDATE_INT);
    $sellerId = filter_var($product['sellerId'] ?? null, FILTER_VALIDATE_INT);
    $seller = (int)($user['sellerId'] ?? 0);
    if ($id === false || $id < 0 || $sellerId === false || ($user['role'] === 'seller' && $sellerId !== $seller)) {
        respond(['error' => 'Akses atau ID produk tidak valid.'], 403);
    }
    $name = trim((string)($product['name'] ?? ''));
    $category = trim((string)($product['category'] ?? ''));
    $price = filter_var($product['price'] ?? null, FILTER_VALIDATE_INT);
    $stock = filter_var($product['stock'] ?? null, FILTER_VALIDATE_INT);
    $image = trim((string)($product['image'] ?? ''));
    $date = (string)($product['catchDate'] ?? '');
    $time = (string)($product['catchTime'] ?? '');
    if ($time === '') $time = (new DateTime('now', new DateTimeZone('Asia/Jakarta')))->format('H:i');
    $stockUnit = (string)($product['stockUnit'] ?? 'kg');
    $freshness = (string)($product['freshness'] ?? 'Segar');
    $catchLocation = trim((string)($product['catchLocation'] ?? ''));
    $description = (string)($product['description'] ?? '');
    $validDate = DateTime::createFromFormat('!Y-m-d', $date);
    $dateErrors = DateTime::getLastErrors();
    $validTime = DateTime::createFromFormat('!H:i', $time);
    $timeErrors = DateTime::getLastErrors();
    $proofImages = $product['proofImages'] ?? [$image];
    $validProofImages = is_array($proofImages) && count($proofImages) <= 6;
    if ($validProofImages) {
        foreach ($proofImages as $proofImage) {
            if (!is_string($proofImage) || strlen($proofImage) > 500 || !isValidProductImageReference($proofImage)) {
                $validProofImages = false;
                break;
            }
        }
    }
    $todayWib = (new DateTime('now', new DateTimeZone('Asia/Jakarta')))->format('Y-m-d');
    if ($name === '' || strlen($name) > 80 || $price === false || $price < 1 || $stock === false || $stock < 0
        || !in_array($stockUnit, ['kg', 'ton'], true)
        || !in_array($freshness, ['Sangat Segar', 'Segar', 'Perlu Segera Diolah'], true)
        || !$validDate || $validDate->format('Y-m-d') !== $date
        || ($dateErrors !== false && ($dateErrors['warning_count'] || $dateErrors['error_count']))
        || $date > $todayWib
        || !$validTime || $validTime->format('H:i') !== $time
        || ($timeErrors !== false && ($timeErrors['warning_count'] || $timeErrors['error_count']))
        || $catchLocation === '' || strlen($catchLocation) > 120 || strlen($description) > 600
        || !isValidProductImageReference($image) || strlen($image) > 500 || !$validProofImages) {
        $message = $date > $todayWib ? 'Tanggal tangkapan tidak boleh lebih dari hari ini.' : 'Data produk tidak valid.';
        respond(['error' => $message], 422);
    }
    $values = [
        $name, $category, $price, $stock, $stockUnit,
        $freshness, $date, $time . ':00',
        $catchLocation, $description, $image,
        json_encode($proofImages, JSON_THROW_ON_ERROR), $sellerId,
        array_key_exists('isPublished', $product) ? (!empty($product['isPublished']) ? 1 : 0) : 1,
    ];
    if ($id === 0) {
        $statement = $pdo->prepare(
            'INSERT INTO products
             (name, category, price, stock, stock_unit, freshness, catch_date, catch_time, catch_location,
              description, image, proof_images, seller_id, is_published, rating, sold)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)'
        );
        $statement->execute($values);
        return (int)$pdo->lastInsertId();
    }
    $owner = $pdo->prepare('SELECT seller_id, stock FROM products WHERE id = ? FOR UPDATE');
    $owner->execute([$id]);
    $existing = $owner->fetch();
    if (!$existing || (int)$existing['seller_id'] !== $sellerId) {
        respond(['error' => 'Produk tidak ditemukan di toko ini.'], 404);
    }
    if (isset($product['expectedStock']) && (float)$existing['stock'] !== (float)$product['expectedStock']) {
        respond(['error' => 'Stok berubah. Muat ulang halaman sebelum mengedit produk.'], 409);
    }
    $statement = $pdo->prepare(
        'UPDATE products SET name=?, category=?, price=?, stock=?, stock_unit=?, freshness=?, catch_date=?,
         catch_time=?, catch_location=?, description=?, image=?, proof_images=?, seller_id=?, is_published=?
         WHERE id=?'
    );
    $statement->execute([...$values, $id]);
    return $id;
}

function assertSellerActive(PDO $pdo, array $user): void
{
    if (($user['role'] ?? '') !== 'seller') {
        return;
    }
    $statement = $pdo->prepare('SELECT is_suspended FROM sellers WHERE id = ?');
    $statement->execute([(int)($user['sellerId'] ?? 0)]);
    if ((bool)$statement->fetchColumn()) {
        respond(['error' => 'Toko sedang ditangguhkan. Perubahan data tidak diizinkan.'], 403);
    }
}

function persist(PDO $pdo, string $key, mixed $value, array $user): void
{
    $role = $user['role'] ?? '';
    if ($key === 'currentUser') {
        return;
    }
    if ($key === 'products') {
        assertSellerActive($pdo, $user);
        if (!is_array($value) || !in_array($role, ['admin', 'seller'], true)) respond(['error' => 'Akses perubahan produk ditolak.'], 403);
        if (isset($value['publishId']) || isset($value['restockId'])) {
            $publish = isset($value['publishId']);
            $id = filter_var($value['publishId'] ?? $value['restockId'], FILTER_VALIDATE_INT);
            $expected = $value['expectedStock'] ?? null;
            if (!$id || ($publish && !is_bool($value['isPublished'] ?? null))
                || (!$publish && (!is_numeric($expected) || $role !== 'seller'))) {
                respond(['error' => 'Perubahan produk tidak valid.'], 422);
            }
            $sql = $publish ? 'UPDATE products SET is_published=? WHERE id=? AND is_published<>?'
                : 'UPDATE products SET stock=stock+1 WHERE id=? AND stock=?';
            $args = $publish ? [(int)$value['isPublished'], $id, (int)$value['isPublished']] : [$id, $expected];
            if ($role === 'seller') {
                $sql .= ' AND seller_id=?';
                $args[] = (int)$user['sellerId'];
            }
            $change = $pdo->prepare($sql);
            $change->execute($args);
            if (!$change->rowCount()) respond(['error' => 'Produk berubah. Muat ulang halaman.'], 409);
            return;
        }
        $pdo->beginTransaction();
        try {
            if ($role === 'seller' && isset($value['create'])) {
                if (!is_array($value['create'])) respond(['error' => 'Data produk tidak valid.'], 422);
                $id = saveProduct($pdo, ['id' => 0] + $value['create'], $user);
                $pdo->commit();
                respond(['saved' => true, 'productId' => $id]);
            }
            if ($role === 'seller' && isset($value['deleteId'])) {
                $delete = $pdo->prepare('DELETE FROM products WHERE id=? AND seller_id=?');
                $delete->execute([(int)$value['deleteId'], (int)$user['sellerId']]);
                if (!$delete->rowCount()) throw new RuntimeException('Produk tidak ditemukan.');
            } else {
                foreach ($value as $item) {
                    if (!is_array($item)) continue;
                    if ($role === 'seller' && (int)($item['sellerId'] ?? 0) !== (int)($user['sellerId'] ?? 0)) continue;
                    if (empty($item['id'])) respond(['error' => 'ID produk diperlukan.'], 422);
                    saveProduct($pdo, $item, $user);
                }
            }
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $error;
        }
        return;
    }
    if (in_array($key, ['siteSettings', 'siteContent', 'categories'], true) && $role !== 'admin') {
        respond(['error' => 'Hanya admin yang dapat mengubah pengaturan situs.'], 403);
    }
    if ($key === 'categories') {
        if (isset($value['rename'])) {
            $previous = $value['rename'];
            $name = $value['name'] ?? null;
            if (!is_string($previous) || !is_string($name) || trim($name) === '' || strlen($name) > 60) {
                respond(['error' => 'Nama kategori tidak valid.'], 422);
            }
            // products_category_fk cascades this change without rewriting product inventory.
            $rename = $pdo->prepare('UPDATE categories SET name=? WHERE BINARY name=?');
            $rename->execute([trim($name), $previous]);
            if (!$rename->rowCount()) respond(['error' => 'Kategori berubah. Muat ulang halaman.'], 409);
            return;
        }
        if (!is_array($value) || !$value || count($value) > 100) respond(['error' => 'Kategori tidak valid.'], 422);
        $categoryNames = array_map(static fn(mixed $category): string => trim((string)$category), $value);
        if (count(array_unique(array_map('strtolower', $categoryNames))) !== count($categoryNames)
            || array_filter($categoryNames, static fn(string $category): bool => $category === '' || strlen($category) > 60)) {
            respond(['error' => 'Nama kategori tidak valid atau duplikat.'], 422);
        }
        $pdo->beginTransaction();
        try {
            $insert = $pdo->prepare('INSERT IGNORE INTO categories (name) VALUES (?)');
            foreach ($categoryNames as $category) $insert->execute([$category]);
            $present = array_fill_keys($categoryNames, true);
            foreach ($pdo->query('SELECT name FROM categories')->fetchAll(PDO::FETCH_COLUMN) as $category) {
                if (!isset($present[(string)$category])) {
                    $delete = $pdo->prepare('DELETE FROM categories WHERE name=?');
                    $delete->execute([$category]);
                }
            }
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $error;
        }
        return;
    }
    if ($key === 'siteSettings' || $key === 'siteContent') {
        $table = $key === 'siteSettings' ? 'site_settings' : 'site_content';
        $column = $key === 'siteSettings' ? 'setting_key' : 'content_key';
        $valueColumn = $key === 'siteSettings' ? 'setting_value' : 'content_value';
        $statement = $pdo->prepare("INSERT INTO {$table} ({$column}, {$valueColumn}) VALUES (?, ?)
            ON DUPLICATE KEY UPDATE {$valueColumn}=VALUES({$valueColumn})");
        $statement->execute([$key, json_encode($value, JSON_THROW_ON_ERROR)]);
        return;
    }
    if ($key === 'cart' || $key === 'wishlist') {
        if ($role !== 'buyer' || !is_array($value)) respond(['error' => 'Keranjang hanya tersedia untuk pembeli.'], 403);
        $pdo->beginTransaction();
        try {
            $table = $key === 'cart' ? 'cart_items' : 'wishlist_items';
            $userId = (string)$user['id'];
            $delete = $pdo->prepare("DELETE FROM {$table} WHERE user_id = ?");
            $delete->execute([$userId]);
            if ($key === 'cart') {
                $insert = $pdo->prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)');
                $stockQuery = $pdo->prepare('SELECT p.stock FROM products p JOIN sellers s ON s.id=p.seller_id WHERE p.id = ? AND p.is_published = 1 AND s.is_suspended = 0 FOR UPDATE');
                $seen = [];
                foreach ($value as $item) {
                    $productId = filter_var($item['productId'] ?? null, FILTER_VALIDATE_INT);
                    $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_FLOAT);
                    if (!$productId || is_bool($item['productId']) || isset($seen[$productId]) || count($value) > 100
                        || $quantity === false || is_bool($item['quantity']) || $quantity < 0.1 || $quantity > 10000
                        || round($quantity, 1) !== $quantity) {
                        $pdo->rollBack();
                        respond(['error' => 'Jumlah keranjang tidak valid. Gunakan kelipatan 0,1 tanpa produk berulang (maksimal 100 produk).'], 422);
                    }
                    $seen[$productId] = true;
                    $stockQuery->execute([$productId]);
                    if ((float)$stockQuery->fetchColumn() < $quantity) {
                        $pdo->rollBack();
                        respond(['error' => 'Produk tidak tersedia atau stok tidak mencukupi. Periksa kembali keranjang.'], 409);
                    }
                    $insert->execute([$userId, $productId, $quantity]);
                }
            } else {
                $insert = $pdo->prepare('INSERT IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)');
                foreach ($value as $productId) {
                    $productId = filter_var($productId, FILTER_VALIDATE_INT);
                    if ($productId) $insert->execute([$userId, $productId]);
                }
            }
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $error;
        }
        return;
    }
    if ($key === 'users') {
        if (!is_array($value) || !in_array($role, ['admin', 'buyer', 'seller'], true)) {
            respond(['error' => 'Akses perubahan akun ditolak.'], 403);
        }
        $pdo->beginTransaction();
        $update = $pdo->prepare('UPDATE users SET name=?, email=?, phone=?, address=?, profile_image=? WHERE id=?');
        $roleUpdate = $pdo->prepare('UPDATE users SET role=? WHERE id=?');
        $statusUpdate = $pdo->prepare('UPDATE users SET is_active=? WHERE id=?');
        foreach ($value as $item) {
            if (!is_array($item)) continue;
            $id = (string)($item['id'] ?? '');
            if ($role === 'admin') {
                if ($id === 'admin') continue;
                if (isset($item['role'])) {
                    if (!in_array($item['role'], ['buyer', 'seller'], true)) {
                        respond(['error' => 'Role tidak valid.'], 422);
                    }
                    if ($item['role'] === 'seller') {
                        $shop = $pdo->prepare('SELECT id FROM sellers WHERE owner_user_id=?');
                        $shop->execute([$id]);
                        if (!$shop->fetchColumn()) respond(['error' => 'Buat profil toko terlebih dahulu.'], 409);
                    }
                    $roleUpdate->execute([$item['role'], $id]);
                }
                if (isset($item['isActive'])) {
                    if (!is_bool($item['isActive'])) respond(['error' => 'Status akun tidak valid.'], 422);
                    $statusUpdate->execute([(int)$item['isActive'], $id]);
                }
                continue;
            }
            if ($id !== (string)$user['id']) respond(['error' => 'Akses akun ditolak.'], 403);
            $name = trim((string)($item['name'] ?? ''));
            $email = strtolower(trim((string)($item['email'] ?? (($id === (string)$user['id']) ? ($user['email'] ?? '') : ''))));
            $phone = trim((string)($item['phone'] ?? ''));
            $address = trim((string)($item['address'] ?? (($id === (string)$user['id']) ? ($user['address'] ?? '') : '')));
            if ($name === '' || strlen($name) > 120) {
                $pdo->rollBack();
                respond(['error' => 'Nama lengkap wajib diisi (maksimal 120 karakter).'], 422);
            }
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) {
                $pdo->rollBack();
                respond(['error' => 'Format email tidak valid.'], 422);
            }
            if (!isValidPhone($phone)) {
                $pdo->rollBack();
                respond(['error' => PHONE_ERROR], 422);
            }
            if ($address === '' || strlen($address) > 500) {
                $pdo->rollBack();
                respond(['error' => 'Alamat wajib diisi (maksimal 500 karakter).'], 422);
            }
            $adminEmail = strtolower((string)(getenv('APP_ADMIN_EMAIL') ?: ''));
            if ($adminEmail !== '' && hash_equals($adminEmail, $email)) {
                $pdo->rollBack();
                respond(['error' => 'Email admin dicadangkan untuk autentikasi server.'], 409);
            }
            $emailOwner = $pdo->prepare('SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1');
            $emailOwner->execute([$email, $id]);
            if ($emailOwner->fetchColumn() !== false) {
                $pdo->rollBack();
                respond(['error' => 'Email sudah digunakan. Silakan masuk atau gunakan email lain.'], 409);
            }
            $update->execute([
                $name, $email, $phone, $address,
                substr((string)($item['profileImage'] ?? (($id === (string)$user['id']) ? ($user['profileImage'] ?? '') : '')), 0, 500),
                $id,
            ]);
            if ($id === (string)($user['id'] ?? '')) {
                $_SESSION['user'] = array_merge($user, [
                    'name' => $name,
                    'email' => $email,
                    'phone' => $phone,
                    'address' => $address,
                    'profileImage' => (string)($item['profileImage'] ?? $user['profileImage']),
                ]);
            }
        }
        $pdo->commit();
        return;
    }
    if ($key === 'sellers') {
        if (!is_array($value) || !in_array($role, ['admin', 'seller'], true)) respond(['error' => 'Akses toko ditolak.'], 403);
        assertSellerActive($pdo, $user);
        $pdo->beginTransaction();
        $insert = $pdo->prepare(
            'INSERT INTO sellers (id,owner_user_id,shop_name,owner_name,location,phone,rating,total_products,is_verified,description,image,joined_at)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
             ON DUPLICATE KEY UPDATE shop_name=VALUES(shop_name),owner_name=VALUES(owner_name),location=VALUES(location),
             phone=VALUES(phone),description=VALUES(description),image=VALUES(image),is_verified=VALUES(is_verified)'
        );
        $update = $pdo->prepare(
            'UPDATE sellers SET shop_name=?, owner_name=?, location=?, phone=?, description=?, image=? WHERE id=?'
        );
        foreach ($value as $item) {
            if (!is_array($item)) continue;
            $id = (int)($item['id'] ?? 0);
            if ($role === 'seller' && $id !== (int)($user['sellerId'] ?? 0)) continue;
            $phone = trim((string)($item['phone'] ?? ''));
            if (!isValidPhone($phone)) {
                $pdo->rollBack();
                respond(['error' => PHONE_ERROR], 422);
            }
            $values = [
                $id, (string)($item['ownerUserId'] ?? ''), substr((string)($item['shopName'] ?? ''), 0, 120),
                substr((string)($item['ownerName'] ?? ''), 0, 120), substr((string)($item['location'] ?? ''), 0, 160),
                $phone, (float)($item['rating'] ?? 0),
                (int)($item['totalProducts'] ?? 0), $role === 'admin' && !empty($item['isVerified']) ? 1 : 0,
                substr((string)($item['description'] ?? ''), 0, 1000), substr((string)($item['image'] ?? ''), 0, 500),
                $item['joinedAt'] ?? null,
            ];
            if ($role === 'admin') {
                $insert->execute($values);
            } else {
                $update->execute([
                    $values[2], $values[3], $values[4], $values[5], $values[9], $values[10], $id,
                ]);
            }
        }
        $pdo->commit();
        return;
    }
    if ($key === 'reviews') {
        if ($role === 'admin' && is_array($value)) {
            $reviewId = filter_var($value['id'] ?? null, FILTER_VALIDATE_INT);
            if (!$reviewId) respond(['error' => 'ID ulasan tidak valid.'], 422);
            if (($value['delete'] ?? false) === true) {
                $pdo->prepare('DELETE FROM reviews WHERE id=?')->execute([$reviewId]);
            } elseif (is_bool($value['isHidden'] ?? null)) {
                $pdo->prepare('UPDATE reviews SET is_hidden=? WHERE id=?')->execute([(int)$value['isHidden'], $reviewId]);
            } else {
                respond(['error' => 'Aksi moderasi tidak valid.'], 422);
            }
            return;
        }
        if (!is_array($value) || $role !== 'buyer') respond(['error' => 'Akses ulasan ditolak.'], 403);
        $pdo->beginTransaction();
        $insert = $pdo->prepare(
            'INSERT INTO reviews (id, product_id, user_id, user_name, rating, comment, review_date, image)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE rating=VALUES(rating), comment=VALUES(comment), image=VALUES(image)'
        );
        foreach ($value as $item) {
            if (!is_array($item)) continue;
            $id = filter_var($item['id'] ?? null, FILTER_VALIDATE_INT);
            $rating = filter_var($item['rating'] ?? null, FILTER_VALIDATE_INT);
            $comment = trim((string)($item['comment'] ?? ''));
            $productId = filter_var($item['productId'] ?? null, FILTER_VALIDATE_INT);
            if (!$id || !$rating || $rating < 1 || $rating > 5 || $comment === '' || strlen($comment) > 1000 || !$productId) {
                $pdo->rollBack();
                respond(['error' => 'Isi ulasan tidak valid. Rating 1–5 dan komentar wajib diisi (maksimal 1000 karakter).'], 422);
            }
            if ($role === 'buyer') {
                $owner = $pdo->prepare('SELECT user_id FROM reviews WHERE id=?');
                $owner->execute([$id]);
                $reviewOwner = $owner->fetchColumn();
                if ($reviewOwner !== false && (string)$reviewOwner !== (string)$user['id']) {
                    $pdo->rollBack();
                    respond(['error' => 'Ulasan ini tidak dapat diubah oleh akun Anda.'], 403);
                }
                if ($reviewOwner === false) {
                    $purchase = $pdo->prepare(
                        "SELECT 1 FROM orders o JOIN order_items i ON i.order_id=o.id
                         WHERE o.user_id=? AND o.status='Selesai' AND i.product_id=? LIMIT 1"
                    );
                    $purchase->execute([(string)$user['id'], $productId]);
                    if (!$purchase->fetchColumn()) {
                        $pdo->rollBack();
                        respond(['error' => 'Ulasan hanya dapat dikirim untuk produk dari pesanan yang telah selesai.'], 422);
                    }
                    $existing = $pdo->prepare('SELECT 1 FROM reviews WHERE user_id=? AND product_id=? LIMIT 1');
                    $existing->execute([(string)$user['id'], $productId]);
                    if ($existing->fetchColumn()) {
                        $pdo->rollBack();
                        respond(['error' => 'Anda sudah mengirim ulasan untuk produk ini.'], 422);
                    }
                }
            }
            $insert->execute([
                $id, $productId, $role === 'buyer' ? (string)$user['id'] : null,
                $role === 'buyer' ? $user['name'] : substr((string)($item['userName'] ?? ''), 0, 120),
                $rating, $comment,
                (string)($item['date'] ?? date('Y-m-d')), $item['image'] ?? null,
            ]);
        }
        $pdo->commit();
        return;
    }
    if ($key === 'orders') {
        if (!is_array($value) || !in_array($role, ['admin', 'buyer', 'seller'], true)) respond(['error' => 'Akses pesanan ditolak.'], 403);
        $pdo->beginTransaction();
        $update = $pdo->prepare('UPDATE orders SET status=?, payment_status=?,
            paid_at=CASE WHEN ? THEN COALESCE(paid_at,CURRENT_TIMESTAMP) ELSE paid_at END WHERE id=?');
        $historyInsert = $pdo->prepare('INSERT INTO order_history (order_id,status,changed_at) VALUES (?,?,CURRENT_TIMESTAMP)');
        foreach ($value as $item) {
            if (!is_array($item) || empty($item['id'])) continue;
            $id = (string)$item['id'];
            $newStatus = substr((string)($item['status'] ?? ''), 0, 40);
            $currentQuery = $pdo->prepare('SELECT status, seller_id, user_id, payment_method, payment_status, checkout_id FROM orders WHERE id=? FOR UPDATE');
            $currentQuery->execute([$id]);
            $before = $currentQuery->fetch();
            if (!$before || ($role === 'buyer' && (string)$before['user_id'] !== (string)$user['id'])
                || ($role === 'seller' && (int)$before['seller_id'] !== (int)$user['sellerId'])) {
                $pdo->rollBack();
                respond(['error' => 'Pesanan tidak ditemukan.'], 404);
            }
            if ($before['status'] === $newStatus) continue;
            $nextStatuses = ['Dikemas' => 'Dikirim', 'Dikirim' => 'Dalam Perjalanan', 'Dalam Perjalanan' => 'Selesai'];
            $allowed = match ($role) {
                'buyer' => $newStatus === 'Dibatalkan' && ($before['status'] === 'Belum Dibayar'
                    || ($before['status'] === 'Dikemas' && $before['payment_method'] === 'COD' && $before['payment_status'] !== 'Dibayar')),
                'seller' => ($nextStatuses[$before['status']] ?? null) === $newStatus
                    || ($newStatus === 'Dibatalkan' && in_array($before['status'], ['Dikemas', 'Dikirim', 'Dalam Perjalanan'], true)),
                'admin' => ($newStatus === 'Dibatalkan' && !in_array($before['status'], ['Selesai', 'Dibatalkan'], true))
                    || ($newStatus === 'Dikemas' && $before['status'] === 'Belum Dibayar' && !$before['checkout_id']),
            };
            if (!$allowed) {
                $pdo->rollBack();
                respond(['error' => 'Status pesanan berubah. Muat ulang halaman.'], 409);
            }
            // Payment and stock accounting follow the locked order, never browser flags.
            $confirmPayment = ($role === 'admin' && $newStatus === 'Dikemas')
                || ($newStatus === 'Selesai' && $before['payment_method'] === 'COD');
            $paymentStatus = $newStatus === 'Dibatalkan' ? 'Dibatalkan'
                : ($confirmPayment ? 'Dibayar' : $before['payment_status']);
            $update->execute([$newStatus, $paymentStatus, (int)$confirmPayment, $id]);
            if ($update->rowCount() > 0) {
                $orderQuery = $pdo->prepare('SELECT status, stock_deducted, sold_counted, seller_id FROM orders WHERE id=?');
                $orderQuery->execute([$id]);
                $currentOrder = $orderQuery->fetch();
                if ($currentOrder && $currentOrder['status'] === 'Dibatalkan' && (bool)$currentOrder['stock_deducted']) {
                    $itemQuery = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id=?');
                    $itemQuery->execute([$id]);
                    $restore = $pdo->prepare('UPDATE products SET stock=stock+? WHERE id=?');
                    $reduceSold = $pdo->prepare('UPDATE products SET sold=GREATEST(0,sold-?) WHERE id=?');
                    foreach ($itemQuery->fetchAll() as $orderItem) {
                        $restore->execute([$orderItem['quantity'], $orderItem['product_id']]);
                        if ((bool)$currentOrder['sold_counted']) $reduceSold->execute([$orderItem['quantity'], $orderItem['product_id']]);
                    }
                    $pdo->prepare('UPDATE orders SET stock_deducted=0,sold_counted=0 WHERE id=?')->execute([$id]);
                }
                if ($confirmPayment) {
                    $mark = $pdo->prepare('UPDATE orders SET sold_counted=1 WHERE id=? AND sold_counted=0');
                    $mark->execute([$id]);
                    if ($mark->rowCount() > 0) {
                        $itemQuery = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id=?');
                        $itemQuery->execute([$id]);
                        $increment = $pdo->prepare('UPDATE products SET sold=sold+? WHERE id=?');
                        foreach ($itemQuery->fetchAll() as $orderItem) $increment->execute([$orderItem['quantity'], $orderItem['product_id']]);
                    }
                }
                $historyInsert->execute([$id, $newStatus]);
            }
        }
        $pdo->commit();
        return;
    }
    respond(['error' => 'Jenis data tidak didukung.'], 422);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        if (currentUser()) requireLogin();
        respond(snapshot(database()));
    } catch (PDOException $error) {
        error_log('Data snapshot failed: ' . $error->getMessage());
        respond(['error' => 'Data MySQL belum siap. Jalankan database/schema.sql dan database/seed.php.'], 503);
    }
}
if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $user = requireLogin();
    requireCsrf();
    $input = requestJson();
    $key = (string)($input['key'] ?? '');
    if (!preg_match('/^[A-Za-z][A-Za-z0-9]{0,40}$/D', $key) || !array_key_exists('value', $input)) {
        respond(['error' => 'Permintaan perubahan data tidak valid.'], 400);
    }
    try {
        persist(database(), $key, $input['value'], $user);
        respond(['saved' => true]);
    } catch (PDOException $error) {
        if (database()->inTransaction()) database()->rollBack();
        error_log('Data update failed: ' . $error->getMessage());
        respond(['error' => 'Perubahan tidak dapat disimpan. Periksa hubungan dan data yang digunakan.'], 409);
    } catch (Throwable $error) {
        if (database()->inTransaction()) database()->rollBack();
        error_log('Data update failed: ' . $error->getMessage());
        respond(['error' => 'Perubahan tidak dapat disimpan.'], 500);
    }
}

header('Allow: GET, PUT');
respond(['error' => 'Metode HTTP tidak didukung.'], 405);
