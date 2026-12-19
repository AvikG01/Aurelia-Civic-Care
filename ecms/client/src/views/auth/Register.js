import React, { useState } from "react";
import apiClient from "services/apiClient";
import { Link } from "react-router-dom";
import BackdropShell from "components/layout/BackdropShell";
import SeniorAccessibilityBar from "components/accessibility/SeniorAccessibilityBar";

function Register() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");

  async function registerFunc(e) {
    e.preventDefault();

    try {
      const nemail = email.trim().toLowerCase();
      const registerData = {
        first_name: firstName,
        last_name: lastName,
        email: nemail,
        dob,
        phone,
        address,
        password,
        role: "client",
      };
      const response = await apiClient.post("/api/user/add_user", registerData);
      setMessage(response.data.msg + ".");
      setTimeout(() => setMessage(""), 5000);
    } catch (err) {
      setMessage((err?.response?.data?.msg || "Registration failed") + "!");
      setTimeout(() => setMessage(""), 5000);
    }
  }

  return (
    <BackdropShell image="/assets/images/bg-telehealth.jpg" overlay="soft-blue">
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
            <span style={{ fontWeight: 800, fontSize: "1.1rem" }}>
              Aurelia Civic Care
            </span>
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
          <div
            className="aurelia-glass-card"
            style={{ width: "100%", maxWidth: "540px", padding: "2rem" }}
          >
            <h1 style={{ margin: "0 0 0.25rem", color: "#2C4A5E", fontSize: "1.5rem" }}>
              Create Resident Account
            </h1>
            <p style={{ margin: "0 0 1.25rem", color: "#52606D", fontSize: "0.9rem" }}>
              Already enrolled?{" "}
              <Link to="/login" style={{ color: "#4A7C9B", fontWeight: 600 }}>
                Sign in here
              </Link>
            </p>

            {message ? (
              <div
                role="status"
                style={{
                  background: "#E8F1F5",
                  color: "#2C4A5E",
                  padding: "0.75rem 1rem",
                  borderRadius: "10px",
                  marginBottom: "1rem",
                  fontWeight: 600,
                }}
              >
                {message}
              </div>
            ) : null}

            <form onSubmit={registerFunc}>
              <div className="row">
                <div className="col-md-6 form-group">
                  <label htmlFor="reg-first">First Name</label>
                  <input
                    id="reg-first"
                    type="text"
                    required
                    className="form-control"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div className="col-md-6 form-group">
                  <label htmlFor="reg-last">Last Name</label>
                  <input
                    id="reg-last"
                    type="text"
                    required
                    className="form-control"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
              <div className="row">
                <div className="col-md-6 form-group">
                  <label htmlFor="reg-email">Email</label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="col-md-6 form-group">
                  <label htmlFor="reg-dob">Date of Birth</label>
                  <input
                    id="reg-dob"
                    type="date"
                    required
                    className="form-control"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                  />
                </div>
              </div>
              <div className="row">
                <div className="col-md-6 form-group">
                  <label htmlFor="reg-phone">Phone</label>
                  <input
                    id="reg-phone"
                    type="text"
                    required
                    className="form-control"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="col-md-6 form-group">
                  <label htmlFor="reg-address">Address</label>
                  <input
                    id="reg-address"
                    type="text"
                    required
                    className="form-control"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="reg-password">Password</label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  className="form-control"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-round"
                style={{ width: "100%", marginTop: "0.5rem" }}
              >
                Register Account
              </button>
            </form>
          </div>
        </main>
      </div>
    </BackdropShell>
  );
}

export default Register;
