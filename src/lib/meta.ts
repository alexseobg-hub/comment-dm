import { createHmac, timingSafeEqual } from "node:crypto";
import type { CommentEvent } from "./process";

const graph = () => `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || "v21.0"}`;

async function post(path: string, body: Record<string, unknown>) {
  const res = await fetch(`${graph()}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, access_token: process.env.META_PAGE_ACCESS_TOKEN }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `Graph API ${res.status}`);
  return json;
}

/** Private Reply: one DM per comment, within 7 days. Same endpoint for FB and IG. */
export function sendPrivateReply(commentId: string, text: string) {
  return post(`/${process.env.META_PAGE_ID}/messages`, {
    recipient: { comment_id: commentId },
    message: { text },
  });
}

export function sendPublicReply(platform: "instagram" | "facebook", commentId: string, text: string) {
  return platform === "instagram"
    ? post(`/${commentId}/replies`, { message: text })
    : post(`/${commentId}/comments`, { message: text });
}

export function verifySignature(raw: string, header: string | null): boolean {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const got = Buffer.from(header.slice(7));
  return expected.length === got.length && timingSafeEqual(expected, got);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function parseMetaEvents(body: any): CommentEvent[] {
  const out: CommentEvent[] = [];
  for (const entry of body?.entry ?? []) {
    for (const ch of entry?.changes ?? []) {
      const v = ch?.value ?? {};
      if (body.object === "instagram" && ch.field === "comments" && v.id && v.text) {
        out.push({
          platform: "instagram",
          commentId: v.id,
          postId: v.media?.id,
          text: v.text,
          userId: v.from?.id,
          username: v.from?.username,
        });
      } else if (body.object === "page" && ch.field === "feed" && v.item === "comment" && v.verb === "add" && v.message) {
        out.push({
          platform: "facebook",
          commentId: v.comment_id,
          postId: v.post_id,
          text: v.message,
          userId: v.from?.id,
          username: v.from?.name,
        });
      }
    }
  }
  return out;
}
