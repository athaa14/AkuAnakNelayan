<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
requireAdmin();

function productResponse(array $row): array
{
    return [
        'id' => (int)$row['id'],
        'name' => $row['name'],
        'category' => $row['category'],
        'price' => (float)$row['price'],
        'stock' => (float)$row['stock'],
        'stockUnit' => $row['stock_unit'],
        'freshness' => $row['freshness'],
        'catchDate' => $row['catch_date'],
        'catchTime' => substr((string)$row['catch_time'], 0, 5),
        'catchLocation' => $row['catch_location'],
        'description' => $row['description'],
        'image' => $row['image'],
        'proofImages' => json_decode($row['proof_images'], true) ?: [$row['image']],
        'sellerId' => (int)$row['seller_id'],
        'isPublished' => (bool)$row['is_published'],
        'isAvailable' => (float)$row['stock'] > 0,
        'rating' => (float)$row['rating'],
        'sold' => (float)$row['sold'],
    ];
}

function productValues(array $input, PDO $pdo): array
{
    $name = trim((string)($input['name'] ?? ''));
    $category = trim((string)($input['category'] ?? ''));
    $sellerId = filter_var($input['sellerId'] ?? null, FILTER_VALIDATE_INT);
    $price = filter_var($input['price'] ?? null, FILTER_VALIDATE_INT);
    $stock = filter_var($input['stock'] ?? null, FILTER_VALIDATE_FLOAT);
    $stockUnit = trim((string)($input['stockUnit'] ?? 'kg'));
    $freshness = trim((string)($input['freshness'] ?? 'Segar'));
    $catchDate = (string)($input['catchDate'] ?? '');
    $catchTime = (string)($input['catchTime'] ?? '');
    $catchLocation = trim((string)($input['catchLocation'] ?? ''));
    $image = trim((string)($input['image'] ?? ''));
    $description = trim((string)($input['description'] ?? ''));
    $validCategories = $pdo->query('SELECT name FROM categories')->fetchAll(PDO::FETCH_COLUMN);
    $validImage = isValidProductImageReference($image);

    $date = DateTime::createFromFormat('!Y-m-d', $catchDate);
    $time = DateTime::createFromFormat('!H:i', $catchTime);
    if (
        $name === '' || strlen($name) > 80 || !in_array($category, $validCategories, true)
        || $sellerId === false || $sellerId < 1 || $price === false || $price < 1
        || $stock === false || $stock < 0 || !in_array($stockUnit, ['kg', 'ton'], true)
        || !in_array($freshness, ['Sangat Segar', 'Segar', 'Perlu Segera Diolah'], true)
        || !$date || $date->format('Y-m-d') !== $catchDate || !$time || $catchLocation === ''
        || strlen($catchLocation) > 120 || !$validImage || strlen($description) > 600
    ) {
        respond(['error' => 'Data produk tidak valid. Periksa kembali semua kolom.'], 422);
    }

    return [
        $name, $category, $price, $stock, $stockUnit, $freshness, $catchDate,
        $catchTime, $catchLocation, $description, $image, $sellerId,
        array_key_exists('isPublished', $input) ? (!empty($input['isPublished']) ? 1 : 0) : 1,
    ];
}

$pdo = database();
$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        $query = trim((string)($_GET['q'] ?? ''));
        if (strlen($query) > 100) {
            respond(['error' => 'Kata pencarian terlalu panjang.'], 422);
        }
        $statement = $pdo->prepare(
            'SELECT id, name, category, price, stock, stock_unit, freshness, catch_date, catch_time,
                    catch_location, description, image, proof_images, seller_id, is_published, rating, sold
             FROM products WHERE name LIKE :query ORDER BY id DESC'
        );
        $statement->execute(['query' => '%' . $query . '%']);
        respond(['products' => array_map('productResponse', $statement->fetchAll())]);
    }

    if ($method === 'POST') {
        requireCsrf();
        $values = productValues(requestJson(), $pdo);
        $statement = $pdo->prepare(
            'INSERT INTO products
                (name, category, price, stock, stock_unit, freshness, catch_date, catch_time,
                 catch_location, description, image, seller_id, is_published)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $statement->execute($values);
        $id = (int)$pdo->lastInsertId();
        $select = $pdo->prepare('SELECT * FROM products WHERE id = ?');
        $select->execute([$id]);
        respond(['product' => productResponse($select->fetch())], 201);
    }

    if ($method === 'PUT') {
        requireCsrf();
        $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        if ($id === false || $id < 1) {
            respond(['error' => 'ID produk tidak valid.'], 400);
        }
        $input = requestJson();
        $values = productValues($input, $pdo);
        $values[] = $id;
        $expected = $input['expectedStock'] ?? null;
        if (!is_numeric($expected)) respond(['error' => 'Muat ulang stok produk.'], 422);
        $values[] = $expected;
        $statement = $pdo->prepare(
            'UPDATE products SET name = ?, category = ?, price = ?, stock = ?, stock_unit = ?, freshness = ?,
                catch_date = ?, catch_time = ?, catch_location = ?, description = ?, image = ?, seller_id = ?,
                is_published = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND stock = ?'
        );
        $statement->execute($values);
        if ($statement->rowCount() === 0) {
            $exists = $pdo->prepare('SELECT stock FROM products WHERE id = ?');
            $exists->execute([$id]);
            $current = $exists->fetch();
            if (!$current) {
                respond(['error' => 'Produk tidak ditemukan.'], 404);
            }
            if ((float)$current['stock'] !== (float)$expected) {
                respond(['error' => 'Stok berubah. Muat ulang halaman sebelum mengedit produk.'], 409);
            }
        }
        respond(['updated' => true]);
    }

    if ($method === 'DELETE') {
        requireCsrf();
        $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        if ($id === false || $id < 1) {
            respond(['error' => 'ID produk tidak valid.'], 400);
        }
        $statement = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $statement->execute([$id]);
        if ($statement->rowCount() === 0) {
            respond(['error' => 'Produk tidak ditemukan.'], 404);
        }
        respond(['deleted' => true]);
    }

    header('Allow: GET, POST, PUT, DELETE');
    respond(['error' => 'Metode HTTP tidak didukung.'], 405);
} catch (PDOException $error) {
    error_log('Product API database error: ' . $error->getMessage());
    respond(['error' => 'Terjadi kesalahan saat menyimpan data produk.'], 500);
}
