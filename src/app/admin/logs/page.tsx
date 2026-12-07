import { db, type Delivery } from "@/lib/db";

export default async function LogsPage() {
  const rows = (await db()`select d.*, r.name as rule_name from deliveries d
    left join rules r on r.id = d.rule_id order by d.created_at desc limit 300`) as (Delivery & { rule_name: string | null })[];

  return (
    <>
      <h1>История</h1>
      <table>
        <thead>
          <tr><th>Кога</th><th>Мрежа</th><th>Човек</th><th>Коментар</th><th>Правило</th><th>Статус</th></tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={6} className="muted">Още няма записи.</td></tr>}
          {rows.map((d) => (
            <tr key={d.id}>
              <td className="muted">{new Date(d.created_at).toLocaleString("bg-BG")}</td>
              <td>{d.platform}</td>
              <td>{d.username ?? d.user_id ?? "—"}</td>
              <td>{d.comment_text}</td>
              <td>{d.rule_name ?? "—"}</td>
              <td className={`s-${d.status}`}>
                {d.status}
                {d.error && <div className="err" style={{ fontSize: 12 }}>{d.error}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
