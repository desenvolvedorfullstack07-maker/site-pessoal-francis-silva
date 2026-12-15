(() => {
  const IS_HTTPS = window.location.protocol === "https:";
  const IS_FILE = window.location.protocol === "file:";
  // Prefixo __Host- em HTTPS garante Secure + Path=/ + sem Domain (proteção contra cookie tossing)
  const CONSENT_KEY = IS_HTTPS ? "__Host-fs_cookie_consent" : "fs_cookie_consent";
  const ALLOWED_CONSENT = new Set(["essential", "rejected"]);
  const MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 dias
  const MAX_VALUE_LENGTH = 128;

  // Utilitário seguro de cookies (encapsulado, sem expor no escopo global)
  const CookieSecurity = Object.freeze({
    isValidName(name) {
      return typeof name === "string" && /^(__Host-)?[A-Za-z0-9_-]{1,64}$/.test(name);
    },

    isValidPath(path) {
      return typeof path === "string" && /^\/[A-Za-z0-9/_-]*$/.test(path);
    },

    set(name, value, options = {}) {
      if (!this.isValidName(name)) return false;

      const strValue = String(value);
      if (strValue.length === 0 || strValue.length > MAX_VALUE_LENGTH) return false;

      const path = this.isValidPath(options.path) ? options.path : "/";
      if (name.startsWith("__Host-") && (!IS_HTTPS || path !== "/")) return false;

      const maxAge = Number.isFinite(options.maxAge)
        ? Math.min(Math.max(0, Math.floor(options.maxAge)), MAX_AGE_SECONDS)
        : MAX_AGE_SECONDS;
      const sameSite = options.sameSite === "Lax" ? "Lax" : "Strict";

      const parts = [
        `${name}=${encodeURIComponent(strValue)}`,
        `Max-Age=${maxAge}`,
        `Path=${path}`,
        `SameSite=${sameSite}`
      ];

      if (IS_HTTPS) parts.push("Secure");

      document.cookie = parts.join("; ");

      // Fallback apenas para abertura local via file:// (onde navegadores bloqueiam document.cookie)
      if (IS_FILE) {
        try {
          localStorage.setItem(name, strValue);
        } catch (_) {}
      }
      return true;
    },

    get(name) {
      if (!this.isValidName(name)) return null;
      const prefix = `${name}=`;
      const cookies = document.cookie ? document.cookie.split("; ") : [];
      for (const item of cookies) {
        if (item.startsWith(prefix)) {
          try {
            return decodeURIComponent(item.slice(prefix.length));
          } catch (_) {
            return null;
          }
        }
      }
      if (IS_FILE) {
        try {
          return localStorage.getItem(name);
        } catch (_) {}
      }
      return null;
    },

    remove(name, path = "/") {
      if (!this.isValidName(name)) return;
      const safePath = this.isValidPath(path) ? path : "/";
      const parts = [
        `${name}=`,
        "Max-Age=0",
        `Path=${safePath}`,
        "SameSite=Strict"
      ];
      if (IS_HTTPS) parts.push("Secure");
      document.cookie = parts.join("; ");

      if (IS_FILE) {
        try {
          localStorage.removeItem(name);
        } catch (_) {}
      }
    }
  });

  // Banner LGPD construído via DOM seguro (sem innerHTML)
  function createBanner() {
    if (document.getElementById("cookieBanner")) return;

    const banner = document.createElement("aside");
    banner.id = "cookieBanner";
    banner.className = "cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-modal", "false");
    banner.setAttribute("aria-live", "polite");
    banner.setAttribute("aria-label", "Preferências de cookies");

    const content = document.createElement("div");
    content.className = "cookie-banner__content";

    const title = document.createElement("p");
    title.className = "cookie-banner__title";
    title.textContent = "Privacidade & Cookies (LGPD)";

    const text = document.createElement("p");
    text.className = "cookie-banner__text";
    text.append(
      "Usamos apenas 1 cookie essencial (sem dados pessoais) protegido com ",
      Object.assign(document.createElement("code"), { textContent: "SameSite=Strict" }),
      " e ",
      Object.assign(document.createElement("code"), { textContent: "Secure" }),
      " para lembrar sua preferência. Nenhum dado é compartilhado com terceiros."
    );

    content.append(title, text);

    const actions = document.createElement("div");
    actions.className = "cookie-banner__actions";

    const btnAccept = document.createElement("button");
    btnAccept.type = "button";
    btnAccept.className = "btn btn--sm";
    btnAccept.dataset.consent = "essential";
    btnAccept.textContent = "Aceitar essenciais";

    const btnReject = document.createElement("button");
    btnReject.type = "button";
    btnReject.className = "btn btn--sm btn--ghost";
    btnReject.dataset.consent = "rejected";
    btnReject.textContent = "Recusar opcionais";

    actions.append(btnAccept, btnReject);
    banner.append(content, actions);

    banner.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-consent]");
      if (!btn) return;
      const choice = btn.dataset.consent;
      if (!ALLOWED_CONSENT.has(choice)) return;
      CookieSecurity.set(CONSENT_KEY, choice, { maxAge: MAX_AGE_SECONDS, sameSite: "Strict" });
      banner.remove();
    });

    document.body.appendChild(banner);
  }

  // Só aceita valores válidos na allowlist; se adulterado, remove e pede novamente
  const saved = CookieSecurity.get(CONSENT_KEY);
  if (!ALLOWED_CONSENT.has(saved)) {
    if (saved !== null) CookieSecurity.remove(CONSENT_KEY);
    createBanner();
  }

  // Botão no rodapé para revisar/alterar preferências de cookies
  const prefsBtn = document.getElementById("cookiePrefsBtn");
  if (prefsBtn) {
    prefsBtn.addEventListener("click", () => {
      CookieSecurity.remove(CONSENT_KEY);
      createBanner();
    });
  }
})();
