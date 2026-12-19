import React from "react";

export default function PreviewsSection() {
  return (
    <section
      id="about"
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "1.5rem 1.5rem 3.5rem",
      }}
    >
      <div
        className="aurelia-glass-card"
        style={{
          padding: "2rem",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "2rem",
          alignItems: "center",
        }}
      >
        <div>
          <img
            src="/assets/images/director-portrait.jpg"
            alt="Clinical Director of Aurelia Civic Care"
            style={{
              width: "100%",
              maxHeight: "340px",
              objectFit: "cover",
              borderRadius: "14px",
              display: "block",
            }}
          />
        </div>

        <div>
          <span className="aurelia-sdg-pill" style={{ marginBottom: "0.75rem" }}>
            Civic Care Leadership
          </span>
          <h2
            style={{
              margin: "0.5rem 0 0.75rem",
              fontSize: "1.85rem",
              fontWeight: 800,
              color: "#2C4A5E",
            }}
          >
            Meet Our Care Governance Team
          </h2>
          <p style={{ color: "#52606D", fontSize: "1rem", lineHeight: 1.65 }}>
            Aurelia Civic Care brings together civic health coordinators,
            certified geriatric nurses, and community resilience advocates to
            ensure every senior resident receives compassionate, accountable
            support.
          </p>

          <div
            style={{
              display: "flex",
              gap: "2rem",
              flexWrap: "wrap",
              marginTop: "1.25rem",
              paddingTop: "1rem",
              borderTop: "1px solid rgba(44, 74, 94, 0.14)",
            }}
          >
            <div>
              <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#5E8C7B" }}>
                UN SDG 3 &amp; 10
              </div>
              <div style={{ fontSize: "0.85rem", color: "#52606D", fontWeight: 600 }}>
                Global Resilience Alignment
              </div>
            </div>
            <div>
              <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#4A7C9B" }}>
                Thursdays 10:00 AM
              </div>
              <div style={{ fontSize: "0.85rem", color: "#52606D", fontWeight: 600 }}>
                Family &amp; Resident Open Office
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
