-- ==========================================
-- DIAGNÓSTICO: Verificar se o utilizador existe
-- Execute no Supabase SQL Editor
-- ==========================================

-- Lista todos os utilizadores para verificar se 'teste2@gmail.com' existe
SELECT 
    id,
    email,
    created_at,
    email_confirmed_at,
    last_sign_in_at
FROM auth.users
WHERE email ILIKE '%teste%' OR email ILIKE '%test%'
ORDER BY created_at DESC;

-- Se não aparecer nenhum resultado, o utilizador NÃO EXISTE.
-- Se aparecer mas 'email_confirmed_at' for NULL, o email não foi confirmado.

-- ==========================================
-- SOLUÇÃO: Usar Supabase Dashboard
-- ==========================================
-- O Supabase NÃO permite alterar passwords diretamente via SQL.
-- 
-- OPÇÃO 1 (Recomendada):
-- 1. Vá ao Supabase Dashboard > Authentication > Users
-- 2. Encontre o utilizador 'teste2@gmail.com'
-- 3. Clique nos 3 pontos (...) e escolha "Send password recovery"
-- 4. O utilizador receberá email para definir nova password
--
-- OPÇÃO 2 (Se não existir):
-- 1. Crie um novo utilizador no Dashboard
-- 2. Ou registe-se novamente pela app
