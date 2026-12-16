<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(['error' => 'Metode HTTP tidak didukung.'], 405);
}

$user = requireLogin();
requireCsrf();
if (!in_array($user['role'] ?? '', ['admin', 'seller'], true)) {
    respond(['error' => 'Hanya admin atau penjual yang dapat mengunggah gambar produk.'], 403);
}

$file = $_FILES['image'] ?? null;
if (!is_array($file)) {
    respond(['error' => 'Tidak ada file yang diterima; ukuran mungkin melebihi batas unggahan PHP.'], 422);
}
$uploadError = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
if ($uploadError !== UPLOAD_ERR_OK) {
    $status = in_array($uploadError, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 413 : 422;
    respond(['error' => 'Gambar gagal diunggah. Pastikan ukuran file tidak melebihi batas server.'], $status);
}

$temporaryPath = (string)($file['tmp_name'] ?? '');
$size = (int)($file['size'] ?? 0);
if ($temporaryPath === '' || !is_uploaded_file($temporaryPath) || $size < 1 || $size > 5 * 1024 * 1024) {
    respond(['error' => 'Ukuran gambar harus lebih dari 0 dan maksimal 5 MB.'], 413);
}

$mimeType = (new finfo(FILEINFO_MIME_TYPE))->file($temporaryPath);
$extensions = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
];
if (!is_string($mimeType) || !isset($extensions[$mimeType])) {
    respond(['error' => 'Format gambar harus JPG, PNG, atau WebP.'], 422);
}

$dimensions = @getimagesize($temporaryPath);
if ($dimensions === false || ($dimensions['mime'] ?? '') !== $mimeType
    || $dimensions[0] > 8000 || $dimensions[1] > 8000) {
    respond(['error' => 'File bukan gambar yang valid atau dimensinya terlalu besar.'], 422);
}

$uploadDirectory = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'products';
if (!is_dir($uploadDirectory) && !mkdir($uploadDirectory, 0755, true) && !is_dir($uploadDirectory)) {
    error_log('Unable to create product image directory.');
    respond(['error' => 'Folder penyimpanan gambar tidak dapat dibuat.'], 500);
}

$filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mimeType];
$destination = $uploadDirectory . DIRECTORY_SEPARATOR . $filename;
if (!move_uploaded_file($temporaryPath, $destination)) {
    error_log('Unable to move uploaded product image.');
    respond(['error' => 'Gambar tidak dapat disimpan di server.'], 500);
}

respond(['image' => '../uploads/products/' . $filename], 201);
