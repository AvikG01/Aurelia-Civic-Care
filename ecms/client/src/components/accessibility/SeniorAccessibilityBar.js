import React from "react";
import { useAccessibility } from "contexts/AccessibilityContext";
import { MdContrast, MdTextFields } from "react-icons/md";

const FONT_OPTIONS = [
  { value: 100, label: "100%", title: "Standard text size (100%)" },
  { value: 115, label: "115%", title: "Large senior text size (115%)" },
  { value: 130, label: "130%", title: "Extra-large senior text size (130%)" },
];

export default function SeniorAccessibilityBar({ className = "" }) {
  const { fontScale, highContrast, setFontScale, toggleHighContrast } =
    useAccessibility();

  return (
    <div
      className={`aurelia-a11y-bar ${className}`.trim()}
      role="region"
      aria-label="Senior Accessibility Controls"
    >
      <span className="aurelia-a11y-label">
        <MdTextFields size={15} aria-hidden="true" /> Text
      </span>
      <div className="aurelia-a11y-group" role="group" aria-label="Font scale">
        {FONT_OPTIONS.map((opt) => {
          const active = fontScale === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFontScale(opt.value)}
              className={`aurelia-a11y-btn ${active ? "is-active" : ""}`}
              aria-pressed={active}
              title={opt.title}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={toggleHighContrast}
        className={`aurelia-a11y-btn ${highContrast ? "is-active" : ""}`}
        aria-pressed={highContrast}
        title="Toggle high-contrast mode for enhanced legibility"
      >
        <MdContrast size={15} aria-hidden="true" />
        <span>{highContrast ? "High Contrast: On" : "Contrast"}</span>
      </button>
    </div>
  );
}
