import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "./actions";

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <nav>
        <b>Comment → DM</b>
        <Link href="/admin">Правила</Link>
        <Link href="/admin/logs">История</Link>
        <span className="spacer" />
        <form action={logout}>
          <button className="ghost" type="submit">Изход</button>
        </form>
      </nav>
      <main>{children}</main>
    </>
  );
}
