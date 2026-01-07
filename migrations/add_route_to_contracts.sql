-- Migration: Add route_id to contracts table
-- Run this in Supabase SQL Editor

-- Add route_id column to contracts table
ALTER TABLE public.contracts 
ADD COLUMN IF NOT EXISTS route_id UUID REFERENCES public.routes(id) ON DELETE SET NULL;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_contracts_route_id ON public.contracts(route_id);
