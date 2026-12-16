import { mountLayout } from "./lib/layout";

mountLayout();

const el = document.getElementById("licenses")!;
fetch(`${import.meta.env.BASE_URL}THIRD_PARTY_LICENSES.txt`)
  .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
  .then((t) => (el.textContent = t))
  .catch(() => (el.textContent = "ライセンス一覧はビルド後に表示されます（開発サーバーでは生成されません）。"));
