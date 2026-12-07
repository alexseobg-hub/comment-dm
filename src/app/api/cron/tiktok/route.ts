import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { handleComment } from "@/lib/process";
import { fetchRecentTikTokComments, tiktokEnabled } from "@/lib/tiktok";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("unauthorized", { status: 401 });
  }
  if (!tiktokEnabled()) return Response.json({ skipped: "tiktok not configured" });

  const comments = await fetchRecentTikTokComments();
  if (comments.length === 0) return Response.json({ checked: 0 });

  // Skip comments already handled on an earlier run.
  const ids = comments.map((c) => c.commentId);
  const seen = await db()`select comment_id from deliveries where platform = 'tiktok' and comment_id = any(${ids})`;
  const seenSet = new Set(seen.map((r) => r.comment_id as string));

  const results: Record<string, number> = {};
  for (const c of comments) {
    if (seenSet.has(c.commentId)) continue;
    const r = await handleComment(c);
    results[r] = (results[r] ?? 0) + 1;
  }
  return Response.json({ checked: comments.length, results });
}
