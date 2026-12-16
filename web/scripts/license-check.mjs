// 本番依存（配布物に入るもの）のライセンスを allowlist で検査する。
// 使い方: npm run license:check
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { ALLOWED, isAllowed } from "../license-policy.js";

const overrides = JSON.parse(readFileSync(new URL("../license-overrides.json", import.meta.url), "utf8"));

const json = execFileSync(
  "npx",
  ["license-checker-rseidelsohn", "--production", "--excludePrivatePackages", "--json"],
  { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
);
const deps = JSON.parse(json);

const bad = [];
let count = 0;
for (const [pkg, info] of Object.entries(deps)) {
  count++;
  const declared = Array.isArray(info.licenses) ? info.licenses.join(" OR ") : info.licenses;
  const license = overrides[pkg]?.license ?? declared;
  if (!isAllowed(license)) bad.push(`${pkg}: ${declared ?? "(なし)"}`);
}

if (bad.length) {
  console.error("allowlist 外、または表記が曖昧なライセンスの依存があります:\n");
  for (const b of bad) console.error("  - " + b);
  console.error(
    "\nLICENSE 本文を確認し、問題なければ license-overrides.json に追記してください。" +
      "\n許可しているライセンス: " + [...ALLOWED].join(", "),
  );
  process.exit(1);
}
// WASM の中身（third-party/components.json）は特定のバージョンで確認したもの。
// バージョンが変わったら WASM に入っているライブラリを確認し直す必要があるので止める。
const manifest = JSON.parse(readFileSync(new URL("../third-party/components.json", import.meta.url), "utf8"));
const stale = [];
for (const [name, version] of Object.entries(manifest.checked)) {
  if (name === "date") continue;
  const installed = JSON.parse(
    readFileSync(new URL(`../node_modules/${name}/package.json`, import.meta.url), "utf8"),
  ).version;
  if (installed !== version) stale.push(`${name}: 確認済み ${version} / インストール済み ${installed}`);
}
if (stale.length) {
  console.error("WASM の中身を確認したときとバージョンが違うパッケージがあります:\n");
  for (const s of stale) console.error("  - " + s);
  console.error(
    "\nWASM に入っているライブラリとそのライセンスを確認し直し（LICENSING.md の手順）、" +
      "third-party/components.json を更新してください。",
  );
  process.exit(1);
}

console.log(`OK: 本番依存 ${count} 件すべてが allowlist 内です。`);
