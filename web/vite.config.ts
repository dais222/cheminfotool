import { defineConfig } from "vite";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import license from "rollup-plugin-license";
// @ts-expect-error -- 型定義のない共有 JS（license-policy.js）
import { isAllowed } from "./license-policy.js";

const root = fileURLToPath(new URL(".", import.meta.url));

const overrides: Record<string, { license: string }> = JSON.parse(
  readFileSync(resolve(root, "license-overrides.json"), "utf8"),
);

type Component = { name: string; via: string; license: string; file: string; source: string };

/**
 * npm のライセンス情報には出てこない、依存パッケージの中に入っているコンポーネント
 * （third-party/components.json）のライセンス全文を THIRD_PARTY_LICENSES.txt の末尾に足す。
 * rollup-plugin-license が書き出した後に動く。
 */
function bundledComponentLicenses() {
  return {
    name: "bundled-component-licenses",
    apply: "build" as const,
    closeBundle(error?: Error) {
      if (error) return;
      const dir = resolve(root, "third-party");
      const { components } = JSON.parse(readFileSync(resolve(dir, "components.json"), "utf8")) as {
        components: Component[];
      };
      const sep = "-".repeat(80);
      const body = components
        .map((c) =>
          [
            sep,
            `Name: ${c.name}`,
            `Included via: ${c.via}`,
            `License: ${c.license}`,
            `Source: ${c.source}`,
            "",
            readFileSync(resolve(dir, c.file), "utf8").trim(),
          ].join("\n"),
        )
        .join("\n\n");
      // 何度呼ばれても重複しないよう、前回追記した部分を切り落としてから書き直す
      const out = resolve(root, "dist", "THIRD_PARTY_LICENSES.txt");
      const marker = `${"=".repeat(80)}\nComponents bundled inside dependencies (not listed by npm)\n`;
      const head = existsSync(out) ? readFileSync(out, "utf8").split(marker)[0].trimEnd() : "";
      writeFileSync(out, `${head}\n\n${marker}${"=".repeat(80)}\n\n${body}\n`);
    },
  };
}

const base = process.env.BASE_PATH ?? "/cheminfotool/";

export default defineConfig({
  // GitHub Pages: https://<user>.github.io/cheminfotool/
  base,
  plugins: [bundledComponentLicenses()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      // ページごとに HTML を分ける（Pages は直リンクのリライトができないため）
      input: {
        home: resolve(root, "index.html"),
        draw: resolve(root, "draw/index.html"),
        generate: resolve(root, "generate/index.html"),
        compare: resolve(root, "compare/index.html"),
        convert: resolve(root, "convert/index.html"),
        descriptors: resolve(root, "descriptors/index.html"),
        viewer3d: resolve(root, "3d/index.html"),
        mass: resolve(root, "mass/index.html"),
        licenses: resolve(root, "licenses/index.html"),
      },
      plugins: [
        // バンドルに入った全依存のライセンスを検査し、本文を THIRD_PARTY_LICENSES.txt に出力する。
        // allowlist 外が混ざるとビルドを失敗させる。
        license({
          thirdParty: {
            includePrivate: false,
            allow: {
              test: (dep) =>
                isAllowed(overrides[`${dep.name}@${dep.version}`]?.license ?? dep.license),
              failOnUnlicensed: true,
              failOnViolation: true,
            },
            output: {
              file: resolve(root, "dist", "THIRD_PARTY_LICENSES.txt"),
            },
          },
        }),
      ],
    },
  },
});
