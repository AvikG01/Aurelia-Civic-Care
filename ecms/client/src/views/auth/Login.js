import React, { useState } from "react";
import { Link, useHistory, useLocation } from "react-router-dom";
import { useAuth, getDashboardPathForRole } from "contexts/AuthContext";
import BackdropShell from "components/layout/BackdropShell";
import SeniorAccessibilityBar from "components/accessibility/SeniorAccessibilityBar";
import {
  MdLockOutline,
  MdMailOutline,
  MdVerifiedUser,
  MdVisibility,
  MdVisibilityOff,
  MdErrorOutline,
  MdShield,
  MdHealthAndSafety,
} from "react-icons/md";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const history = useHistory();
  const location = useLocation();
  const { login } = useAuth();

  function validateForm() {
    const errors = {};
    const normalized = email.toLowerCase().replace(/ /g, "");

    if (!normalized) {
      errors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(normalized)) {
      errors.email = "Please enter a valid email format (e.g. name@domain.com).";
    }

    if (!password) {
      errors.password = "Please enter your password.";
    } else if (password.length < 4) {
      errors.password = "Password must be at least 4 characters.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");

    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const normalizedEmail = email.toLowerCase().replace(/ /g, "");
      const user = await login(normalizedEmail, password);
      const roleDashboard = getDashboardPathForRole(user.role);

      // Honor deep-link return path only if it belongs to the authenticated user's role
      const requestedFrom = location.state?.from?.pathname;
      const targetPath =
        requestedFrom && requestedFrom.startsWith(`/${user.role}/`)
          ? requestedFrom
          : roleDashboard;

      history.replace(targetPath);
    } catch (err) {
      const apiMsg =
        err?.response?.data?.msg ||
        err?.message ||
        "Unable to sign in. Please verify your credentials.";
      setServerError(apiMsg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BackdropShell image="/assets/images/bg-login.jpg" overlay="soft-blue">
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <header
          style={{
            padding: "1rem 1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.75rem",
              textDecoration: "none",
              color: "#2C4A5E",
            }}
          >
            <div className="aurelia-brand-mark" aria-hidden="true">
              A
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: "1.1rem", lineHeight: 1.15 }}>
                Aurelia Civic Care
              </div>
              <div style={{ fontSize: "0.75rem", color: "#52606D", fontWeight: 600 }}>
                UN SDG 3 &amp; SDG 10 Resilience
              </div>
            </div>
          </Link>

          <SeniorAccessibilityBar />
        </header>

        <main
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.5rem",
          }}
        >
          <div className="aurelia-auth-split">
            {/* Left Split Panel — Ambient Soft-Blue Glassmorphic Showcase */}
            <section className="aurelia-auth-hero" aria-label="Platform Overview">
              <div>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.45rem",
                    padding: "0.35rem 0.85rem",
                    borderRadius: "9999px",
                    background: "rgba(237, 244, 241, 0.16)",
                    border: "1px solid rgba(237, 244, 241, 0.32)",
                    color: "#EDF4F1",
                    fontSize: "0.76rem",
                    fontWeight: 700,
                    marginBottom: "1.25rem",
                  }}
                >
                  <MdVerifiedUser size={15} aria-hidden="true" />
                  UNESCO-Aligned Civic Senior Care
                </span>

                <h1
                  style={{
                    margin: "0 0 0.85rem",
                    fontSize: "2rem",
                    lineHeight: 1.18,
                    fontWeight: 800,
                    color: "#FFFFFF",
                  }}
                >
                  Calm, Connected &amp; Accountable Senior Care.
                </h1>

                <p
                  style={{
                    margin: 0,
                    fontSize: "0.98rem",
                    lineHeight: 1.65,
                    color: "rgba(249, 247, 244, 0.9)",
                  }}
                >
                  Sign in once to enter your role-tailored workspace — whether
                  coordinating civic care operations, viewing weekly caregiver
                  shifts, or reviewing resident contracts and statements.
                </p>
              </div>

              <div style={{ display: "grid", gap: "0.85rem" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.75rem",
                    padding: "0.85rem 1rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.1)",
                    border: "1px solid rgba(255, 255, 255, 0.16)",
                  }}
                >
                  <MdShield size={20} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
                  <div style={{ fontSize: "0.86rem", lineHeight: 1.45 }}>
                    <strong>Role-Isolated Security</strong>
                    <div style={{ opacity: 0.88 }}>
                      Strict route separation for Admin, Caregiver, and Client portals.
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.75rem",
                    padding: "0.85rem 1rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.1)",
                    border: "1px solid rgba(255, 255, 255, 0.16)",
                  }}
                >
                  <MdHealthAndSafety size={20} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
                  <div style={{ fontSize: "0.86rem", lineHeight: 1.45 }}>
                    <strong>UN SDG 3 &amp; SDG 10 Alignment</strong>
                    <div style={{ opacity: 0.88 }}>
                      Accessible senior typography and verified care continuity.
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Right Split Panel — Sign-In Form */}
            <section className="aurelia-auth-form-panel" aria-label="Sign In Form">
              <div style={{ marginBottom: "1.5rem" }}>
                <h2
                  style={{
                    margin: "0 0 0.35rem",
                    fontSize: "1.65rem",
                    fontWeight: 800,
                    color: "#2C4A5E",
                  }}
                >
                  Portal Sign In
                </h2>
                <p style={{ margin: 0, color: "#52606D", fontSize: "0.94rem" }}>
                  Enter your credentials to access Aurelia Civic Care.
                </p>
              </div>

              {serverError ? (
                <div
                  role="alert"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    background: "#fbeeed",
                    color: "#C85A53",
                    border: "1px solid rgba(200, 90, 83, 0.45)",
                    borderRadius: "10px",
                    padding: "0.75rem 1rem",
                    marginBottom: "1.15rem",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                  }}
                >
                  <MdErrorOutline size={20} style={{ flexShrink: 0 }} aria-hidden="true" />
                  <span>{serverError}</span>
                </div>
              ) : null}

              <form onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                  <label htmlFor="login-email">Email Address</label>
                  <div style={{ position: "relative" }}>
                    <MdMailOutline
                      size={18}
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: "12px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#52606D",
                      }}
                    />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      className="form-control"
                      style={{
                        paddingLeft: "2.4rem",
                        borderColor: fieldErrors.email ? "#C85A53" : undefined,
                      }}
                      placeholder="you@aureliaciviccare.org"
                      value={email}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: "" }));
                        }
                      }}
                    />
                  </div>
                  {fieldErrors.email ? (
                    <div
                      id="login-email-error"
                      role="alert"
                      style={{
                        color: "#C85A53",
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        marginTop: "0.35rem",
                      }}
                    >
                      {fieldErrors.email}
                    </div>
                  ) : null}
                </div>

                <div className="form-group" style={{ marginBottom: "1.5rem" }}>
                  <label htmlFor="login-password">Password</label>
                  <div style={{ position: "relative" }}>
                    <MdLockOutline
                      size={18}
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: "12px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#52606D",
                      }}
                    />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      className="form-control"
                      style={{
                        paddingLeft: "2.4rem",
                        paddingRight: "2.75rem",
                        borderColor: fieldErrors.password ? "#C85A53" : undefined,
                      }}
                      placeholder="Enter your password"
                      value={password}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={
                        fieldErrors.password ? "login-password-error" : undefined
                      }
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: "" }));
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      style={{
                        position: "absolute",
                        right: "10px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        border: "none",
                        background: "transparent",
                        color: "#52606D",
                        cursor: "pointer",
                        padding: "4px",
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      {showPassword ? (
                        <MdVisibilityOff size={20} aria-hidden="true" />
                      ) : (
                        <MdVisibility size={20} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password ? (
                    <div
                      id="login-password-error"
                      role="alert"
                      style={{
                        color: "#C85A53",
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        marginTop: "0.35rem",
                      }}
                    >
                      {fieldErrors.password}
                    </div>
                  ) : null}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-round"
                  disabled={submitting}
                  style={{
                    width: "100%",
                    padding: "0.85rem 1.25rem",
                    fontSize: "1rem",
                  }}
                >
                  {submitting ? "Verifying & Signing In..." : "Sign In to Portal"}
                </button>
              </form>

              <div
                style={{
                  marginTop: "1.35rem",
                  textAlign: "center",
                  fontSize: "0.86rem",
                  color: "#52606D",
                }}
              >
                <Link to="/" style={{ color: "#4A7C9B", fontWeight: 600 }}>
                  &larr; Return to Aurelia Civic Care Home
                </Link>
              </div>
            </section>
          </div>
        </main>
      </div>
    </BackdropShell>
  );
}

export default Login;
