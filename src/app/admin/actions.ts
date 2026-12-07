"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { put } from "@vercel/blob";
import { db, initSchema } from "@/lib/db";
import { SESSION_COOKIE, isValidSession } from "@/lib/session";

// Server actions are public endpoints: check the session in each one.
async function requireAdmin() {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/login");
}

export async function setupDatabase() {
  await requireAdmin();
  await initSchema();
  revalidatePath("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

const PLATFORMS = ["instagram", "facebook", "tiktok"];

export async function saveRule(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || null;
  const name = String(formData.get("name") ?? "").trim();
  const keywords = String(formData.get("keywords") ?? "")
    .split(/[,\n]/)
    .map((k) => k.trim())
    .filter(Boolean);
  const platforms = PLATFORMS.filter((p) => formData.get(`p_${p}`) === "on");
  const postId = String(formData.get("post_id") ?? "").trim() || null;
  const matchMode = formData.get("match_mode") === "exact" ? "exact" : "contains";
  const dmText = String(formData.get("dm_text") ?? "").trim();
  const publicReply = String(formData.get("public_reply") ?? "").trim() || null;
  const active = formData.get("active") === "on";
  let fileUrl = String(formData.get("file_url") ?? "").trim() || null;

  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    const blob = await put(`files/${file.name}`, file, { access: "public", addRandomSuffix: true });
    fileUrl = blob.url;
  }

  if (!name || keywords.length === 0 || platforms.length === 0 || !dmText) {
    redirect(`/admin/rules/${id ?? "new"}?e=1`);
  }

  const sql = db();
  if (id) {
    await sql`update rules set name=${name}, platforms=${platforms}, post_id=${postId}, keywords=${keywords},
      match_mode=${matchMode}, dm_text=${dmText}, file_url=${fileUrl}, public_reply=${publicReply}, active=${active}
      where id=${id}`;
  } else {
    await sql`insert into rules (name, platforms, post_id, keywords, match_mode, dm_text, file_url, public_reply, active)
      values (${name}, ${platforms}, ${postId}, ${keywords}, ${matchMode}, ${dmText}, ${fileUrl}, ${publicReply}, ${active})`;
  }
  revalidatePath("/admin");
  redirect("/admin");
}

export async function toggleRule(formData: FormData) {
  await requireAdmin();
  await db()`update rules set active = not active where id = ${Number(formData.get("id"))}`;
  revalidatePath("/admin");
}

export async function deleteRule(formData: FormData) {
  await requireAdmin();
  await db()`delete from rules where id = ${Number(formData.get("id"))}`;
  revalidatePath("/admin");
}
