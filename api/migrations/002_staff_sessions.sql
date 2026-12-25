CREATE TABLE staff_verifications (
  session_id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES staff(user_id) ON DELETE CASCADE,
  verified_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  authz_version integer NOT NULL
);
