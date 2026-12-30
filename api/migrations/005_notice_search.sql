CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Generated columns backfill existing revisions and update automatically.
-- Public queries must always join through notices.published_revision.
ALTER TABLE revisions ADD COLUMN search_title text GENERATED ALWAYS AS (
  coalesce(content->>'titleEn','') || ' ' || coalesce(content->>'titleHi','')
) STORED;

ALTER TABLE revisions ADD COLUMN search_vector tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('english'::regconfig, coalesce(content->>'titleEn','')), 'A') ||
  setweight(to_tsvector('simple'::regconfig, coalesce(content->>'titleEn','') || ' ' || coalesce(content->>'titleHi','')), 'A') ||
  setweight(jsonb_to_tsvector('english'::regconfig, content, '["string", "numeric"]'::jsonb), 'B') ||
  setweight(jsonb_to_tsvector('simple'::regconfig, content, '["string", "numeric"]'::jsonb), 'B')
) STORED;

CREATE INDEX revisions_search_vector ON revisions USING gin(search_vector);
CREATE INDEX revisions_search_title ON revisions USING gin(search_title gin_trgm_ops);
