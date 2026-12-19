import React, { useEffect } from "react";
import { MdClose } from "react-icons/md";

export default function SlideOverDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="aurelia-drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="aurelia-drawer-panel">
        <div className="aurelia-drawer-header">
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: "1.2rem",
                fontWeight: 800,
                color: "#2C4A5E",
              }}
            >
              {title}
            </h2>
            {subtitle ? (
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.85rem", color: "#52606D" }}>
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="btn btn-secondary"
            style={{ padding: "0.45rem", borderRadius: "10px" }}
          >
            <MdClose size={20} />
          </button>
        </div>

        <div className="aurelia-drawer-body">{children}</div>
      </div>
    </div>
  );
}
