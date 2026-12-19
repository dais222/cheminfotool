// ライセンス allowlist（LICENSING.md と同じ内容）。ビルド時と CI のチェックで共有する。
export const ALLOWED = new Set([
  "MIT",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "ISC",
  "0BSD",
  "CC0-1.0",
  "Unlicense",
  "Python-2.0",
  "BlueOak-1.0.0",
  "Zlib",
]);

/** "(MIT OR Apache-2.0)" のような SPDX 式を判定する。OR はどれか 1 つ、AND はすべてが allowlist 内なら OK。 */
export function isAllowed(expr) {
  if (!expr) return false;
  const e = String(expr).replace(/[()]/g, "").trim();
  if (e.includes(" OR ")) return e.split(" OR ").some((p) => isAllowed(p));
  if (e.includes(" AND ")) return e.split(" AND ").every((p) => isAllowed(p));
  return ALLOWED.has(e);
}
