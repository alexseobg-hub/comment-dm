// TikTok Business API (Accounts API). TikTok offers no DM API and no comment
// webhooks for this, so we poll recent videos and reply in public.
// Check the field names against your API version in TikTok's docs before going live.
import type { CommentEvent } from "./process";

const BASE = "https://business-api.tiktok.com/open_api/v1.3/business";

export const tiktokEnabled = () => !!(process.env.TIKTOK_ACCESS_TOKEN && process.env.TIKTOK_BUSINESS_ID);

/* eslint-disable @typescript-eslint/no-explicit-any */
async function call(method: "GET" | "POST", path: string, params: Record<string, unknown>): Promise<any> {
  const headers = { "Access-Token": process.env.TIKTOK_ACCESS_TOKEN!, "content-type": "application/json" };
  const all = { business_id: process.env.TIKTOK_BUSINESS_ID, ...params };
  const url = new URL(`${BASE}${path}`);
  if (method === "GET") {
    for (const [k, v] of Object.entries(all)) url.searchParams.set(k, typeof v === "string" ? v : JSON.stringify(v));
  }
  const res = await fetch(url, { method, headers, body: method === "POST" ? JSON.stringify(all) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || (json.code !== undefined && json.code !== 0)) throw new Error(json.message || `TikTok ${res.status}`);
  return json.data ?? {};
}

export async function fetchRecentTikTokComments(videoLimit = 10): Promise<CommentEvent[]> {
  const videos = await call("GET", "/video/list/", { fields: ["item_id", "create_time"], max_count: videoLimit });
  const out: CommentEvent[] = [];
  for (const v of videos.videos ?? []) {
    const data = await call("GET", "/comment/list/", { video_id: v.item_id, max_count: 50 });
    for (const c of data.comments ?? []) {
      if (!c.comment_id || !c.text) continue;
      out.push({
        platform: "tiktok",
        commentId: c.comment_id,
        postId: v.item_id,
        text: c.text,
        userId: c.user_id,
        username: c.username ?? c.display_name,
      });
    }
  }
  return out;
}

export function replyToTikTokComment(videoId: string, commentId: string, text: string) {
  return call("POST", "/comment/reply/create/", { video_id: videoId, comment_id: commentId, text });
}
