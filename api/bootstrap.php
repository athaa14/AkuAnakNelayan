<?php
declare(strict_types=1);

function loadEnvironmentFile(string $path): void
{
    if (!is_file($path)) {
        return;
    }

    $lines = file($path, FILE_IGNORE_NEW_LINES);
    if ($lines === false) {
        throw new RuntimeException('Tidak dapat membaca file konfigurasi .env.');
    }

    foreach ($lines as $index => $line) {
        if ($index === 0) {
            $line = preg_replace('/^\xEF\xBB\xBF/', '', $line) ?? $line;
        }
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }
        if (str_starts_with($line, 'export ')) {
            $line = substr($line, 7);
        }

        $separator = strpos($line, '=');
        if ($separator === false) {
            throw new RuntimeException(sprintf('Format .env tidak valid pada baris %d.', $index + 1));
        }

        $name = trim(substr($line, 0, $separator));
        if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/D', $name)) {
            throw new RuntimeException(sprintf('Nama variabel .env tidak valid pada baris %d.', $index + 1));
        }

        $value = trim(substr($line, $separator + 1));
        $quote = $value[0] ?? '';
        if ($quote === '"' || $quote === "'") {
            if (strlen($value) < 2 || substr($value, -1) !== $quote) {
                throw new RuntimeException(sprintf('Tanda kutip .env tidak berpasangan pada baris %d.', $index + 1));
            }
            $value = substr($value, 1, -1);
        } else {
            $value = preg_replace('/\s+#.*$/', '', $value) ?? $value;
        }

        if (getenv($name) !== false) {
            continue;
        }

        putenv($name . '=' . $value);
        $_ENV[$name] = $value;
        $_SERVER[$name] = $value;
    }
}

loadEnvironmentFile(__DIR__ . '/../.env');

// API responses must stay valid JSON; never print PHP warnings/notices into the body.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$isHttps = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_set_cookie_params([
    'httponly' => true,
    'secure' => $isHttps,
    'samesite' => 'Lax',
    'path' => '/',
]);
session_start();

function respond(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function requestJson(): array
{
    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        respond(['error' => 'Isi permintaan JSON tidak valid.'], 400);
    }
    return $input;
}

function requireAdmin(): void
{
    $user = requireLogin();
    if (($user['role'] ?? '') !== 'admin') {
        respond(['error' => 'Sesi admin tidak valid. Silakan masuk kembali.'], 401);
    }
}

function currentUser(): ?array
{
    $user = $_SESSION['user'] ?? null;
    return is_array($user) ? $user : null;
}

function requireLogin(): array
{
    $user = currentUser();
    if (!$user) {
        respond(['error' => 'Silakan masuk untuk melanjutkan.'], 401);
    }
    if (($user['role'] ?? '') !== 'admin') {
        $statement = database()->prepare(
            'SELECT u.is_active, u.role, s.id AS seller_id
             FROM users u LEFT JOIN sellers s ON s.owner_user_id=u.id WHERE u.id = ?'
        );
        $statement->execute([(string)($user['id'] ?? '')]);
        $account = $statement->fetch();
        $sessionSellerId = isset($user['sellerId']) ? (int)$user['sellerId'] : null;
        $databaseSellerId = $account && $account['seller_id'] !== null ? (int)$account['seller_id'] : null;
        if (!$account || !(bool)$account['is_active']
            || $account['role'] !== ($user['role'] ?? '')
            || $sessionSellerId !== $databaseSellerId) {
            unset($_SESSION['user'], $_SESSION['csrf_token']);
            respond(['error' => 'Akun tidak aktif atau sesi telah berakhir. Silakan masuk kembali.'], 401);
        }
    }
    return $user;
}

function requireCsrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (empty($_SESSION['csrf_token']) || !is_string($token) || !hash_equals($_SESSION['csrf_token'], $token)) {
        respond(['error' => 'Token keamanan tidak valid. Muat ulang halaman dan coba lagi.'], 403);
    }
}

const PHONE_ERROR = 'Gunakan 8–15 digit nomor telepon, maksimal 20 karakter. Tanda + hanya boleh di awal.';

function isValidPhone(string $phone): bool
{
    $phone = trim($phone);
    if (!preg_match('/^\+?[0-9() -]+$/D', $phone) || strlen($phone) > 20) return false;
    $digits = strlen(str_replace(['+', ' ', '-', '(', ')'], '', $phone));
    return $digits >= 8 && $digits <= 15;
}

function isValidProductImageReference(string $image): bool
{
    return (filter_var($image, FILTER_VALIDATE_URL) !== false
        && in_array(strtolower((string)parse_url($image, PHP_URL_SCHEME)), ['http', 'https'], true))
        || preg_match('#^\.\./(?:assets/images/products|uploads/products)/[A-Za-z0-9._-]+$#', $image) === 1;
}

function database(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $name = getenv('DB_NAME') ?: 'aku_anak_nelayan';
    $user = getenv('DB_USER') ?: 'root';
    $password = getenv('DB_PASSWORD') ?: '';
    $port = getenv('DB_PORT') ?: '3306';
    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";

    try {
        $pdo = new PDO($dsn, $user, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $error) {
        error_log('Database connection failed: ' . $error->getMessage());
        respond(['error' => 'Tidak dapat terhubung ke MySQL. Periksa konfigurasi dan jalankan database/schema.sql.'], 503);
    }

    return $pdo;
}
