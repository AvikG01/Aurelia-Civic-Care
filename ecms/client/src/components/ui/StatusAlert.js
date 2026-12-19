import React from "react";
import {
  MdCheckCircle,
  MdErrorOutline,
  MdInfoOutline,
  MdWarningAmber,
  MdClose,
} from "react-icons/md";

const ICON_MAP = {
  success: <MdCheckCircle size={20} />,
  error: <MdErrorOutline size={20} />,
  warning: <MdWarningAmber size={20} />,
  info: <MdInfoOutline size={20} />,
};

export default function StatusAlert({
  type = "info",
  message,
  onDismiss,
  action,
}) {
  if (!message) return null;

  const variant = ["success", "warning", "error", "info"].includes(type)
    ? type
    : "info";

  return (
    <div
      className={`aurelia-alert aurelia-alert--${variant}`}
      role={variant === "error" || variant === "warning" ? "alert" : "status"}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
        <span aria-hidden="true" style={{ flexShrink: 0 }}>
          {ICON_MAP[variant]}
        </span>
        <span>{message}</span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        {action}
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            style={{
              border: "none",
              background: "transparent",
              color: "inherit",
              cursor: "pointer",
              padding: "2px",
              display: "flex",
            }}
          >
            <MdClose size={18} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
