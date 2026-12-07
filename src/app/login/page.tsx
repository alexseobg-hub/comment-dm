import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionToken } from "@/lib/session";

async function login(formData: FormData) {
  "use server";
  const pw = String(formData.get("password") ?? "");
  if (!process.env.ADMIN_PASSWORD || pw !== process.env.ADMIN_PASSWORD) redirect("/login?e=1");
  (await cookies()).set(SESSION_COOKIE, await sessionToken(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <main style={{ maxWidth: 360, paddingTop: 80 }}>
      <h1>Вход</h1>
      <form action={login} className="stack card">
        <label>
          Парола
          <input type="password" name="password" required autoFocus />
        </label>
        {e && <p className="err">Грешна парола.</p>}
        <button type="submit">Влез</button>
      </form>
    </main>
  );
}
