-- ==========================================
-- SCRIPT: ATUALIZAR PASSWORD MANUALMENTE
-- Execute no Supabase SQL Editor
-- ==========================================

-- A extensão pgcrypto é necessária para gerar o hash (normalmente já vem instalada)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Atualiza a password do utilizador 'teste2@gmail.com' para '123456'
UPDATE auth.users
SET encrypted_password = crypt('123456', gen_salt('bf'))
WHERE email = 'teste2@gmail.com';

-- INSTRUÇÕES:
-- 1. Execute o script.
-- 2. Se o resultado disser "UPDATE 1", a senha foi alterada com sucesso.
-- 3. Se disser "UPDATE 0", significa que o email 'teste2@gmail.com' NÃO EXISTE na base de dados.
