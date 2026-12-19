import React from "react";

export default function PageBanner({
  image,
  badge,
  title,
  subtitle,
  actions,
}) {
  return (
    <div
      className="aurelia-page-banner"
      style={{ backgroundImage: `url("${image}")` }}
    >
      <div className="aurelia-page-banner-scrim" aria-hidden="true" />
      <div className="aurelia-page-banner-inner">
        <div style={{ maxWidth: "660px" }}>
          {badge ? (
            <span
              className="aurelia-sdg-pill"
              style={{
                marginBottom: "0.55rem",
                background: "rgba(237, 244, 241, 0.94)",
              }}
            >
              {badge}
            </span>
          ) : null}
          <h2
            style={{
              margin: "0 0 0.25rem",
              fontSize: "1.65rem",
              fontWeight: 800,
              color: "#FFFFFF",
              textShadow: "0 2px 10px rgba(15, 41, 66, 0.35)",
            }}
          >
            {title}
          </h2>
          {subtitle ? (
            <p
              style={{
                margin: 0,
                fontSize: "0.94rem",
                color: "rgba(249, 247, 244, 0.94)",
              }}
            >
              {subtitle}
            </p>
          ) : null}
        </div>

        {actions ? <div>{actions}</div> : null}
      </div>
    </div>
  );
}
