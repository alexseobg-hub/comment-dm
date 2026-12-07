import { db, type Platform, type Rule } from "./db";
import { pickRule, renderMessage } from "./match";
import { sendPrivateReply, sendPublicReply } from "./meta";
import { replyToTikTokComment } from "./tiktok";

export interface CommentEvent {
  platform: Platform;
  commentId: string;
  postId?: string;
  text: string;
  userId?: string;
  username?: string;
}

const ownIds = () => [process.env.META_PAGE_ID, process.env.META_IG_USER_ID, process.env.TIKTOK_BUSINESS_ID].filter(Boolean);

export async function handleComment(e: CommentEvent): Promise<string> {
  if (e.userId && ownIds().includes(e.userId)) return "own_comment";

  const sql = db();
  const rules = (await sql`select * from rules where active = true`) as Rule[];
  const rule = pickRule(rules, e.platform, e.postId, e.text);
  if (!rule) return "no_match";

  // Claim the comment. The unique key stops Meta's webhook retries from sending twice.
  const claimed = await sql`
    insert into deliveries (platform, comment_id, rule_id, user_id, username, comment_text, status)
    values (${e.platform}, ${e.commentId}, ${rule.id}, ${e.userId ?? null}, ${e.username ?? null}, ${e.text}, 'pending')
    on conflict (platform, comment_id) do nothing
    returning id`;
  if (claimed.length === 0) return "duplicate_comment";
  const id = claimed[0].id as number;

  if (e.userId) {
    const prior = await sql`
      select 1 from deliveries
      where platform = ${e.platform} and user_id = ${e.userId} and rule_id = ${rule.id}
        and status = 'sent' and id <> ${id} limit 1`;
    if (prior.length) {
      await sql`update deliveries set status = 'already_received' where id = ${id}`;
      return "already_received";
    }
  }

  try {
    if (e.platform === "tiktok") {
      // TikTok has no DM API: public reply only.
      const text = renderMessage(rule.public_reply || rule.dm_text, { name: e.username, link: null });
      await replyToTikTokComment(e.postId!, e.commentId, text);
    } else {
      const dm = renderMessage(rule.dm_text, { name: e.username, link: rule.file_url });
      await sendPrivateReply(e.commentId, dm);
      if (rule.public_reply) {
        await sendPublicReply(e.platform, e.commentId, renderMessage(rule.public_reply, { name: e.username, link: null }));
      }
    }
    await sql`update deliveries set status = 'sent' where id = ${id}`;
    return "sent";
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await sql`update deliveries set status = 'error', error = ${msg} where id = ${id}`;
    return "error";
  }
}
