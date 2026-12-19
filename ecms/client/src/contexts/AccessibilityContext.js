import React, { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "aurelia_accessibility_prefs";
const VALID_SCALES = [100, 115, 130];

const defaultPrefs = {
  fontScale: 100,
  highContrast: false,
};

const AccessibilityContext = createContext({
  ...defaultPrefs,
  setFontScale: () => {},
  toggleHighContrast: () => {},
});

export const useAccessibility = () => useContext(AccessibilityContext);

function loadStoredPrefs() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPrefs;
    const parsed = JSON.parse(raw);
    return {
      fontScale: VALID_SCALES.includes(Number(parsed.fontScale))
        ? Number(parsed.fontScale)
        : 100,
      highContrast: Boolean(parsed.highContrast),
    };
  } catch {
    return defaultPrefs;
  }
}

export function AccessibilityProvider({ children }) {
  const [prefs, setPrefs] = useState(loadStoredPrefs);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-font-scale", String(prefs.fontScale));
    root.setAttribute("data-high-contrast", String(prefs.highContrast));

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors in private browsing modes
    }
  }, [prefs]);

  const setFontScale = (scale) => {
    if (!VALID_SCALES.includes(scale)) return;
    setPrefs((prev) => ({ ...prev, fontScale: scale }));
  };

  const toggleHighContrast = () => {
    setPrefs((prev) => ({ ...prev, highContrast: !prev.highContrast }));
  };

  return (
    <AccessibilityContext.Provider
      value={{
        fontScale: prefs.fontScale,
        highContrast: prefs.highContrast,
        setFontScale,
        toggleHighContrast,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export default AccessibilityProvider;
