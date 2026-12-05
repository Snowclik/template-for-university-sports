interface A11yState {
  theme: "light" | "dark" | "system";
  hue: number | null;
  scale: string;
  rond: number;
  spacing: "normal" | "comfy" | "wide";
  contrast: "standard" | "astigmatism" | "high";
  cvd: "none" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";
  motion: boolean;
  weight: boolean;
  links: boolean;
  focus: boolean;
}

const STORAGE_KEY = "ligacrv-a11y";
const DEFAULT_HUE = 238;
const DEFAULT_HUE_LABEL = "Snowclik";

const DEFAULT_A11Y: A11yState = {
  theme: "system",
  hue: null,
  scale: "1",
  rond: 20,
  spacing: "normal",
  contrast: "standard",
  cvd: "none",
  motion: false,
  weight: false,
  links: false,
  focus: false,
};

function loadA11yState(): A11yState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_A11Y };
    return { ...DEFAULT_A11Y, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_A11Y };
  }
}

function saveA11yState(state: A11yState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resolveEffectiveTheme(theme: A11yState["theme"]): "light" | "dark" {
  if (theme === "dark" || theme === "light") return theme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyA11yState(state: A11yState) {
  const root = document.documentElement;
  const effectiveTheme = resolveEffectiveTheme(state.theme);

  if (effectiveTheme === "dark") {
    root.dataset.a11yTheme = "dark";
  } else {
    delete root.dataset.a11yTheme;
  }

  if (state.hue !== null) {
    root.dataset.a11yCustomHue = "true";
    root.style.setProperty("--a11y-hue", String(state.hue));
  } else {
    delete root.dataset.a11yCustomHue;
    root.style.setProperty("--a11y-hue", String(DEFAULT_HUE));
  }

  root.style.setProperty("--a11y-font-scale", state.scale);
  root.style.setProperty("--a11y-rond", String(state.rond));

  if (state.spacing === "comfy") {
    root.style.setProperty("--a11y-letter-spacing", "0.02em");
    root.style.setProperty("--a11y-word-spacing", "0.06em");
    root.style.setProperty("--a11y-line-height", "1.7");
  } else if (state.spacing === "wide") {
    root.style.setProperty("--a11y-letter-spacing", "0.045em");
    root.style.setProperty("--a11y-word-spacing", "0.14em");
    root.style.setProperty("--a11y-line-height", "1.85");
  } else {
    root.style.setProperty("--a11y-letter-spacing", "0em");
    root.style.setProperty("--a11y-word-spacing", "0em");
    root.style.setProperty("--a11y-line-height", "1.5");
  }

  if (state.contrast === "standard") delete root.dataset.a11yContrast;
  else root.dataset.a11yContrast = state.contrast;

  if (state.cvd === "none") delete root.dataset.a11yCvd;
  else root.dataset.a11yCvd = state.cvd;

  if (state.motion) root.dataset.a11yMotion = "reduce";
  else delete root.dataset.a11yMotion;

  if (state.weight) root.dataset.a11yWeight = "bold";
  else delete root.dataset.a11yWeight;

  if (state.links) root.dataset.a11yLinks = "underline";
  else delete root.dataset.a11yLinks;

  if (state.focus) root.dataset.a11yFocus = "strong";
  else delete root.dataset.a11yFocus;
}

function setSegmentedActive(btn: HTMLButtonElement, active: boolean) {
  btn.classList.toggle("bg-primary-500", active);
  btn.classList.toggle("text-white", active);
  btn.classList.toggle("border-primary-500", active);
  btn.classList.toggle("border-neutral-200", !active);
}

function syncA11yUI(state: A11yState) {
  document.querySelectorAll<HTMLButtonElement>("[data-a11y-theme-btn]").forEach((btn) => {
    setSegmentedActive(btn, btn.dataset.a11yThemeBtn === state.theme);
  });

  const hueSlider = document.getElementById("a11y-hue-slider") as HTMLInputElement | null;
  const hueValue = document.getElementById("a11y-hue-value");
  if (hueSlider) hueSlider.value = String(state.hue ?? DEFAULT_HUE);
  if (hueValue) hueValue.textContent = state.hue === null ? DEFAULT_HUE_LABEL : `${state.hue}°`;

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-scale]").forEach((btn) => {
    setSegmentedActive(btn, btn.dataset.a11yScale === state.scale);
  });

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-spacing]").forEach((btn) => {
    setSegmentedActive(btn, btn.dataset.a11ySpacing === state.spacing);
  });

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-contrast-btn]").forEach((btn) => {
    setSegmentedActive(btn, btn.dataset.a11yContrastBtn === state.contrast);
  });

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-cvd-btn]").forEach((btn) => {
    setSegmentedActive(btn, btn.dataset.a11yCvdBtn === state.cvd);
  });

  const rondSlider = document.getElementById("a11y-rond-slider") as HTMLInputElement | null;
  const rondValue = document.getElementById("a11y-rond-value");
  if (rondSlider) rondSlider.value = String(state.rond);
  if (rondValue) rondValue.textContent = String(state.rond);

  (["motion", "weight", "links", "focus"] as const).forEach((key) => {
    const btn = document.querySelector<HTMLButtonElement>(`[data-a11y-toggle="${key}"]`);
    if (!btn) return;
    const active = state[key];
    btn.setAttribute("aria-pressed", String(active));
    btn.classList.toggle("border-primary-500", active);
    btn.classList.toggle("bg-primary-50", active);
    const pill = btn.querySelector<HTMLElement>("[data-toggle-pill]");
    if (pill) {
      pill.textContent = active ? "ON" : "OFF";
      pill.classList.toggle("bg-primary-500", active);
      pill.classList.toggle("text-white", active);
      pill.classList.toggle("bg-neutral-100", !active);
      pill.classList.toggle("text-neutral-600", !active);
    }
  });
}

export function initAccessibilityPanel() {
  let state = loadA11yState();
  applyA11yState(state);

  const panel = document.getElementById("a11y-panel");
  if (!panel) return;

  syncA11yUI(state);

  function setPanelOpen(open: boolean) {
    if (!panel) return;
    panel.dataset.open = String(open);
    document
      .querySelectorAll<HTMLButtonElement>("[data-a11y-toggle-panel]")
      .forEach((btn) => btn.setAttribute("aria-expanded", String(open)));
  }

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-toggle-panel]").forEach((btn) => {
    btn.onclick = () => {
      const next = panel.dataset.open !== "true";
      syncA11yUI(state);
      setPanelOpen(next);
    };
  });

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-close]").forEach((btn) => {
    btn.onclick = () => setPanelOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.dataset.open === "true") {
      setPanelOpen(false);
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-theme-btn]").forEach((btn) => {
    btn.onclick = () => {
      state = { ...state, theme: (btn.dataset.a11yThemeBtn as A11yState["theme"]) || "system" };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  });

  window.matchMedia("(prefers-color-scheme: dark)").onchange = () => {
    if (state.theme === "system") applyA11yState(state);
  };

  const hueSlider = document.getElementById("a11y-hue-slider") as HTMLInputElement | null;
  if (hueSlider) {
    hueSlider.oninput = () => {
      state = { ...state, hue: Number(hueSlider.value) };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  }

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-scale]").forEach((btn) => {
    btn.onclick = () => {
      state = { ...state, scale: btn.dataset.a11yScale || "1" };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  });

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-spacing]").forEach((btn) => {
    btn.onclick = () => {
      state = { ...state, spacing: (btn.dataset.a11ySpacing as A11yState["spacing"]) || "normal" };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  });

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-contrast-btn]").forEach((btn) => {
    btn.onclick = () => {
      state = { ...state, contrast: (btn.dataset.a11yContrastBtn as A11yState["contrast"]) || "standard" };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  });

  document.querySelectorAll<HTMLButtonElement>("[data-a11y-cvd-btn]").forEach((btn) => {
    btn.onclick = () => {
      state = { ...state, cvd: (btn.dataset.a11yCvdBtn as A11yState["cvd"]) || "none" };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  });

  const rondSlider = document.getElementById("a11y-rond-slider") as HTMLInputElement | null;
  if (rondSlider) {
    rondSlider.oninput = () => {
      state = { ...state, rond: Number(rondSlider.value) };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  }

  (["motion", "weight", "links", "focus"] as const).forEach((key) => {
    const btn = document.querySelector<HTMLButtonElement>(`[data-a11y-toggle="${key}"]`);
    if (!btn) return;
    btn.onclick = () => {
      state = { ...state, [key]: !state[key] };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  });

  const resetBtn = document.querySelector<HTMLButtonElement>("[data-a11y-reset]");
  if (resetBtn) {
    resetBtn.onclick = () => {
      state = { ...DEFAULT_A11Y };
      saveA11yState(state);
      applyA11yState(state);
      syncA11yUI(state);
    };
  }
}

document.addEventListener("astro:page-load", initAccessibilityPanel);
initAccessibilityPanel();
