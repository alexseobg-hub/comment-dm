import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | null = null;

/** Lazy client so builds work without DATABASE_URL. */
export function db(): NeonQueryFunction<false, false> {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    client = neon(url);
  }
  return client;
}

export type Platform = "instagram" | "facebook" | "tiktok";

export interface Rule {
  id: number;
  name: string;
  platforms: Platform[];
  post_id: string | null;
  keywords: string[];
  match_mode: "contains" | "exact";
  dm_text: string;
  file_url: string | null;
  public_reply: string | null;
  active: boolean;
  created_at: string;
}

export interface Delivery {
  id: number;
  platform: Platform;
  comment_id: string;
  rule_id: number | null;
  user_id: string | null;
  username: string | null;
  comment_text: string | null;
  status: string;
  error: string | null;
  created_at: string;
}

const SCHEMA = [
  `create table if not exists rules (
    id serial primary key,
    name text not null,
    platforms text[] not null default '{instagram,facebook}',
    post_id text,
    keywords text[] not null,
    match_mode text not null default 'contains',
    dm_text text not null,
    file_url text,
    public_reply text,
    active boolean not null default true,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists deliveries (
    id serial primary key,
    platform text not null,
    comment_id text not null,
    rule_id int references rules(id) on delete set null,
    user_id text,
    username text,
    comment_text text,
    status text not null,
    error text,
    created_at timestamptz not null default now(),
    unique (platform, comment_id)
  )`,
  `create index if not exists deliveries_user_rule on deliveries (platform, user_id, rule_id)`,
  `create index if not exists deliveries_created on deliveries (created_at desc)`,
];

export async function initSchema() {
  const sql = db();
  for (const stmt of SCHEMA) await sql.query(stmt);
}
