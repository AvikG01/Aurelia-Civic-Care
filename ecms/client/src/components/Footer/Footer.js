import React from "react";

function Footer() {
  return (
    <footer className="aurelia-footer">
      <div>
        <strong>Aurelia Civic Care</strong> — A UNESCO-Aligned Civic Senior Care
        &amp; Social Resilience Platform
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <span className="aurelia-sdg-pill">UN SDG 3 &amp; SDG 10</span>
        <span>&copy; {new Date().getFullYear()} Aurelia Civic Care</span>
      </div>
    </footer>
  );
}

export default Footer;
