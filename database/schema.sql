CREATE DATABASE IF NOT EXISTS aku_anak_nelayan
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE aku_anak_nelayan;

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL DEFAULT '',
    address VARCHAR(500) NOT NULL DEFAULT '',
    profile_image VARCHAR(500) NOT NULL DEFAULT '',
    role ENUM('buyer', 'seller') NOT NULL DEFAULT 'buyer',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sellers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    owner_user_id VARCHAR(64) NOT NULL UNIQUE,
    shop_name VARCHAR(120) NOT NULL,
    owner_name VARCHAR(120) NOT NULL,
    location VARCHAR(160) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    rating DECIMAL(2,1) NOT NULL DEFAULT 0,
    total_products INT UNSIGNED NOT NULL DEFAULT 0,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    description VARCHAR(1000) NOT NULL DEFAULT '',
    image VARCHAR(500) NOT NULL DEFAULT '',
    is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    suspension_reason VARCHAR(500) NOT NULL DEFAULT '',
    suspended_at DATETIME NULL,
    joined_at DATE NULL,
    CONSTRAINT sellers_owner_fk FOREIGN KEY (owner_user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    name VARCHAR(60) NOT NULL PRIMARY KEY,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL,
    category VARCHAR(60) NOT NULL,
    price INT UNSIGNED NOT NULL,
    stock DECIMAL(10,2) NOT NULL DEFAULT 0,
    stock_unit ENUM('kg','ton') NOT NULL DEFAULT 'kg',
    freshness ENUM('Sangat Segar','Segar','Perlu Segera Diolah') NOT NULL DEFAULT 'Segar',
    catch_date DATE NOT NULL,
    catch_time TIME NOT NULL,
    catch_location VARCHAR(120) NOT NULL,
    description VARCHAR(600) NOT NULL DEFAULT '',
    image VARCHAR(500) NOT NULL,
    proof_images JSON NOT NULL DEFAULT (JSON_ARRAY()),
    seller_id INT UNSIGNED NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    rating DECIMAL(2,1) NOT NULL DEFAULT 0,
    sold DECIMAL(14,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX products_name_idx (name),
    INDEX products_category_idx (category),
    INDEX products_seller_idx (seller_id),
    CONSTRAINT products_category_fk FOREIGN KEY (category) REFERENCES categories(name)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT products_seller_fk FOREIGN KEY (seller_id) REFERENCES sellers(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(40) NOT NULL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    seller_id INT UNSIGNED NOT NULL,
    recipient_name VARCHAR(120) NOT NULL DEFAULT '',
    recipient_phone VARCHAR(30) NOT NULL DEFAULT '',
    shipping_address VARCHAR(500) NOT NULL,
    payment_method VARCHAR(40) NOT NULL,
    note VARCHAR(1000) NOT NULL DEFAULT '',
    subtotal INT UNSIGNED NOT NULL,
    shipping_cost INT UNSIGNED NOT NULL,
    total INT UNSIGNED NOT NULL,
    status VARCHAR(40) NOT NULL,
    stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
    checkout_id VARCHAR(40) NOT NULL DEFAULT '',
    checkout_total INT UNSIGNED NOT NULL DEFAULT 0,
    receipt_code VARCHAR(80) NOT NULL DEFAULT '',
    payment_status VARCHAR(60) NOT NULL DEFAULT '',
    paid_at DATETIME NULL,
    sold_counted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL,
    CONSTRAINT orders_user_fk FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT orders_seller_fk FOREIGN KEY (seller_id) REFERENCES sellers(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX orders_user_idx (user_id),
    INDEX orders_seller_idx (seller_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(40) NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    seller_id INT UNSIGNED NOT NULL,
    product_name VARCHAR(120) NOT NULL,
    price INT UNSIGNED NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    subtotal INT UNSIGNED NOT NULL,
    CONSTRAINT order_items_order_fk FOREIGN KEY (order_id) REFERENCES orders(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT order_items_product_fk FOREIGN KEY (product_id) REFERENCES products(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT order_items_seller_fk FOREIGN KEY (seller_id) REFERENCES sellers(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(40) NOT NULL,
    status VARCHAR(120) NOT NULL,
    changed_at DATETIME NOT NULL,
    CONSTRAINT order_history_order_fk FOREIGN KEY (order_id) REFERENCES orders(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX order_history_order_idx (order_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
    id INT UNSIGNED NOT NULL PRIMARY KEY,
    product_id INT UNSIGNED NOT NULL,
    user_id VARCHAR(64) NULL,
    user_name VARCHAR(120) NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    comment VARCHAR(1000) NOT NULL DEFAULT '',
    review_date DATE NOT NULL,
    is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
    image VARCHAR(500) NULL,
    CONSTRAINT reviews_product_fk FOREIGN KEY (product_id) REFERENCES products(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT reviews_user_fk FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cart_items (
    user_id VARCHAR(64) NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (user_id, product_id),
    CONSTRAINT cart_user_fk FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT cart_product_fk FOREIGN KEY (product_id) REFERENCES products(id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS wishlist_items (
    user_id VARCHAR(64) NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (user_id, product_id),
    CONSTRAINT wishlist_user_fk FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT wishlist_product_fk FOREIGN KEY (product_id) REFERENCES products(id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS site_settings (
    setting_key VARCHAR(80) NOT NULL PRIMARY KEY,
    setting_value JSON NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS site_content (
    content_key VARCHAR(80) NOT NULL PRIMARY KEY,
    content_value JSON NOT NULL
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS seed_migrations (
    migration_key VARCHAR(120) NOT NULL PRIMARY KEY,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
