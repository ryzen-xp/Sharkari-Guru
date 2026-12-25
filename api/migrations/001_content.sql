CREATE TABLE roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK(length(name) BETWEEN 1 AND 80),
  grants jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(grants)='array'),
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE staff (
  user_id text PRIMARY KEY,
  active boolean NOT NULL DEFAULT true,
  is_owner boolean NOT NULL DEFAULT false,
  delegation jsonb NOT NULL DEFAULT '[]',
  authz_version integer NOT NULL DEFAULT 1
);
CREATE TABLE staff_roles (
  user_id text REFERENCES staff(user_id) ON DELETE CASCADE,
  role_id uuid REFERENCES roles(id) ON DELETE RESTRICT,
  PRIMARY KEY(user_id, role_id)
);
CREATE TABLE notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK(category IN ('jobs','results','admit-card','answer-key','admission','scholarship','important','syllabus','yojana','documents','10th-iti')),
  slug text NOT NULL CHECK(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  author_id text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  published_revision uuid,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(category,slug)
);
CREATE TABLE revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id uuid NOT NULL REFERENCES notices(id),
  number integer NOT NULL,
  content jsonb NOT NULL CHECK(jsonb_typeof(content)='object'),
  author_id text NOT NULL,
  state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','submitted','approved','published','rejected')),
  reviewer_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(notice_id,number),
  UNIQUE(notice_id,id)
);
ALTER TABLE notices ADD CONSTRAINT published_revision_owner FOREIGN KEY(id,published_revision) REFERENCES revisions(notice_id,id);
CREATE TABLE audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id text NOT NULL,
  action text NOT NULL,
  resource_id text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE outbox (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_type text NOT NULL,
  resource_id uuid NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}',
  available_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  attempts integer NOT NULL DEFAULT 0
);
CREATE TABLE saved_notices (
  user_id text NOT NULL,
  notice_id uuid NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id,notice_id)
);
CREATE INDEX notices_public ON notices(category,updated_at DESC,id) WHERE published_revision IS NOT NULL AND NOT archived;
CREATE INDEX revisions_notice ON revisions(notice_id,number DESC);
CREATE INDEX outbox_pending ON outbox(available_at,id) WHERE completed_at IS NULL;
