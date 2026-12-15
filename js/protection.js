(() => {
  // Bloqueia menu de contexto (botão direito) fora de campos de formulário e contatos
  document.addEventListener("contextmenu", (e) => {
    const el = e.target instanceof Element ? e.target : e.target?.parentElement;
    if (!el || !el.closest("input, textarea, select, .contacts")) {
      e.preventDefault();
    }
  });

  // Bloqueia atalhos comuns de código-fonte, DevTools e salvar página
  document.addEventListener("keydown", (e) => {
    const key = (e.key || "").toLowerCase();
    const ctrlOrCmd = e.ctrlKey || e.metaKey;

    const blocked =
      key === "f12" ||
      (ctrlOrCmd && key === "u") || // Ver código-fonte (Ctrl+U)
      (ctrlOrCmd && key === "s") || // Salvar página (Ctrl+S)
      (ctrlOrCmd && e.shiftKey && (key === "i" || key === "j" || key === "c")) || // DevTools
      (e.metaKey && e.altKey && (key === "i" || key === "j" || key === "u" || key === "c")); // Safari/macOS

    if (blocked) {
      e.preventDefault();
      e.stopPropagation();
    }
  });

  // Evita arrastar imagens, vídeos e links
  document.addEventListener("dragstart", (e) => {
    if (e.target instanceof Element && e.target.matches("img, video, a")) {
      e.preventDefault();
    }
  });
})();
