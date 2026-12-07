import Link from "next/link";
import { db, type Rule } from "@/lib/db";
import { deleteRule, setupDatabase, toggleRule } from "./actions";

const LABELS: Record<string, string> = {
  sent: "Изпратени",
  error: "Грешки",
  already_received: "Вече получили",
  pending: "Чакащи",
};

export default async function AdminHome() {
  let rules: Rule[] = [];
  let stats: { status: string; n: number }[] = [];
  try {
    const sql = db();
    rules = (await sql`select * from rules order by created_at desc`) as Rule[];
    stats = (await sql`select status, count(*)::int as n from deliveries
      where created_at > now() - interval '30 days' group by status`) as { status: string; n: number }[];
  } catch {
    return (
      <div className="card">
        <h1>Първа стъпка</h1>
        <p>Базата още няма таблици (или DATABASE_URL липсва). Натисни бутона, за да ги създадеш.</p>
        <form action={setupDatabase}>
          <button type="submit">Създай таблиците</button>
        </form>
      </div>
    );
  }

  return (
    <>
      <h2 style={{ marginTop: 0 }}>Последните 30 дни</h2>
      <div className="stats">
        {Object.entries(LABELS).map(([k, label]) => (
          <div className="card stat" key={k}>
            <b>{stats.find((s) => s.status === k)?.n ?? 0}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="row" style={{ justifyContent: "space-between", marginTop: 28 }}>
        <h1 style={{ margin: 0 }}>Правила</h1>
        <Link className="btn" href="/admin/rules/new">+ Ново правило</Link>
      </div>

      <table style={{ marginTop: 12 }}>
        <thead>
          <tr><th>Име</th><th>Ключови думи</th><th>Мрежи</th><th>Пост</th><th>Статус</th><th /></tr>
        </thead>
        <tbody>
          {rules.length === 0 && (
            <tr><td colSpan={6} className="muted">Още няма правила.</td></tr>
          )}
          {rules.map((r) => (
            <tr key={r.id}>
              <td><Link href={`/admin/rules/${r.id}`}>{r.name}</Link></td>
              <td>{r.keywords.map((k) => <span className="tag" key={k} style={{ marginRight: 4 }}>{k}</span>)}</td>
              <td>{r.platforms.join(", ")}</td>
              <td className="muted">{r.post_id ?? "всички"}</td>
              <td>{r.active ? <span className="s-sent">активно</span> : <span className="muted">спряно</span>}</td>
              <td>
                <div className="row">
                  <form action={toggleRule}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="ghost" type="submit">{r.active ? "Спри" : "Пусни"}</button>
                  </form>
                  <form action={deleteRule}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="danger" type="submit">Изтрий</button>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
