// Pure functions, no imports: also run by `npm test` via node --test.

export interface MatchableRule {
  id: number;
  platforms: string[];
  post_id: string | null;
  keywords: string[];
  match_mode: "contains" | "exact";
  active: boolean;
}

/** Lowercase, drop punctuation and emoji, squeeze spaces. Works for Cyrillic. */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function textMatches(rule: Pick<MatchableRule, "keywords" | "match_mode">, text: string): boolean {
  const t = normalize(text);
  if (!t) return false;
  return rule.keywords.some((k) => {
    const n = normalize(k);
    if (!n) return false;
    if (rule.match_mode === "exact") return t === n;
    return ` ${t} `.includes(` ${n} `); // whole words only
  });
}

/** Rules tied to the exact post win over "all posts" rules. */
export function pickRule<R extends MatchableRule>(
  rules: R[],
  platform: string,
  postId: string | undefined,
  text: string,
): R | undefined {
  const usable = rules.filter(
    (r) => r.active && r.platforms.includes(platform) && (!r.post_id || r.post_id === postId),
  );
  usable.sort((a, b) => Number(!!b.post_id) - Number(!!a.post_id) || a.id - b.id);
  return usable.find((r) => textMatches(r, text));
}

export function renderMessage(template: string, vars: { name?: string | null; link?: string | null }): string {
  let out = template.replaceAll("{name}", vars.name ?? "").replaceAll("{link}", vars.link ?? "");
  if (vars.link && !template.includes("{link}")) out = `${out.trim()}\n\n${vars.link}`;
  return out.trim();
}
