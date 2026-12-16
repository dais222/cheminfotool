import { defineConfig } from "vite";
import { appendFileSync, readFileSync } from "node:fs";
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
 * WASM の中に入っていて npm のライセンス情報には出てこないコンポーネント（third-party/components.json）の
 * ライセンス全文を THIRD_PARTY_LICENSES.txt の末尾に足す。rollup-plugin-license が書き出した後に動く。
 */
function bundledComponentLicenses() {
  return {
    name: "bundled-component-licenses",
    apply: "build" as const,
    closeBundle() {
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
      appendFileSync(
        resolve(root, "dist", "THIRD_PARTY_LICENSES.txt"),
        `\n\n${"=".repeat(80)}\nComponents compiled into bundled WebAssembly binaries\n${"=".repeat(80)}\n\n${body}\n`,
      );
    },
  };
}

export default defineConfig({
  // GitHub Pages: https://<user>.github.io/cheminfotool/
  base: process.env.BASE_PATH ?? "/cheminfotool/",
  plugins: [bundledComponentLicenses()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      // ページごとに HTML を分ける（Pages は直リンクのリライトができないため）
      input: {
        home: resolve(root, "index.html"),
        draw: resolve(root, "draw/index.html"),
        map: resolve(root, "map/index.html"),
        puzzle: resolve(root, "puzzle/index.html"),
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
