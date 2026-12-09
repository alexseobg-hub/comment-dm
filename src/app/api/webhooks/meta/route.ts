import { after, type NextRequest } from "next/server";
import { parseMetaEvents, verifySignature } from "@/lib/meta";
import { handleComment } from "@/lib/process";

export const runtime = "nodejs";
export const maxDuration = 30;

// Meta calls this once when you save the webhook URL.
export function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  if (p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === process.env.META_VERIFY_TOKEN) {
    return new Response(p.get("hub.challenge") ?? "");
  }
  return new Response("forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"))) {
    console.warn("[meta] bad signature: check META_APP_SECRET");
    return new Response("bad signature", { status: 401 });
  }
  const body = JSON.parse(raw);
  const events = parseMetaEvents(body);
  const fields = (body.entry ?? []).flatMap((e: { changes?: { field: string; value?: { item?: string; verb?: string } }[] }) =>
    (e.changes ?? []).map((c) => `${c.field}:${c.value?.item ?? ""}:${c.value?.verb ?? ""}`),
  );
  console.log(`[meta] object=${body.object} changes=${fields.join(",") || "none"} comments=${events.length}`);
  // Answer Meta at once; do the work after the response.
  after(async () => {
    for (const e of events) {
      try {
        const result = await handleComment(e);
        console.log(`[meta] ${e.platform} comment ${e.commentId} from ${e.userId ?? "?"}: ${result}`);
      } catch (err) {
        console.error("handleComment failed", e.commentId, err);
      }
    }
  });
  return new Response("ok");
}
