<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

const REPORT_REASONS = [
    'product' => [
        'misleading_info' => 'Informasi produk menyesatkan',
        'bad_condition' => 'Produk rusak / tidak segar',
        'fake_photo' => 'Foto produk tidak sesuai',
        'unfair_price' => 'Harga tidak wajar',
        'prohibited_product' => 'Produk terlarang / tidak layak jual',
        'other_product' => 'Lainnya',
    ],
    'seller' => [
        'fraud' => 'Indikasi penipuan / tidak mengirim barang',
        'abusive_behavior' => 'Sikap kasar / pelanggaran etika',
        'fake_identity' => 'Identitas toko palsu',
        'spam' => 'Spam / promosi tidak sah',
        'policy_violation' => 'Pelanggaran kebijakan marketplace',
        'other_seller' => 'Lainnya',
    ],
];

const REPORT_STATUSES = ['Baru', 'Diproses', 'Selesai', 'Ditolak'];

const REPORT_ADMIN_ACTIONS = [
    '' => 'Tanpa aksi',
    'Peringatan' => 'Peringatan',
    'Sembunyikan Produk' => 'Sembunyikan Produk',
    'Suspend Toko' => 'Suspend Toko',
    'Aktifkan Kembali' => 'Aktifkan Kembali',
    'Tolak Laporan' => 'Tolak Laporan',
];

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(['error' => 'Metode HTTP tidak didukung.'], 405);
}

$user = requireLogin();
requireCsrf();
$input = requestJson();
$action = (string)($input['action'] ?? '');
$role = (string)($user['role'] ?? '');
$pdo = database();

try {
    if ($action === 'create') {
        if ($role !== 'buyer') {
            respond(['error' => 'Hanya pembeli yang dapat mengirim laporan.'], 403);
        }
        $targetType = (string)($input['targetType'] ?? '');
        $targetId = filter_var($input['targetId'] ?? null, FILTER_VALIDATE_INT);
        $reasonCode = (string)($input['reasonCode'] ?? '');
        $detail = trim((string)($input['detail'] ?? ''));
        if (!isset(REPORT_REASONS[$targetType]) || !$targetId || $targetId <= 0
            || !isset(REPORT_REASONS[$targetType][$reasonCode]) || strlen($detail) > 1000) {
            respond(['error' => 'Data laporan tidak valid. Pilih target dan alasan yang tersedia.'], 422);
        }
        if (str_starts_with($reasonCode, 'other_') && $detail === '') {
            respond(['error' => 'Keterangan wajib diisi jika memilih alasan Lainnya.'], 422);
        }

        $pdo->beginTransaction();
        if ($targetType === 'product') {
            $target = $pdo->prepare(
                'SELECT p.id, p.name, p.is_published, s.is_suspended
                 FROM products p JOIN sellers s ON s.id = p.seller_id WHERE p.id = ? FOR UPDATE'
            );
            $target->execute([$targetId]);
            $row = $target->fetch();
            if (!$row || !(bool)$row['is_published'] || (bool)$row['is_suspended']) {
                respond(['error' => 'Produk ini tidak tersedia untuk dilaporkan.'], 409);
            }
            $targetName = (string)$row['name'];
        } else {
            $target = $pdo->prepare('SELECT id, shop_name, is_suspended FROM sellers WHERE id = ? FOR UPDATE');
            $target->execute([$targetId]);
            $row = $target->fetch();
            if (!$row || (bool)$row['is_suspended']) {
                respond(['error' => 'Toko ini tidak tersedia untuk dilaporkan.'], 409);
            }
            $targetName = (string)$row['shop_name'];
        }

        $duplicate = $pdo->prepare(
            "SELECT 1 FROM reports
             WHERE reporter_user_id = ? AND target_type = ? AND target_id = ? AND status IN ('Baru', 'Diproses')
             LIMIT 1"
        );
        $duplicate->execute([(string)$user['id'], $targetType, $targetId]);
        if ($duplicate->fetchColumn() !== false) {
            respond(['error' => 'Anda sudah mengirim laporan untuk target ini dan masih menunggu tindak lanjut.'], 409);
        }

        $insert = $pdo->prepare(
            'INSERT INTO reports
             (target_type, target_id, target_name, reporter_user_id, reporter_name, reason_code, reason_label, detail, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $insert->execute([
            $targetType, $targetId, substr($targetName, 0, 120), (string)$user['id'],
            substr((string)($user['name'] ?? 'Pembeli'), 0, 120), $reasonCode,
            substr(REPORT_REASONS[$targetType][$reasonCode], 0, 120), $detail, 'Baru',
        ]);
        $reportId = (int)$pdo->lastInsertId();
        $pdo->commit();
        respond(['created' => true, 'id' => $reportId], 201);
    }

    if ($action === 'resolve') {
        if ($role !== 'admin') {
            respond(['error' => 'Hanya administrator yang dapat menindaklanjuti laporan.'], 403);
        }
        $reportId = filter_var($input['reportId'] ?? null, FILTER_VALIDATE_INT);
        $status = (string)($input['status'] ?? '');
        $adminAction = (string)($input['adminAction'] ?? '');
        $adminNote = trim((string)($input['adminNote'] ?? ''));
        if (!$reportId || $reportId <= 0 || !in_array($status, REPORT_STATUSES, true)
            || $status === 'Baru' || !array_key_exists($adminAction, REPORT_ADMIN_ACTIONS)
            || strlen($adminNote) > 1000) {
            respond(['error' => 'Data tindak lanjut tidak valid.'], 422);
        }
        if (in_array($adminAction, ['Sembunyikan Produk', 'Suspend Toko', 'Aktifkan Kembali'], true) && $adminNote === '') {
            respond(['error' => 'Catatan admin wajib diisi untuk tindakan ini.'], 422);
        }
        if ($status === 'Ditolak' && !in_array($adminAction, ['', 'Tolak Laporan'], true)) {
            respond(['error' => 'Laporan yang ditolak tidak dapat menerapkan tindakan moderasi.'], 422);
        }

        $pdo->beginTransaction();
        $reportQuery = $pdo->prepare('SELECT * FROM reports WHERE id = ? FOR UPDATE');
        $reportQuery->execute([$reportId]);
        $report = $reportQuery->fetch();
        if (!$report) {
            respond(['error' => 'Laporan tidak ditemukan.'], 404);
        }
        $targetType = (string)$report['target_type'];
        $targetId = (int)$report['target_id'];
        $sellerId = null;

        if ($targetType === 'product') {
            $productQuery = $pdo->prepare('SELECT id, name, seller_id FROM products WHERE id = ?');
            $productQuery->execute([$targetId]);
            $product = $productQuery->fetch();
            $sellerId = $product ? (int)$product['seller_id'] : null;
            if ($adminAction === 'Suspend Toko' && $sellerId === null) {
                respond(['error' => 'Toko terkait produk tidak ditemukan.'], 409);
            }
            if ($adminAction === 'Sembunyikan Produk') {
                if (!$product) {
                    respond(['error' => 'Produk tidak ditemukan.'], 409);
                }
                $pdo->prepare('UPDATE products SET is_published = 0 WHERE id = ?')->execute([$targetId]);
            }
            if ($adminAction === 'Aktifkan Kembali' && $product) {
                $pdo->prepare('UPDATE products SET is_published = 1 WHERE id = ?')->execute([$targetId]);
            }
        } else {
            $sellerQuery = $pdo->prepare('SELECT id, shop_name FROM sellers WHERE id = ?');
            $sellerQuery->execute([$targetId]);
            $seller = $sellerQuery->fetch();
            $sellerId = $seller ? (int)$seller['id'] : null;
            if (in_array($adminAction, ['Suspend Toko', 'Aktifkan Kembali'], true) && !$seller) {
                respond(['error' => 'Toko tidak ditemukan.'], 409);
            }
            if ($adminAction === 'Sembunyikan Produk') {
                respond(['error' => 'Aksi Sembunyikan Produk hanya berlaku untuk laporan produk.'], 422);
            }
        }

        if ($adminAction === 'Suspend Toko' && $sellerId !== null) {
            $pdo->prepare(
                'UPDATE sellers SET is_suspended = 1, suspension_reason = ?, suspended_at = CURRENT_TIMESTAMP WHERE id = ?'
            )->execute([substr($adminNote, 0, 500), $sellerId]);
        }
        if ($adminAction === 'Aktifkan Kembali' && $sellerId !== null) {
            $pdo->prepare(
                "UPDATE sellers SET is_suspended = 0, suspension_reason = '', suspended_at = NULL WHERE id = ?"
            )->execute([$sellerId]);
        }

        $update = $pdo->prepare(
            'UPDATE reports SET status = ?, admin_action = ?, admin_note = ?, reviewed_by = ? WHERE id = ?'
        );
        $update->execute([$status, $adminAction, $adminNote, 'admin', $reportId]);

        $notificationId = null;
        if ($sellerId !== null) {
            $targetLabel = $targetType === 'product' ? 'produk' : 'toko';
            $actionLabel = REPORT_ADMIN_ACTIONS[$adminAction];
            $title = 'Tindak lanjut laporan ' . $targetLabel . ': ' . substr((string)$report['target_name'], 0, 80);
            $message = "Laporan terhadap {$targetLabel} \"{$report['target_name']}\" dengan alasan \"{$report['reason_label']}\" "
                . "telah ditindaklanjuti oleh admin. Aksi: {$actionLabel}."
                . ($adminNote !== '' ? " Catatan admin: {$adminNote}" : '');
            $notification = $pdo->prepare(
                'INSERT INTO seller_notifications (seller_id, report_id, type, title, message)
                 VALUES (?, ?, ?, ?, ?)'
            );
            $notification->execute([
                $sellerId, $reportId, $status === 'Ditolak' ? 'report_dismissed' : 'report_action',
                substr($title, 0, 160), substr($message, 0, 1000),
            ]);
            $notificationId = (int)$pdo->lastInsertId();
        }

        $pdo->commit();
        respond(['resolved' => true, 'notificationId' => $notificationId]);
    }

    if ($action === 'markRead' || $action === 'markAllRead') {
        if ($role !== 'seller') {
            respond(['error' => 'Hanya seller yang dapat membaca notifikasi ini.'], 403);
        }
        $sellerId = (int)($user['sellerId'] ?? 0);
        if ($sellerId <= 0) {
            respond(['error' => 'Profil toko tidak ditemukan.'], 403);
        }
        $pdo->beginTransaction();
        if ($action === 'markAllRead') {
            $pdo->prepare('UPDATE seller_notifications SET is_read = 1 WHERE seller_id = ?')->execute([$sellerId]);
        } else {
            $notificationId = filter_var($input['notificationId'] ?? null, FILTER_VALIDATE_INT);
            if (!$notificationId || $notificationId <= 0) {
                respond(['error' => 'ID notifikasi tidak valid.'], 422);
            }
            $pdo->prepare('UPDATE seller_notifications SET is_read = 1 WHERE id = ? AND seller_id = ?')
                ->execute([$notificationId, $sellerId]);
        }
        $pdo->commit();
        respond(['read' => true]);
    }

    respond(['error' => 'Aksi laporan tidak dikenal.'], 400);
} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Report operation failed: ' . $error->getMessage());
    respond(['error' => 'Laporan tidak dapat diproses. Coba kembali.'], 409);
}
