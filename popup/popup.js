(async () => {
  const { loadSettings, saveSettings } = globalThis.YTDM;
  const settings = await loadSettings();

  for (const input of document.querySelectorAll("input")) {
    const key = input.id;
    const out = document.querySelector(`output[data-for="${key}"]`);
    const show = () => {
      if (out) out.textContent = input.value;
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
