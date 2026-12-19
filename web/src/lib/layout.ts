import "./style.css";
import { locale, setLocale, applyI18n, onLocaleChange, t } from "./i18n";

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
      <a href="${base}convert/">Convert</a>
      <a href="${base}descriptors/">Descriptors</a>
      <a href="${base}3d/">3D</a>
      <a href="${base}mass/">Mass</a>
    </nav>
    <button class="lang-toggle" id="lang-toggle">${locale() === "ja" ? "EN" : "日本語"}</button>`;
  document.body.prepend(header);

  const footer = document.createElement("footer");
  footer.className = "site";
  document.body.append(footer);

  function renderFooter() {
    footer.innerHTML =
      `${t("footer.disclaimer")} · <a href="${base}licenses/">${t("nav.licenses")}</a> · Powered by RDKit.js`;
  }
  renderFooter();

  applyI18n();

  const langBtn = document.getElementById("lang-toggle") as HTMLButtonElement;
  langBtn.addEventListener("click", () => {
    const next = locale() === "ja" ? "en" : "ja";
    setLocale(next);
    langBtn.textContent = next === "ja" ? "EN" : "日本語";
  });

  onLocaleChange(() => {
    langBtn.textContent = locale() === "ja" ? "EN" : "日本語";
    renderFooter();
  });
}
