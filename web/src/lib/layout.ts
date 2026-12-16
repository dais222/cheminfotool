// 全ページ共通のヘッダーとフッター
import "./style.css";

const base = import.meta.env.BASE_URL;

export function mountLayout(): void {
  const header = document.createElement("header");
  header.className = "site";
  header.innerHTML = `
    <a class="brand" href="${base}">cheminfotool</a>
    <nav>
      <a href="${base}draw/">Draw</a>
      <a href="${base}generate/">Generate</a>
      <a href="${base}compare/">Compare</a>
    </nav>`;
  document.body.prepend(header);

  const footer = document.createElement("footer");
  footer.className = "site";
  footer.innerHTML = `
    表示される値は参考値です。医療・安全性の判断には使えません。 ·
    <a href="${base}licenses/">ライセンス</a> ·
    Powered by RDKit.js`;
  document.body.append(footer);
}
