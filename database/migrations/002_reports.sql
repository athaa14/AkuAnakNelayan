-- Migrasi fitur pelaporan produk/toko, tindak lanjut admin, dan notifikasi seller.
-- Jalankan sekali pada database yang dibuat sebelum fitur ini, atau cukup jalankan
-- `php database/seed.php` yang menerapkan migrasi ini secara idempoten.

ALTER TABLE sellers ADD COLUMN is_suspended BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE sellers ADD COLUMN suspension_reason VARCHAR(500) NOT NULL DEFAULT '';
ALTER TABLE sellers ADD COLUMN suspended_at DATETIME NULL;

CREATE TABLE IF NOT EXISTS reports (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    target_type ENUM('product', 'seller') NOT NULL,
    target_id INT UNSIGNED NOT NULL,
    target_name VARCHAR(120) NOT NULL,
    reporter_user_id VARCHAR(64) NULL,
    reporter_name VARCHAR(120) NOT NULL,
    reason_code VARCHAR(60) NOT NULL,
    reason_label VARCHAR(120) NOT NULL,
    detail VARCHAR(1000) NOT NULL DEFAULT '',
    status ENUM('Baru', 'Diproses', 'Selesai', 'Ditolak') NOT NULL DEFAULT 'Baru',
    admin_action VARCHAR(60) NOT NULL DEFAULT '',
    admin_note VARCHAR(1000) NOT NULL DEFAULT '',
    reviewed_by VARCHAR(64) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX reports_target_idx (target_type, target_id),
    INDEX reports_status_idx (status),
    INDEX reports_reporter_idx (reporter_user_id),
    CONSTRAINT reports_reporter_fk FOREIGN KEY (reporter_user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS seller_notifications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    seller_id INT UNSIGNED NOT NULL,
    report_id INT UNSIGNED NOT NULL,
    type VARCHAR(40) NOT NULL DEFAULT 'report_update',
    title VARCHAR(160) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX seller_notifications_seller_idx (seller_id, is_read),
    CONSTRAINT seller_notifications_seller_fk FOREIGN KEY (seller_id) REFERENCES sellers(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT seller_notifications_report_fk FOREIGN KEY (report_id) REFERENCES reports(id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;
