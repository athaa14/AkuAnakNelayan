<?php
declare(strict_types=1);

// Run from project root: lerd php tests/transactions.php
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require __DIR__ . '/../api/bootstrap.php';
session_write_close();
chdir(dirname(__DIR__));

function check(bool $condition, string $label): void
{
    if (!$condition) throw new RuntimeException($label);
    echo "PASS: $label\n";
}

function api(string $actor, string $route = 'data', ?array $body = null, int $expected = 200): array
{
    global $port;
    static $sessions = [], $tokens = [];
    $client = $sessions[$actor] ??= curl_init();
    curl_setopt_array($client, [
        CURLOPT_URL => "http://127.0.0.1:$port/api/$route.php",
        CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEFILE => '', CURLOPT_TIMEOUT => 8,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'X-CSRF-Token: ' . ($tokens[$actor] ?? '')],
        CURLOPT_POSTFIELDS => $body === null ? '' : json_encode($body, JSON_THROW_ON_ERROR),
        CURLOPT_CUSTOMREQUEST => $body === null ? 'GET' : ($route === 'data' ? 'PUT' : 'POST'),
    ]);
    $result = json_decode((string)curl_exec($client), true);
    $status = curl_getinfo($client, CURLINFO_HTTP_CODE);
    if ($status !== $expected || !$result) {
        throw new RuntimeException("$actor $route: expected HTTP $expected, got $status " . ($result['error'] ?? ''));
    }
    if (!empty($result['csrfToken'])) $tokens[$actor] = $result['csrfToken'];
    return $result;
}

function changeStatus(string $actor, string $id, string $status, int $expected = 200): void
{
    // A stale browser may still send soldCounted=true when cancelling a paid order.
    api($actor, 'data', ['key' => 'orders', 'value' => [['id' => $id, 'status' => $status, 'soldCounted' => true]]], $expected);
}

$pdo = database();
$name = 'qa_aan_' . bin2hex(random_bytes(6));
$pdo->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4");
$server = null;
try {
    $pdo->exec("USE `$name`");
    putenv("DB_NAME=$name");
    putenv('APP_ADMIN_EMAIL=admin-qa@example.com');
    $password = bin2hex(random_bytes(16));
    putenv("APP_ADMIN_PASSWORD=$password");
    $streams = [['file', '/dev/null', 'r'], ['file', '/dev/null', 'w'], STDERR];
    $seed = proc_open([PHP_BINARY, 'database/seed.php'], $streams, $pipes);
    check(proc_close($seed) === 0 && (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn() > 0, 'isolated fixture');
    $port = random_int(24000, 44000);
    $streams[2] = ['file', '/dev/null', 'w'];
    $server = proc_open([PHP_BINARY, '-S', "127.0.0.1:$port"], $streams, $pipes);
    for ($attempt = 0; $attempt < 100; $attempt++) {
        if ($socket = @fsockopen('127.0.0.1', $port)) {
            fclose($socket);
            break;
        }
        usleep(10000);
    }
    check(proc_get_status($server)['running'] && $attempt < 100, 'isolated test server');
    foreach (['buyer' => 'andi', 'seller' => 'nelayan', 'admin' => 'admin-qa'] as $role => $user) {
        api($role, 'session', ['email' => "$user@example.com", 'password' => $role === 'admin' ? $password : '1234']);
        $snapshot = api($role);
        check($snapshot['currentUser']['role'] === $role, "login $role");
        if ($role === 'seller') $sellerId = (int)$snapshot['currentUser']['sellerId'];
    }
    $account = ['action' => 'register', 'name' => 'QA Buyer', 'email' => 'qa-buyer@example.com',
        'address' => 'Pangandaran', 'password' => $password, 'phone' => '+62 812-3456-7890'];
    foreach (['--------', '12+3456789', '1234567-', '1234567890123456'] as $invalid) {
        api('newBuyer', 'session', ['phone' => $invalid] + $account, 422);
    }
    $registered = api('newBuyer', 'session', $account, 201)['user'];
    check($registered['phone'] === $account['phone'], 'registration requires 8–15 digits and accepts formatted numbers');
    api('newBuyer', 'data', ['key' => 'users', 'value' => [['phone' => '--------'] + $registered]], 422);
    api('seller', 'data', ['key' => 'sellers', 'value' => [['id' => $sellerId, 'phone' => '--------']]], 422);
    check(api('newBuyer')['currentUser']['phone'] === $account['phone'], 'invalid profile and shop phones rejected');
    $first = (int)$pdo->query("SELECT id FROM products WHERE seller_id=$sellerId AND stock>=3 LIMIT 1")->fetchColumn();
    $second = (int)$pdo->query("SELECT id FROM products WHERE seller_id<>$sellerId AND stock>=3 LIMIT 1")->fetchColumn();
    $inventory = static fn() => array_map('floatval', $pdo->query("SELECT stock,sold FROM products WHERE id=$first")->fetch(PDO::FETCH_NUM));
    [$stock, $sold] = $inventory();
    $items = [['productId' => $first, 'quantity' => 0.5], ['productId' => $second, 'quantity' => 1]];
    $form = ['paymentMethod' => 'Transfer Bank', 'shippingAddress' => 'Pangandaran QA',
        'recipientName' => 'Penerima QA', 'recipientPhone' => '08123456789', 'items' => $items];
    api('buyer', 'data', ['key' => 'cart', 'value' => $items]);
    api('buyer', 'data', ['key' => 'wishlist', 'value' => [$first]]);
    $direct = ['buyNow' => true, 'items' => [$items[0]], 'paymentMethod' => 'COD'] + $form;
    api('buyer', 'orders', ['recipientPhone' => '--------'] + $direct, 422);
    check($inventory() === [$stock, $sold], 'invalid recipient phone does not reserve inventory');
    $cod = api('buyer', 'orders', $direct, 201)['orderIds'][0];
    $buyer = api('buyer');
    check(count($buyer['cart']) === 2 && $buyer['wishlist'] === [$first], 'direct checkout preserves cart and wishlist');
    changeStatus('buyer', $cod, 'Dibatalkan');
    check($inventory() === [$stock, $sold], 'COD cancellation restores inventory');
    foreach ([9999 => 409, '0.01' => 422] as $quantity => $expected) {
        api('buyer', 'orders', ['items' => [['productId' => $first, 'quantity' => $quantity]]] + $form, $expected);
    }
    check($inventory() === [$stock, $sold], 'invalid stock and quantity rejected');
    $new = api('buyer', 'orders', $form, 201);
    $buyer = api('buyer');
    $orders = array_values(array_filter($buyer['orders'], static fn($o) => $o['checkoutId'] === $new['checkoutId']));
    check(count($orders) === 2 && !$buyer['cart'], 'multi-store checkout');
    foreach ($orders as $order) {
        check($order['recipientName'] === $form['recipientName'] && $order['recipientPhone'] === $form['recipientPhone']
            && count($order['products']) === 1 && count($order['history']) === 1, 'recipient and grouped order details');
        if ($order['sellerId'] === $sellerId) $id = $order['id'];
    }
    $pay = ['action' => 'pay', 'checkoutId' => $new['checkoutId']];
    $paid = api('buyer', 'orders', $pay);
    $repeat = api('buyer', 'orders', $pay);
    check($paid['total'] === $new['total'] && $repeat['alreadyPaid'] && $inventory() === [$stock - 0.5, $sold + 0.5], 'fractional sale paid once');
    changeStatus('admin', $id, 'Dibatalkan');
    changeStatus('admin', $id, 'Dibatalkan');
    check($inventory() === [$stock, $sold], 'admin cancellation restores stock and sold once');
    $cod = api('newBuyer', 'orders', $direct, 201)['orderIds'][0];
    $review = ['id' => (int)$pdo->query('SELECT COALESCE(MAX(id),0)+1 FROM reviews')->fetchColumn(),
        'productId' => $first, 'rating' => 5, 'comment' => 'Produk segar'];
    api('newBuyer', 'data', ['key' => 'reviews', 'value' => [$review]], 422);
    foreach (['Dikirim', 'Dalam Perjalanan', 'Selesai'] as $status) changeStatus('seller', $cod, $status);
    $completed = api('newBuyer')['orders'][0];
    check($completed['paymentStatus'] === 'Dibayar' && $completed['paidAt']
        && array_column($completed['history'], 'status') === ['Pesanan dibuat', 'Pesanan dikemas', 'Dikirim', 'Dalam Perjalanan', 'Selesai']
        && count(array_filter(array_column($completed['history'], 'time'))) === 5, 'COD payment and tracking history');
    api('newBuyer', 'data', ['key' => 'reviews', 'value' => [$review]]);
    check(in_array($review['id'], array_column(api('buyer')['reviews'], 'id'), true), 'review published only after completion');
    changeStatus('admin', $cod, 'Dibatalkan', 409);
    check($inventory() === [$stock - 0.5, $sold + 0.5], 'COD completion and terminal state');
    $reviews = api('admin')['reviews'];
    $reviewId = $reviews[0]['id'];
    foreach ([true, false] as $hidden) {
        api('admin', 'data', ['key' => 'reviews', 'value' => ['id' => $reviewId, 'isHidden' => $hidden]]);
        check(in_array($reviewId, array_column(api('buyer')['reviews'], 'id'), true) !== $hidden, 'review visibility');
    }
    $report = ['action' => 'create', 'targetType' => 'product', 'targetId' => $first, 'reasonCode' => 'bad_condition'];
    $created = api('buyer', 'reports', $report, 201);
    api('buyer', 'reports', $report, 409);
    $action = ['action' => 'resolve', 'reportId' => $created['id'], 'status' => 'Selesai', 'adminNote' => 'QA'];
    api('admin', 'reports', ['adminAction' => 'Suspend Toko'] + $action);
    api('buyer', 'orders', $direct, 409);
    check(count(api('seller')['sellerNotifications']) > 0, 'report, suspension, seller notification');
    api('seller', 'reports', ['action' => 'markAllRead']);
    api('admin', 'reports', ['adminAction' => 'Aktifkan Kembali'] + $action);
    check(in_array($first, array_column(api('buyer')['products'], 'id'), true), 'store reactivation');
} finally {
    if (is_resource($server)) {
        proc_terminate($server);
        proc_close($server);
    }
    $pdo->exec("DROP DATABASE `$name`");
}
