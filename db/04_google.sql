-- Identitas Google stabil, terpisah dari email dan metadata yang bisa diedit.
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS google_sub text;
CREATE UNIQUE INDEX IF NOT EXISTS auth_users_google_sub ON auth.users(google_sub)
  WHERE google_sub IS NOT NULL;
