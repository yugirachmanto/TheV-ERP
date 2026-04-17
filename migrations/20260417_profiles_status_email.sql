-- ============================================
-- Add status and email columns to profiles
-- Run this in Supabase SQL Editor
-- ============================================

-- Add status column (invited → active)
ALTER TABLE public.profiles 
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

-- Add email column (for display in Users & Roles table)
ALTER TABLE public.profiles 
    ADD COLUMN IF NOT EXISTS email TEXT;

-- Backfill email from auth.users for existing profiles
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id AND p.email IS NULL;

-- Update the handle_new_user trigger function to also populate email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER SET search_path = ''
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO public.profiles (id, first_name, last_name, role, email, status)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'first_name', ''),
        COALESCE(NEW.raw_user_meta_data ->> 'last_name', ''),
        COALESCE(NEW.raw_user_meta_data ->> 'role', 'user'),
        NEW.email,
        CASE 
            WHEN NEW.invited_at IS NOT NULL THEN 'invited'
            ELSE 'active'
        END
    )
    ON CONFLICT (id) DO UPDATE SET
        first_name = COALESCE(EXCLUDED.first_name, public.profiles.first_name),
        last_name = COALESCE(EXCLUDED.last_name, public.profiles.last_name),
        email = COALESCE(EXCLUDED.email, public.profiles.email);
    RETURN NEW;
END;
$$;
