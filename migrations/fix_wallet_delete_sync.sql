-- ============================================
-- CORRECÇÃO: Adicionar trigger DELETE para wallet
-- Quando manutenção ou documento é eliminado, a transação
-- correspondente na wallet também deve ser eliminada
-- Execute este SQL no Supabase SQL Editor
-- ============================================

-- TRIGGER DELETE para manutenção
CREATE OR REPLACE FUNCTION delete_maintenance_transaction()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM wallet_transactions 
    WHERE reference_id = OLD.id AND type = 'maintenance';
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_maintenance_transaction_delete ON maintenance_records;

CREATE TRIGGER trigger_maintenance_transaction_delete
AFTER DELETE ON maintenance_records
FOR EACH ROW
EXECUTE FUNCTION delete_maintenance_transaction();

-- TRIGGER UPDATE para manutenção (actualiza valor se custo mudar)
CREATE OR REPLACE FUNCTION update_maintenance_transaction()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE wallet_transactions 
    SET amount = NEW.cost_total,
        description = CONCAT('Manutenção: ', COALESCE(NEW.description, NEW.maintenance_type)),
        date = NEW.date
    WHERE reference_id = NEW.id AND type = 'maintenance';
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_maintenance_transaction_update ON maintenance_records;

CREATE TRIGGER trigger_maintenance_transaction_update
AFTER UPDATE ON maintenance_records
FOR EACH ROW
EXECUTE FUNCTION update_maintenance_transaction();

-- ============================================
-- TRIGGER DELETE para documentos (se existir custo)
-- ============================================

CREATE OR REPLACE FUNCTION delete_document_transaction()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM wallet_transactions 
    WHERE reference_id = OLD.id AND type = 'document';
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_document_transaction_delete ON vehicle_documents;

CREATE TRIGGER trigger_document_transaction_delete
AFTER DELETE ON vehicle_documents
FOR EACH ROW
EXECUTE FUNCTION delete_document_transaction();

-- ============================================
-- FIM
-- ============================================
