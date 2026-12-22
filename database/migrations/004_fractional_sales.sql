-- Keep sold quantities precise for fractional kg and ton purchases.
ALTER TABLE products MODIFY COLUMN sold DECIMAL(14,2) NOT NULL DEFAULT 0;
