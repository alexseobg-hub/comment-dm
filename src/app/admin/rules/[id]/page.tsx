import Link from "next/link";
import { notFound } from "next/navigation";
import { db, type Rule } from "@/lib/db";
import { saveRule } from "../../actions";

export default async function RulePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ e?: string }>;
}) {
  const { id } = await params;
  const { e } = await searchParams;
  let rule: Partial<Rule> = { platforms: ["instagram", "facebook"], match_mode: "contains", active: true };
  if (id !== "new") {
    const rows = (await db()`select * from rules where id = ${Number(id)}`) as Rule[];
    if (!rows[0]) notFound();
    rule = rows[0];
  }
  const has = (p: string) => rule.platforms?.includes(p as Rule["platforms"][number]);

  return (
    <>
      <p><Link href="/admin">← Назад</Link></p>
      <h1>{id === "new" ? "Ново правило" : rule.name}</h1>
      {e && <p className="err">Попълни име, поне една ключова дума, поне една мрежа и текст на съобщението.</p>}
      <form action={saveRule} className="stack card">
        {rule.id && <input type="hidden" name="id" value={rule.id} />}
        <label>
          Име <small>само за теб, например „Безплатен гайд декември“</small>
          <input type="text" name="name" defaultValue={rule.name} required />
        </label>
        <label>
          Ключови думи <small>разделени със запетая. Главни/малки букви и емоджита нямат значение.</small>
          <input type="text" name="keywords" defaultValue={rule.keywords?.join(", ")} required />
        </label>
        <label>
          Съвпадение
          <select name="match_mode" defaultValue={rule.match_mode}>
            <option value="contains">коментарът съдържа думата</option>
            <option value="exact">коментарът е точно думата</option>
          </select>
        </label>
        <div>
          <b>Мрежи</b>
          <div className="checks">
            <label><input type="checkbox" name="p_instagram" defaultChecked={has("instagram")} /> Instagram</label>
            <label><input type="checkbox" name="p_facebook" defaultChecked={has("facebook")} /> Facebook</label>
            <label><input type="checkbox" name="p_tiktok" defaultChecked={has("tiktok")} /> TikTok (само публичен отговор)</label>
          </div>
        </div>
        <label>
          ID на пост <small>празно = всички постове. Правило за конкретен пост има предимство.</small>
          <input type="text" name="post_id" defaultValue={rule.post_id ?? ""} />
        </label>
        <label>
          Лично съобщение <small>{"{name}"} = името на човека, {"{link}"} = линкът към файла (ако го няма, линкът отива накрая)</small>
          <textarea name="dm_text" defaultValue={rule.dm_text ?? "Здравей, {name}! Ето файла, който поиска: {link}"} required />
        </label>
        <label>
          Файл <small>качи файл до 4 MB…</small>
          <input type="file" name="file" />
        </label>
        <label>
          …или линк към файла <small>за по-големи файлове (Google Drive, Dropbox, сайт)</small>
          <input type="url" name="file_url" defaultValue={rule.file_url ?? ""} />
        </label>
        <label>
          Публичен отговор на коментара <small>по желание, например „Пратих ти го на лично 📩“. За TikTok е задължителен.</small>
          <input type="text" name="public_reply" defaultValue={rule.public_reply ?? ""} />
        </label>
        <div className="checks">
          <label><input type="checkbox" name="active" defaultChecked={rule.active} /> Активно</label>
        </div>
        <div><button type="submit">Запази</button></div>
      </form>
    </>
  );
}
