(() => {
  document.documentElement.classList.add("js");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SAFE_CONFIG = typeof CONFIG === "object" && CONFIG !== null ? CONFIG : {};

  // Ano no rodapé
  const anoEl = document.getElementById("ano");
  if (anoEl) anoEl.textContent = new Date().getFullYear();

  // Menu mobile
  const toggle = document.getElementById("navToggle");
  const menu = document.getElementById("menu");
  if (toggle && menu) {
    function setMenu(open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      menu.classList.toggle("is-open", open);
    }
    toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
    menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

    // Link ativo conforme a seção visível
    if ("IntersectionObserver" in window) {
      const links = [...menu.querySelectorAll('a[href^="#"]:not(.btn)')];
      const byId = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
      let activeLink = null;

      const sectionObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const next = byId.get(entry.target.id);
            if (next && next !== activeLink) {
              if (activeLink) activeLink.classList.remove("is-active");
              next.classList.add("is-active");
              activeLink = next;
            }
          }
        }
      }, { rootMargin: "-45% 0px -50% 0px" });
      document.querySelectorAll("main section[id]").forEach(s => sectionObserver.observe(s));
    }
  }

  // Aparecer ao rolar (desconecta o observer quando todos os itens já apareceram)
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion && revealItems.length) {
    let remaining = revealItems.length;
    const io = new IntersectionObserver((entries, obs) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          obs.unobserve(e.target);
          remaining--;
          if (remaining <= 0) obs.disconnect();
        }
      }
    }, { threshold: 0.15 });
    revealItems.forEach((el, i) => {
      el.style.transitionDelay = (i % 4) * 80 + "ms";
      io.observe(el);
    });
  } else {
    revealItems.forEach(el => el.classList.add("is-visible"));
  }

  // Contato
  const waDigits = String(SAFE_CONFIG.whatsapp || "").replace(/\D/g, "");
  const contactEmail = String(SAFE_CONFIG.email || "").trim();

  if (waDigits) {
    const whatsEl = document.getElementById("ctWhats");
    if (whatsEl) {
      const formatted = waDigits.replace(/^55(\d{2})(\d{5})(\d{4})$/, "+55 ($1) $2-$3");
      const a = document.createElement("a");
      a.href = "https://wa.me/" + waDigits;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = formatted === waDigits ? "+" + waDigits : formatted;
      whatsEl.textContent = "";
      whatsEl.appendChild(a);
    }
  }

  const form = document.getElementById("form");
  const statusEl = document.getElementById("status");
  const sendEmailBtn = document.getElementById("sendEmailBtn");
  let lastSubmit = 0;

  function setStatus(message, isSuccess = false) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.classList.toggle("is-success", isSuccess);
  }

  function showThankYou(nome) {
    const saudacao = nome ? `, ${nome}` : "";
    setStatus(`Muito obrigado pelo contato${saudacao}! Aguarde nosso retorno, em breve vamos responder.`, true);
  }

  if (contactEmail) {
    const b = document.getElementById("ctMail");
    if (b) {
      const a = document.createElement("a");
      a.href = "mailto:" + contactEmail;
      a.textContent = contactEmail;
      a.addEventListener("click", () => showThankYou(""));
      b.textContent = "";
      b.appendChild(a);
    }
  }

  const cleanSingleLine = (str, max) =>
    String(str || "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);

  const cleanMultiLine = (str, max) =>
    String(str || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);

  const EMAIL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

  function validateForm() {
    const now = Date.now();
    if (now - lastSubmit < 3000) {
      setStatus("Aguarde alguns segundos antes de enviar novamente.", false);
      return null;
    }

    const nome = cleanSingleLine(form.nome.value, 100);
    const email = cleanSingleLine(form.email.value, 150);
    const msg = cleanMultiLine(form.msg.value, 1000);
    const allowedInteresses = new Set([...form.interesse.options].map(o => o.value));
    const rawInteresse = cleanSingleLine(form.interesse.value, 120);
    const interesse = allowedInteresses.has(rawInteresse)
      ? rawInteresse
      : (form.interesse.options[0]?.value || "Contato");

    if (!nome || !email || !msg) {
      setStatus("Preencha nome, e-mail e mensagem.", false);
      return null;
    }
    if (!EMAIL_REGEX.test(email)) {
      setStatus("Informe um e-mail válido.", false);
      return null;
    }
    return { nome, email, interesse, msg };
  }

  if (form && statusEl) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const data = validateForm();
      if (!data) return;

      if (!waDigits) {
        setStatus("Defina seu número em CONFIG.whatsapp no arquivo js/config.js.", false);
        return;
      }
      const text = `Olá, Francis! Me chamo ${data.nome}.\nE-mail: ${data.email}\nInteresse: ${data.interesse}\n\n${data.msg}`;
      const opened = window.open(
        "https://wa.me/" + waDigits + "?text=" + encodeURIComponent(text),
        "_blank",
        "noopener,noreferrer"
      );
      if (!opened) {
        setStatus("Seu navegador bloqueou o pop-up. Clique diretamente no link do WhatsApp ao lado.", false);
        return;
      }
      lastSubmit = Date.now();
      form.reset();
      showThankYou(data.nome);
    });

    if (sendEmailBtn) {
      sendEmailBtn.addEventListener("click", () => {
        const data = validateForm();
        if (!data) return;

        if (!contactEmail) {
          setStatus("Defina seu e-mail em CONFIG.email no arquivo js/config.js.", false);
          return;
        }
        const subject = encodeURIComponent(`Contato pelo site — ${data.interesse}`);
        const body = encodeURIComponent(`Olá, Francis!\n\nNome: ${data.nome}\nE-mail: ${data.email}\nInteresse: ${data.interesse}\n\nMensagem:\n${data.msg}`);
        lastSubmit = Date.now();
        window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
        form.reset();
        showThankYou(data.nome);
      });
    }
  }
})();
