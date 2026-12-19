import React from "react";
import { MdHealthAndSafety, MdVerified, MdEventAvailable, MdSupportAgent } from "react-icons/md";

const CARE_PILLARS = [
  {
    icon: <MdHealthAndSafety size={28} />,
    title: "Holistic Clinical & Wellness Care",
    description:
      "Continuity of medical profiles, allergies, and daily well-being checks aligned with UN SDG 3.",
  },
  {
    icon: <MdVerified size={28} />,
    title: "Certified Civic Caregivers",
    description:
      "Vetted permanent, contract, and volunteer caregivers supported by fair 7-day shift rotations.",
  },
  {
    icon: <MdEventAvailable size={28} />,
    title: "Transparent Care Contracts",
    description:
      "Clear residency agreements, start/end milestones, and accessible billing records for families.",
  },
  {
    icon: <MdSupportAgent size={28} />,
    title: "Inclusive Senior Accessibility",
    description:
      "High-contrast typography, scalable text controls, and emergency contact readiness aligned with UN SDG 10.",
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="services"
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "2rem 1.5rem 3.5rem",
      }}
    >
      <div style={{ textAlign: "center", marginBottom: "2.25rem" }}>
        <span className="aurelia-sdg-pill">Civic Care Standards</span>
        <h2
          style={{
            margin: "0.75rem 0 0.5rem",
            fontSize: "2rem",
            fontWeight: 800,
            color: "#2C4A5E",
          }}
        >
          Care Pillars Designed Around{" "}
          <span style={{ color: "#5E8C7B" }}>Trust &amp; Vitality</span>
        </h2>
        <p style={{ margin: 0, color: "#52606D", maxWidth: "660px", marginInline: "auto" }}>
          Every workflow in Aurelia Civic Care prioritizes clinical calm, human
          dignity, and equitable access for older adults and their care teams.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1.25rem",
        }}
      >
        {CARE_PILLARS.map((item, idx) => (
          <div
            key={idx}
            className="aurelia-glass-card"
            style={{ padding: "1.75rem", marginBottom: 0 }}
          >
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background: "#E8F1F5",
                color: "#4A7C9B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "1rem",
              }}
              aria-hidden="true"
            >
              {item.icon}
            </div>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1.1rem",
                fontWeight: 700,
                color: "#2C4A5E",
              }}
            >
              {item.title}
            </h3>
            <p style={{ margin: 0, color: "#52606D", fontSize: "0.92rem", lineHeight: 1.6 }}>
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
