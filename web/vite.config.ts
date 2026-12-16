import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import license from "rollup-plugin-license";
// @ts-expect-error -- 型定義のない共有 JS（license-policy.js）
import { isAllowed } from "./license-policy.js";

const root = fileURLToPath(new URL(".", import.meta.url));

const overrides: Record<string, { license: string }> = JSON.parse(
  readFileSync(resolve(root, "license-overrides.json"), "utf8"),
);

export default defineConfig({
  // GitHub Pages: https://<user>.github.io/cheminfotool/
  base: process.env.BASE_PATH ?? "/cheminfotool/",
  plugins: [react()],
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
