(async () => {
  const { loadSettings, saveSettings } = globalThis.YTDM;
  const settings = await loadSettings();

  const format = {
    opacity: (v) => `${Math.round(v * 100)}%`,
    fontSize: (v) => `${v}px`,
    duration: (v) => `${v}秒`,
    area: (v) => `${v}%`,
    maxPages: (v) => `${v}`,
  };

  for (const input of document.querySelectorAll("input")) {
    const key = input.id;
    const out = document.querySelector(`output[data-for="${key}"]`);
    const show = () => {
      if (out) out.textContent = (format[key] || String)(Number(input.value));
      if (input.type === "range") {
        const min = Number(input.min);
        const max = Number(input.max);
        const pct = ((Number(input.value) - min) / (max - min)) * 100;
        input.style.setProperty("--pct", `${pct}%`);
      }
    };

    if (input.type === "checkbox") input.checked = settings[key];
    else input.value = settings[key];
    show();

    input.addEventListener("input", () => {
      show();
      const value = input.type === "checkbox" ? input.checked : Number(input.value);
      saveSettings({ [key]: value });
    });
  }
})();
