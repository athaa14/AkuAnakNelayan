<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../api/bootstrap.php';

function ensureSchema(PDO $pdo): void
{
    $schema = file_get_contents(__DIR__ . '/schema.sql');
    if ($schema === false) {
        throw new RuntimeException('Tidak dapat membaca database/schema.sql.');
    }

    foreach (explode(';', $schema) as $statement) {
        $statement = trim($statement);
        if ($statement === '' || preg_match('/^(?:CREATE\s+DATABASE|USE)\b/i', $statement)) {
            continue;
        }
        $pdo->exec($statement);
    }
}

function applySchemaMigration(PDO $pdo, string $filename): void
{
    $migration = file_get_contents(__DIR__ . '/migrations/' . $filename);
    if ($migration === false) {
        throw new RuntimeException('Tidak dapat membaca database/migrations/' . $filename);
    }
    $lines = array_filter(explode("\n", $migration), static fn(string $line): bool =>
        !str_starts_with(trim($line), '--')
    );
    $columnCheck = $pdo->prepare(
        'SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?'
    );
    foreach (explode(';', implode("\n", $lines)) as $statement) {
        $statement = trim($statement);
        if ($statement === '') {
            continue;
        }
        if (preg_match('/^ALTER\s+TABLE\s+([A-Za-z0-9_]+)\s+ADD\s+COLUMN\s+([A-Za-z0-9_]+)/i', $statement, $match)) {
            $columnCheck->execute([$match[1], $match[2]]);
            if ($columnCheck->fetchColumn() !== false) {
                continue;
            }
        }
        $pdo->exec($statement);
    }
}

$fixturePath = __DIR__ . '/seed-data.json';
$fixture = json_decode((string)file_get_contents($fixturePath), true, 512, JSON_THROW_ON_ERROR);
$pdo = database();
$passwordHash = password_hash('1234', PASSWORD_DEFAULT);
$userIdMap = [];
$sellerIdMap = [];
$productIdMap = [];

try {
    ensureSchema($pdo);
    applySchemaMigration($pdo, '002_reports.sql');
    applySchemaMigration($pdo, '003_order_recipients.sql');
    $soldColumn = $pdo->query("SHOW COLUMNS FROM products LIKE 'sold'")->fetch();
    if ($soldColumn && !str_starts_with($soldColumn['Type'], 'decimal(')) {
        applySchemaMigration($pdo, '004_fractional_sales.sql');
    }
    applySchemaMigration($pdo, '005_review_visibility.sql');
    $pdo->beginTransaction();

    $userInsert = $pdo->prepare(
        'INSERT IGNORE INTO users (id, name, email, password_hash, phone, address, profile_image, role, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)'
    );
    $userLookup = $pdo->prepare('SELECT id FROM users WHERE email=?');
    foreach ($fixture['users'] as $user) {
        if ($user['role'] === 'admin') {
            continue;
        }
        $userInsert->execute([
            (string)$user['id'], $user['name'], strtolower($user['email']), $passwordHash,
            $user['phone'] ?? '', $user['address'] ?? '', $user['profileImage'] ?? '',
            $user['role'] === 'seller' ? 'seller' : 'buyer',
        ]);
        $userLookup->execute([strtolower($user['email'])]);
        $actualId = $userLookup->fetchColumn();
        if ($actualId === false) {
            throw new RuntimeException('Unable to resolve seeded account.');
        }
        $userIdMap[(string)$user['id']] = (string)$actualId;
    }

    $categoryInsert = $pdo->prepare('INSERT IGNORE INTO categories (name) VALUES (?)');
    foreach ($fixture['categories'] as $category) {
        $categoryInsert->execute([$category]);
    }

    $sellerInsert = $pdo->prepare(
        'INSERT IGNORE INTO sellers
         (owner_user_id, shop_name, owner_name, location, phone, rating, total_products, is_verified, description, image, joined_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $sellerLookup = $pdo->prepare('SELECT id FROM sellers WHERE owner_user_id=?');
    foreach ($fixture['sellers'] as $seller) {
        $ownerId = $userIdMap[(string)$seller['ownerUserId']] ?? (string)$seller['ownerUserId'];
        $sellerInsert->execute([
            $ownerId, $seller['shopName'], $seller['ownerName'], $seller['location'], $seller['phone'],
            $seller['rating'], $seller['totalProducts'],
            !empty($seller['isVerified']) ? 1 : 0, $seller['description'] ?? '', $seller['image'] ?? '',
            $seller['joinedAt'] ?? null,
        ]);
        $sellerLookup->execute([$ownerId]);
        $actualId = $sellerLookup->fetchColumn();
        if ($actualId === false) {
            throw new RuntimeException('Unable to resolve seeded seller.');
        }
        $sellerIdMap[(int)$seller['id']] = (int)$actualId;
    }

    $productInsert = $pdo->prepare(
        'INSERT IGNORE INTO products
         (id, name, category, price, stock, stock_unit, freshness, catch_date, catch_time,
          catch_location, description, image, proof_images, seller_id, is_published, rating, sold)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $productAutoInsert = $pdo->prepare(
        'INSERT INTO products
         (name, category, price, stock, stock_unit, freshness, catch_date, catch_time,
          catch_location, description, image, proof_images, seller_id, is_published, rating, sold)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $productLookup = $pdo->prepare('SELECT id FROM products WHERE name=? ORDER BY id LIMIT 1');
    foreach ($fixture['products'] as $product) {
        $productLookup->execute([$product['name']]);
        $actualProductId = $productLookup->fetchColumn();
        $values = [
            $product['name'], $product['category'], $product['price'], $product['stock'],
            $product['stockUnit'], $product['freshness'], $product['catchDate'], $product['catchTime'] . ':00',
            $product['catchLocation'], $product['description'], $product['image'],
            json_encode($product['proofImages'] ?? [$product['image']], JSON_THROW_ON_ERROR),
            $sellerIdMap[(int)$product['sellerId']] ?? (int)$product['sellerId'],
            array_key_exists('isPublished', $product) ? (!empty($product['isPublished']) ? 1 : 0) : 1,
            $product['rating'], $product['sold'],
        ];
        if ($actualProductId === false) {
            $productInsert->execute(array_merge([(int)$product['id']], $values));
            if ($productInsert->rowCount() === 0) {
                $productAutoInsert->execute($values);
            }
            $productLookup->execute([$product['name']]);
            $actualProductId = $productLookup->fetchColumn();
        }
        if ($actualProductId === false) {
            throw new RuntimeException('Unable to resolve seeded product.');
        }
        $productIdMap[(int)$product['id']] = (int)$actualProductId;
    }

    $visibilityMigration = 'seeded-products-published-default-v1';
    $migrationLookup = $pdo->prepare('SELECT migration_key FROM seed_migrations WHERE migration_key=?');
    $migrationLookup->execute([$visibilityMigration]);
    if ($migrationLookup->fetchColumn() === false) {
        $publishSeedProduct = $pdo->prepare('UPDATE products SET is_published=1 WHERE id=? AND is_published=0');
        foreach ($fixture['products'] as $product) {
            if (!array_key_exists('isPublished', $product)) {
                $publishSeedProduct->execute([$productIdMap[(int)$product['id']]]);
            }
        }
        $migrationInsert = $pdo->prepare('INSERT INTO seed_migrations (migration_key) VALUES (?)');
        $migrationInsert->execute([$visibilityMigration]);
    }

    $reviewInsert = $pdo->prepare(
        'INSERT IGNORE INTO reviews (id, product_id, user_name, rating, comment, review_date, image)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($fixture['reviews'] as $review) {
        $reviewInsert->execute([
            $review['id'], $productIdMap[(int)$review['productId']] ?? (int)$review['productId'], $review['userName'], $review['rating'],
            $review['comment'], $review['date'], $review['image'] ?? null,
        ]);
    }

    $orderInsert = $pdo->prepare(
        'INSERT IGNORE INTO orders
         (id, user_id, seller_id, shipping_address, recipient_name, recipient_phone, payment_method, note, subtotal, shipping_cost, total, status, stock_deducted, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $itemInsert = $pdo->prepare(
        'INSERT INTO order_items (order_id, product_id, seller_id, product_name, price, quantity, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $historyInsert = $pdo->prepare(
        'INSERT INTO order_history (order_id, status, changed_at) VALUES (?, ?, ?)'
    );
    $fixtureUsers = array_column($fixture['users'], null, 'id');
    foreach ($fixture['orders'] as $order) {
        $buyer = $fixtureUsers[$order['userId']] ?? [];
        $orderInsert->execute([
            $order['id'], $userIdMap[(string)$order['userId']] ?? (string)$order['userId'],
            $sellerIdMap[(int)$order['sellerId']] ?? (int)$order['sellerId'], $order['shippingAddress'],
            $order['recipientName'] ?? $buyer['name'] ?? '', $order['recipientPhone'] ?? $buyer['phone'] ?? '',
            $order['paymentMethod'], $order['note'], $order['subtotal'], $order['shippingCost'],
            $order['total'], $order['status'], !empty($order['stockDeducted']) ? 1 : 0,
            str_replace('T', ' ', $order['createdAt']),
        ]);
        if ($orderInsert->rowCount() === 0) {
            continue;
        }
        foreach ($order['products'] as $item) {
            $actualProductId = $productIdMap[(int)$item['productId']] ?? (int)$item['productId'];
            $itemInsert->execute([
                $order['id'], $actualProductId,
                $sellerIdMap[(int)$item['sellerId']] ?? (int)$item['sellerId'], $item['name'],
                $item['price'], $item['quantity'], $item['subtotal'],
            ]);
        }
        foreach ($order['history'] as $history) {
            $time = str_replace('T', ' ', $history['time']);
            $historyInsert->execute([$order['id'], $history['status'], $time]);
        }
    }

    $settingInsert = $pdo->prepare('INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES (?, ?)');
    $settingInsert->execute(['siteSettings', json_encode($fixture['siteSettings'], JSON_THROW_ON_ERROR)]);
    $contentInsert = $pdo->prepare('INSERT IGNORE INTO site_content (content_key, content_value) VALUES (?, ?)');
    $contentInsert->execute(['siteContent', json_encode($fixture['siteContent'], JSON_THROW_ON_ERROR)]);

    $reportDemoKey = 'reports-demo-v1';
    $migrationInsert = $pdo->prepare('INSERT INTO seed_migrations (migration_key) VALUES (?)');
    $migrationLookup->execute([$reportDemoKey]);
    if ($migrationLookup->fetchColumn() === false && (int)$pdo->query('SELECT COUNT(*) FROM reports')->fetchColumn() === 0) {
        $demoBuyer = $userIdMap[(string)$fixture['users'][0]['id']] ?? '';
        $demoBuyerName = (string)$fixture['users'][0]['name'];
        $demoProductId = $productIdMap[(int)$fixture['products'][0]['id']] ?? 0;
        $demoProductName = (string)$fixture['products'][0]['name'];
        $demoSellerId = $sellerIdMap[(int)$fixture['sellers'][0]['id']] ?? 0;
        $demoSellerName = (string)$fixture['sellers'][0]['shopName'];
        if ($demoBuyer !== '' && $demoProductId > 0 && $demoSellerId > 0) {
            $demoReportInsert = $pdo->prepare(
                'INSERT INTO reports
                 (target_type, target_id, target_name, reporter_user_id, reporter_name, reason_code, reason_label, detail, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $demoReportInsert->execute([
                'product', $demoProductId, $demoProductName, $demoBuyer, $demoBuyerName,
                'bad_condition', 'Produk rusak / tidak segar',
                'Kondisi ikan saat diterima terlihat kurang segar dibanding foto produk.', 'Baru',
            ]);
            $demoReportInsert->execute([
                'seller', $demoSellerId, $demoSellerName, $demoBuyer, $demoBuyerName,
                'fraud', 'Indikasi penipuan / tidak mengirim barang',
                'Pesanan belum dikirim setelah pembayaran dikonfirmasi.', 'Baru',
            ]);
        }
        $migrationInsert->execute([$reportDemoKey]);
    }

    $pdo->commit();
    fwrite(STDOUT, "Seed completed. Existing records were left unchanged.\n");
} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    fwrite(STDERR, "Seed failed: " . $error->getMessage() . "\n");
    exit(1);
}
