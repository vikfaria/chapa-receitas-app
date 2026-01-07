-- ============================================
-- FIX: Corrigir recursão infinita nas políticas RLS
-- Execute isto no Supabase SQL Editor
-- ============================================

-- Remover políticas antigas
DROP POLICY IF EXISTS "Admins can view admin_users" ON admin_users;
DROP POLICY IF EXISTS "Super admins can manage admin_users" ON admin_users;

-- Nova política: Utilizadores podem ver o seu próprio registo de admin
CREATE POLICY "Users can view own admin record" ON admin_users
    FOR SELECT USING (user_id = auth.uid());

-- Nova política: Super admins podem ver todos (usando função directa)
CREATE POLICY "Super admins can view all" ON admin_users
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM admin_users au 
            WHERE au.user_id = auth.uid() 
            AND au.role = 'super_admin'
        )
    );

-- Política para insert/update/delete apenas por super admins
CREATE POLICY "Super admins can manage all" ON admin_users
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM admin_users au 
            WHERE au.user_id = auth.uid() 
            AND au.role = 'super_admin'
        )
    );

-- ============================================
-- Alternativa mais simples: Desativar RLS para admin_users
-- (comentar acima e descomentar abaixo se ainda houver problemas)
-- ============================================

-- ALTER TABLE admin_users DISABLE ROW LEVEL SECURITY;
