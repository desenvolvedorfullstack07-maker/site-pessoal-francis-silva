(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Texto digitando no hero (pausa automaticamente quando aba fica oculta ou hero sai da tela)
  const roles = [
    "Desenvolvedor Full Stack",
    "Hacker ético",
    "Cibersegurança",
    "Governança de dados",
    "Marketing com IA"
  ];
  const typedEl = document.getElementById("typed");
  const heroSection = document.querySelector(".hero");

  if (typedEl) {
    if (reduceMotion) {
      typedEl.textContent = roles.join(" · ");
    } else {
      let r = 0, c = 0, deleting = false;
      let timerId = null;
      let heroVisible = true;

      function schedule(delay) {
        clearTimeout(timerId);
        if (!document.hidden && heroVisible) {
          timerId = setTimeout(tick, delay);
        }
      }

      function tick() {
        const word = roles[r];
        typedEl.textContent = word.slice(0, c);
        let delay = deleting ? 40 : 85;
        if (!deleting && c === word.length) { deleting = true; delay = 1500; }
        else if (deleting && c === 0) { deleting = false; r = (r + 1) % roles.length; delay = 350; }
        c += deleting ? -1 : 1;
        schedule(delay);
      }

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) clearTimeout(timerId);
        else schedule(200);
      });

      if (heroSection && "IntersectionObserver" in window) {
        new IntersectionObserver((entries) => {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) schedule(85);
          else clearTimeout(timerId);
        }, { threshold: 0.05 }).observe(heroSection);
      } else {
        tick();
      }
    }
  }

  // Terminal do hero
  const termBody = document.getElementById("termBody");
  if (termBody) {
    const termLines = [
      ["c", "$ whoami"],
      ["", "francis_silva"],
      ["c", "$ skills --list"],
      ["", "full-stack · pentest · lgpd · ia"],
      ["c", "$ status"],
      ["a", "pronto para o próximo projeto"]
    ];
    function addLine(cls, text) {
      if (!termBody.isConnected) return;
      const span = document.createElement("span");
      if (cls) span.className = cls;
      span.textContent = text + "\n";
      termBody.appendChild(span);
    }
    if (reduceMotion) {
      termLines.forEach(([cls, text]) => addLine(cls, text));
    } else {
      termLines.forEach(([cls, text], i) => setTimeout(() => addLine(cls, text), 600 + i * 650));
    }
  }
})();
