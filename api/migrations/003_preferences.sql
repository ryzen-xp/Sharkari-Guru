CREATE TABLE user_preferences (
 user_id text PRIMARY KEY,
 preferences jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
