ALTER TABLE notices ADD COLUMN published_at timestamptz;
UPDATE notices n SET published_at = COALESCE(
  (SELECT max(a.created_at) FROM audit_events a WHERE a.resource_id=n.id::text AND a.action='content.publish'),
  n.updated_at
) WHERE n.published_revision IS NOT NULL;
CREATE INDEX notices_publication_order ON notices(published_at DESC, created_at DESC, id) WHERE published_revision IS NOT NULL AND NOT archived;

CREATE TABLE integration_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES staff(user_id) ON DELETE CASCADE,
  name text NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
  token_hash text NOT NULL UNIQUE,
  categories text[] NOT NULL CHECK(cardinality(categories) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '30 days',
  revoked_at timestamptz
);
