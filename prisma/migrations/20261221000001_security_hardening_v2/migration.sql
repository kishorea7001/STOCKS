-- Security hardening v2 migration:
-- 1. Convert Product.currentStock, Product.pricePerUnit, and TransactionLog.quantityChanged to fixed-point DECIMAL
-- 2. Replace case-sensitive unique index on Product(ownerId, name) with partial case-insensitive index on active rows
-- 3. Add server-assigned TransactionSource enum/column on TransactionLog to prevent audit-source spoofing
-- 4. Enforce DB-level append-only immutability on AuditLog and TransactionLog via triggers

-- CreateEnum
CREATE TYPE "TransactionSource" AS ENUM ('MANUAL', 'VOICE_VERIFIED', 'SYSTEM_RESET', 'SEED', 'API');

-- Convert FLOAT columns to fixed-point DECIMAL
ALTER TABLE "Product"
    ALTER COLUMN "currentStock" TYPE DECIMAL(12, 3) USING round("currentStock"::numeric, 3),
    ALTER COLUMN "currentStock" SET DEFAULT 0,
    ALTER COLUMN "pricePerUnit" TYPE DECIMAL(12, 2) USING round("pricePerUnit"::numeric, 2),
    ALTER COLUMN "pricePerUnit" SET DEFAULT 0;

ALTER TABLE "TransactionLog"
    ADD COLUMN "source" "TransactionSource" NOT NULL DEFAULT 'MANUAL',
    ALTER COLUMN "quantityChanged" TYPE DECIMAL(12, 3) USING round("quantityChanged"::numeric, 3);

-- Replace case-sensitive unique constraint so soft-deleted rows keep separate history
-- and case-variant duplicate names ("Rice" vs "rice") are rejected while active.
DROP INDEX IF EXISTS "Product_ownerId_name_key";
CREATE INDEX IF NOT EXISTS "Product_ownerId_name_idx" ON "Product"("ownerId", "name");
CREATE UNIQUE INDEX IF NOT EXISTS "Product_ownerId_lower_name_active_key"
    ON "Product"("ownerId", lower("name"))
    WHERE "deletedAt" IS NULL;

-- Append-only enforcement triggers for AuditLog and TransactionLog
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit and transaction logs are append-only and cannot be modified or deleted.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_auditlog_append_only" ON "AuditLog";
CREATE TRIGGER "trg_auditlog_append_only"
    BEFORE UPDATE OR DELETE ON "AuditLog"
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

DROP TRIGGER IF EXISTS "trg_transactionlog_append_only" ON "TransactionLog";
CREATE TRIGGER "trg_transactionlog_append_only"
    BEFORE UPDATE OR DELETE ON "TransactionLog"
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();
