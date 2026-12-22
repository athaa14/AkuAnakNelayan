<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

function publicUser(array $row): array
{
    $user = [
        'id' => ctype_digit((string)$row['id']) ? (int)$row['id'] : (string)$row['id'],
        'name' => $row['name'],
        'email' => $row['email'],
        'phone' => $row['phone'],
        'address' => $row['address'],
        'profileImage' => $row['profile_image'],
        'role' => $row['role'],
        'isActive' => (bool)$row['is_active'],
        'createdAt' => isset($row['created_at']) ? str_replace(' ', 'T', (string)$row['created_at']) : null,
    ];
    if ($row['seller_id'] !== null) {
        $user['sellerId'] = (int)$row['seller_id'];
    }
    return $user;
}

function startUserSession(array $user): array
{
    session_regenerate_id(true);
    $_SESSION['user'] = $user;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    return ['authenticated' => true, 'user' => $user, 'csrfToken' => $_SESSION['csrf_token']];
}

function validateAccountInput(array $input, bool $seller): array
{
    $name = trim((string)($input['name'] ?? ''));
    $email = strtolower(trim((string)($input['email'] ?? '')));
    $phone = trim((string)($input['phone'] ?? ''));
    $address = trim((string)($input['address'] ?? ''));
    $password = (string)($input['password'] ?? '');
    if ($name === '' || strlen($name) > 120) {
        respond(['error' => 'Nama lengkap wajib diisi (maksimal 120 karakter).'], 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) {
        respond(['error' => 'Format email tidak valid.'], 422);
    }
    if (!preg_match('/^[0-9+() -]{8,20}$/', $phone)) {
        respond(['error' => 'Format nomor telepon tidak valid (8–20 karakter).'], 422);
    }
    if ($address === '' || strlen($address) > 500) {
        respond(['error' => 'Alamat wajib diisi (maksimal 500 karakter).'], 422);
    }
    if (strlen($password) < 4 || strlen($password) > 4096) {
        respond(['error' => 'Password harus 4–4096 karakter.'], 422);
    }
    $profileImage = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80';
    $shop = null;
    if ($seller) {
        $shop = [
            'name' => trim((string)($input['shopName'] ?? '')),
            'description' => trim((string)($input['description'] ?? '')),
            'location' => trim((string)($input['location'] ?? '')),
        ];
        if ($shop['name'] === '' || strlen($shop['name']) > 120) {
            respond(['error' => 'Nama toko wajib diisi (maksimal 120 karakter).'], 422);
        }
        if (strlen($shop['description']) < 10 || strlen($shop['description']) > 1000) {
            respond(['error' => 'Deskripsi toko harus 10–1000 karakter.'], 422);
        }
        if ($shop['location'] === '' || strlen($shop['location']) > 160) {
            respond(['error' => 'Lokasi toko wajib diisi (maksimal 160 karakter).'], 422);
        }
    }
    return [$name, $email, $phone, $address, $password, $profileImage, $shop];
}

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
    $user = currentUser();
    respond([
        'authenticated' => $user !== null,
        'user' => $user,
        'csrfToken' => $user ? ($_SESSION['csrf_token'] ?? null) : null,
    ]);
}

if ($method === 'POST') {
    $input = requestJson();
    if (($input['action'] ?? '') === 'register') {
        $seller = ($input['role'] ?? 'buyer') === 'seller';
        [$name, $email, $phone, $address, $password, $profileImage, $shop] = validateAccountInput($input, $seller);
        $adminEmail = strtolower((string)(getenv('APP_ADMIN_EMAIL') ?: ''));
        if ($adminEmail !== '' && hash_equals($adminEmail, $email)) {
            respond(['error' => 'Email tersebut tidak dapat digunakan untuk pendaftaran.'], 409);
        }
        $pdo = database();
        try {
            $pdo->beginTransaction();
            $id = bin2hex(random_bytes(16));
            $insert = $pdo->prepare(
                'INSERT INTO users (id, name, email, password_hash, phone, address, profile_image, role)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $insert->execute([$id, $name, $email, password_hash($password, PASSWORD_DEFAULT), $phone, $address, $profileImage, $seller ? 'seller' : 'buyer']);
            $sellerId = null;
            if ($seller) {
                $insertSeller = $pdo->prepare(
                    'INSERT INTO sellers (owner_user_id, shop_name, owner_name, location, phone, description, image, joined_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_DATE)'
                );
                $insertSeller->execute([$id, $shop['name'], $name, $shop['location'], $phone, $shop['description'], $profileImage]);
                $sellerId = (int)$pdo->lastInsertId();
            }
            $pdo->commit();
            $user = [
                'id' => $id, 'name' => $name, 'email' => $email, 'phone' => $phone,
                'address' => $address, 'profileImage' => $profileImage,
                'role' => $seller ? 'seller' : 'buyer', 'isActive' => true,
                'createdAt' => str_replace(' ', 'T', (string)$pdo->query('SELECT CURRENT_TIMESTAMP')->fetchColumn()),
            ];
            if ($sellerId !== null) {
                $user['sellerId'] = $sellerId;
            }
            respond(startUserSession($user), 201);
        } catch (PDOException $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ((string)$error->getCode() === '23000') {
                respond(['error' => 'Email sudah digunakan. Silakan masuk atau gunakan email lain.'], 409);
            }
            error_log('Account registration failed: ' . $error->getMessage());
            respond(['error' => 'Akun tidak dapat dibuat saat ini.'], 500);
        }
    }

    $email = strtolower(trim((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');
    $configuredEmail = strtolower((string)(getenv('APP_ADMIN_EMAIL') ?: ''));
    $configuredPassword = (string)(getenv('APP_ADMIN_PASSWORD') ?: '');
    if ($configuredEmail !== '' && $configuredPassword !== '' && hash_equals($configuredEmail, $email)
        && hash_equals($configuredPassword, $password)) {
        respond(startUserSession([
            'id' => 'admin', 'name' => 'Administrator', 'email' => $configuredEmail,
            'phone' => '', 'address' => '', 'profileImage' => '', 'role' => 'admin',
            'isActive' => true, 'serverAuth' => true,
        ]));
    }

    try {
        $pdo = database();
        $statement = $pdo->prepare(
            'SELECT u.*, s.id AS seller_id FROM users u LEFT JOIN sellers s ON s.owner_user_id = u.id WHERE u.email = ? LIMIT 1'
        );
        $statement->execute([$email]);
        $row = $statement->fetch();
        if (!$row || !password_verify($password, $row['password_hash'])) {
            respond(['error' => 'Email atau password tidak valid.'], 401);
        }
        if (!(bool)$row['is_active']) {
            respond(['error' => 'Akun ini dinonaktifkan. Hubungi administrator untuk mengaktifkannya.'], 403);
        }
        respond(startUserSession(publicUser($row)));
    } catch (PDOException $error) {
        error_log('Authentication failed: ' . $error->getMessage());
        respond(['error' => 'Tidak dapat memverifikasi akun saat ini.'], 503);
    }
}

if ($method === 'DELETE') {
    requireLogin();
    requireCsrf();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
    respond(['authenticated' => false]);
}

header('Allow: GET, POST, DELETE');
respond(['error' => 'Metode HTTP tidak didukung.'], 405);
