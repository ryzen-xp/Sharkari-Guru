import type pg from 'pg';

export type NoticeQuery = { q?: string; category?: string; slug?: string; limit: number; offset: number };

export async function searchNotices(pool: Pick<pg.Pool, 'query'>, query: NoticeQuery) {
  const q = query.q?.trim() || '';
  const params: unknown[] = [query.category ?? null, query.limit, query.offset, query.slug ?? null];
  const base = `SELECT n.id,n.category,n.slug,n.updated_at,n.published_at,n.created_at,r.content
    FROM notices n JOIN revisions r ON r.id=n.published_revision`;
  const visible = `NOT n.archived AND ($1::text IS NULL OR n.category=$1) AND ($4::text IS NULL OR n.slug=$4)`;
  if (!q) return (await pool.query(`${base} WHERE ${visible}
    ORDER BY n.published_at DESC,n.created_at DESC,n.id LIMIT $2 OFFSET $3`, params)).rows;

  // Escape LIKE metacharacters; every query value is passed as a SQL parameter.
  params.push(q, `%${q.replace(/[\\%_]/g, '\\$&')}%`);
  return (await pool.query(`${base}
    CROSS JOIN (SELECT plainto_tsquery('english', $5) || plainto_tsquery('simple', $5) AS terms) search
    WHERE ${visible} AND (
      r.search_vector @@ search.terms
      OR r.search_title ILIKE $6
      OR (length($5) >= 4 AND r.search_title %> $5)
    )
    ORDER BY (ts_rank_cd(r.search_vector, search.terms, 32)
      + CASE WHEN r.search_title ILIKE $6 THEN 1 ELSE 0 END
      + word_similarity($5, r.search_title) * 0.2) DESC,
      n.published_at DESC,n.created_at DESC,n.id
    LIMIT $2 OFFSET $3`, params)).rows;
}
