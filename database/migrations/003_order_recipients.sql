-- Jalankan sekali pada skema lama, atau gunakan database/seed.php untuk migrasi idempoten.
ALTER TABLE orders ADD COLUMN recipient_name VARCHAR(120) NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN recipient_phone VARCHAR(30) NOT NULL DEFAULT '';
