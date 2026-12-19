import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "contexts/AuthContext";
import LightHeader from "components/headers/light";
import { MdVerifiedUser, MdArrowForward } from "react-icons/md";

export default function HeroSection() {
  const { loggedIn, userDetail } = useAuth();
  const ctaPath =
    loggedIn && userDetail?.role ? `/${userDetail.role}/dashboard` : "/login";

  return (
    <section id="home">
      <LightHeader />

      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "2.5rem 1.5rem 3.5rem",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "2.5rem",
          alignItems: "center",
        }}
      >
        <div
          className="aurelia-glass-card"
          style={{ padding: "2.25rem" }}
        >
          <span className="aurelia-sdg-pill" style={{ marginBottom: "1rem" }}>
            <MdVerifiedUser size={15} aria-hidden="true" />
            UN SDG 3 &amp; SDG 10 Civic Resilience Platform
          </span>

          <h1
            style={{
              margin: "0.5rem 0 1rem",
              fontSize: "2.4rem",
              lineHeight: 1.15,
              fontWeight: 800,
              color: "#2C4A5E",
            }}
          >
            Dignified Senior Care, Built for Civic Resilience.
          </h1>

          <p
            style={{
              margin: "0 0 1.75rem",
              fontSize: "1.05rem",
              color: "#52606D",
              lineHeight: 1.65,
            }}
          >
            <strong>Aurelia Civic Care</strong> is a UNESCO-aligned civic senior
            care and social resilience platform connecting elders, families, and
            certified caregivers through transparent care contracts, balanced
            weekly rosters, and accessible billing.
          </p>

          <div style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap" }}>
            <Link
              to={ctaPath}
              className="btn btn-primary btn-round"
              style={{ padding: "0.75rem 1.6rem", fontSize: "1rem" }}
            >
              <span>
                {loggedIn && userDetail?.role ? "Enter Your Portal" : "Get Started"}
              </span>
              <MdArrowForward size={18} aria-hidden="true" />
            </Link>
            <a
              href="#services"
              className="btn btn-secondary btn-round"
              style={{ padding: "0.75rem 1.5rem", fontSize: "1rem" }}
            >
              Explore Care Services
            </a>
          </div>
        </div>

        <div
          className="aurelia-glass-card"
          style={{ padding: "1rem", overflow: "hidden" }}
        >
          <img
            src="/assets/images/bg-checkup.jpg"
            alt="Clinician conducting a calm blood-pressure wellness check with a senior resident"
            style={{
              width: "100%",
              height: "360px",
              objectFit: "cover",
              borderRadius: "12px",
              display: "block",
            }}
          />
        </div>
      </div>
    </section>
  );
}
