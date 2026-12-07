// Web Crypto only, so it runs in middleware (edge) and in server actions.
export const SESSION_COOKIE = "cdm_session";

export async function sessionToken(): Promise<string> {
  const data = new TextEncoder().encode(`${process.env.ADMIN_PASSWORD}:${process.env.SESSION_SECRET}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isValidSession(value: string | undefined): Promise<boolean> {
  if (!value || !process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) return false;
  return value === (await sessionToken());
}
