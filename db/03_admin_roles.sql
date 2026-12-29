-- Hanya backend pemilik database yang dapat membaca faktor atau mengubah peran.
CREATE TABLE IF NOT EXISTS auth.admin_factors (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  sealed_secret text,
  pending_until timestamptz,
  activated_at timestamptz,
  last_step bigint NOT NULL DEFAULT -1,
  failures integer NOT NULL DEFAULT 0,
  blocked_until timestamptz
);
REVOKE ALL ON auth.admin_factors FROM PUBLIC, anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.admin_update_user_role(uuid,text)
  FROM PUBLIC, anon, authenticated, service_role;

-- Perubahan identitas profil tidak boleh memindahkan hak akses ke akun lain.
CREATE OR REPLACE FUNCTION auth.guard_profile_identity() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_user IN ('authenticated','anon') THEN
    IF TG_OP = 'UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR
                             NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id) THEN
      RAISE EXCEPTION 'Identitas profil tidak dapat diubah';
    END IF;
    IF TG_OP = 'INSERT' AND (NEW.auth_user_id IS DISTINCT FROM auth.uid()
        OR NEW.id IS DISTINCT FROM auth.uid()) THEN
      RAISE EXCEPTION 'Identitas profil tidak sesuai';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_profile_identity ON public.user_profiles;
CREATE TRIGGER guard_profile_identity BEFORE INSERT OR UPDATE ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION auth.guard_profile_identity();
