import React from "react";
import PropTypes from "prop-types";

/**
 * Reusable full-bleed background shell for Aurelia Civic Care.
 * Renders a subtly blurred background photo paired with a high-contrast
 * translucent overlay (backdrop-filter: blur(12px)) to maintain WCAG AAA legibility.
 */
export default function BackdropShell({
  image = "/assets/images/bg-dashboard.jpg",
  overlay = "warm-neutral",
  className = "",
  children,
}) {
  const overlayVariant =
    overlay === "soft-blue"
      ? "aurelia-backdrop-overlay--soft-blue"
      : "aurelia-backdrop-overlay--warm-neutral";

  return (
    <div className={`aurelia-backdrop-shell ${className}`.trim()}>
      <div
        className="aurelia-backdrop-media"
        style={{ backgroundImage: `url("${image}")` }}
        aria-hidden="true"
      />
      <div
        className={`aurelia-backdrop-overlay ${overlayVariant}`}
        aria-hidden="true"
      />
      <div className="aurelia-backdrop-content">{children}</div>
    </div>
  );
}

BackdropShell.propTypes = {
  image: PropTypes.string,
  overlay: PropTypes.oneOf(["soft-blue", "warm-neutral"]),
  className: PropTypes.string,
  children: PropTypes.node.isRequired,
};
