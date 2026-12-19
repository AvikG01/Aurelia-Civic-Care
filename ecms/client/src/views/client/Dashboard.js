import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import apiClient from "services/apiClient";
import { useAuth } from "contexts/AuthContext";
import StatusAlert from "components/ui/StatusAlert";
import {
  formatDateShort,
  getStatusBadgeVariant,
  isContractValid,
} from "utils/ecmsHelpers";
import {
  MdArrowForward,
  MdDescription,
  MdMedicalServices,
  MdReceiptLong,
  MdVerifiedUser,
} from "react-icons/md";

function ClientDashboard() {
  const { userDetail } = useAuth();
  const [invoiceCount, setInvoiceCount] = useState(0);
  const [clientRecord, setClientRecord] = useState(userDetail || {});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadClientSummary() {
      if (!userDetail?.email) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [countsRes, userRes] = await Promise.all([
          apiClient.get(
            `/api/user/get_counts/${encodeURIComponent(userDetail.email)}`,
          ),
          apiClient.get(
            `/api/user/show_user_by_email/${encodeURIComponent(userDetail.email)}`,
          ),
        ]);
        if (!mounted) return;
        if (countsRes.data?.status) {
          setInvoiceCount(countsRes.data.data?.invoices ?? 0);
        }
        if (userRes.data?.status && userRes.data.data) {
          setClientRecord(userRes.data.data);
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(
            err?.response?.data?.msg || "Error loading your summary.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadClientSummary();
    return () => {
      mounted = false;
    };
  }, [userDetail?.email]);

  const contracts = clientRecord?.Contracts || [];
  const activeContracts = contracts.filter((c) =>
    isContractValid(c.start_date, c.end_date),
  );
  const latestContract = contracts[0];

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
      <StatusAlert
        type="error"
        message={errorMsg}
        onDismiss={() => setErrorMsg("")}
      />

      {/* Senior-Friendly Welcome Card */}
      <div
        className="aurelia-glass-card"
        style={{
          padding: "1.65rem 1.75rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <span className="aurelia-sdg-pill" style={{ marginBottom: "0.5rem" }}>
            <MdVerifiedUser size={14} aria-hidden="true" />
            UN SDG 3 &amp; 10 Resident &amp; Family Portal
          </span>
          <h2
            style={{
              margin: "0.25rem 0 0.2rem",
              fontSize: "1.65rem",
              color: "#2C4A5E",
            }}
          >
            Hello, {clientRecord?.first_name} {clientRecord?.last_name}
          </h2>
          <p style={{ margin: 0, fontSize: "1rem", color: "#52606D" }}>
            Everything you need for your care plan, medical summary, and
            statements in one calm view.
          </p>
        </div>

        <span
          className={`aurelia-badge ${getStatusBadgeVariant(
            clientRecord?.status || "active",
          )}`}
          style={{ textTransform: "capitalize", padding: "0.5rem 1rem", fontSize: "0.86rem" }}
        >
          Account: {clientRecord?.status || "active"}
        </span>
      </div>

      {/* Large Readable KPI Cards */}
      <div className="aurelia-bento-grid" style={{ marginBottom: "1.35rem" }}>
        <div className="aurelia-bento-4">
          <div className="card card-stats" style={{ marginBottom: 0, height: "100%" }}>
            <div
              className="card-body"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div>
                <p className="card-category" style={{ fontSize: "0.95rem" }}>
                  Care Contracts
                </p>
                <div style={{ fontSize: "2.25rem", fontWeight: 800, color: "#5E8C7B" }}>
                  {loading ? "—" : contracts.length}
                </div>
                <div style={{ fontSize: "0.88rem", color: "#52606D", marginTop: "0.25rem" }}>
                  {activeContracts.length} active agreement(s)
                </div>
              </div>
              <div
                className="icon-big"
                style={{ background: "#EDF4F1", color: "#5E8C7B", width: "3.75rem", height: "3.75rem" }}
                aria-hidden="true"
              >
                <MdDescription />
              </div>
            </div>
          </div>
        </div>

        <div className="aurelia-bento-4">
          <div className="card card-stats" style={{ marginBottom: 0, height: "100%" }}>
            <div
              className="card-body"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div>
                <p className="card-category" style={{ fontSize: "0.95rem" }}>
                  Billing Invoices
                </p>
                <div style={{ fontSize: "2.25rem", fontWeight: 800, color: "#4A7C9B" }}>
                  {loading ? "—" : invoiceCount}
                </div>
                <div style={{ fontSize: "0.88rem", color: "#52606D", marginTop: "0.25rem" }}>
                  Ready to view or print anytime
                </div>
              </div>
              <div
                className="icon-big"
                style={{ width: "3.75rem", height: "3.75rem" }}
                aria-hidden="true"
              >
                <MdReceiptLong />
              </div>
            </div>
          </div>
        </div>

        <div className="aurelia-bento-4">
          <div className="card card-stats" style={{ marginBottom: 0, height: "100%" }}>
            <div
              className="card-body"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div>
                <p className="card-category" style={{ fontSize: "0.95rem" }}>
                  Medical Readiness
                </p>
                <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "#2C4A5E", marginTop: "0.25rem" }}>
                  Blood: {clientRecord?.Medical?.blood_group || "Not set"}
                </div>
                <div style={{ fontSize: "0.88rem", color: "#52606D", marginTop: "0.25rem" }}>
                  Genotype: {clientRecord?.Medical?.genotype || "Not set"}
                </div>
              </div>
              <div
                className="icon-big"
                style={{ width: "3.75rem", height: "3.75rem" }}
                aria-hidden="true"
              >
                <MdMedicalServices />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Navigation Cards */}
      <h3 style={{ margin: "0 0 0.85rem", fontSize: "1.15rem", color: "#2C4A5E" }}>
        Quick Access
      </h3>
      <div className="aurelia-bento-grid">
        <div className="aurelia-bento-4">
          <Link to="/client/user-page" className="aurelia-quick-link-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
              <div className="icon-big" style={{ width: "3rem", height: "3rem" }} aria-hidden="true">
                <MdMedicalServices size={24} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "1.05rem", color: "#2C4A5E" }}>
                  Medical Profile
                </div>
                <div style={{ fontSize: "0.86rem", color: "#52606D" }}>
                  Allergies, Next of Kin &amp; Emergency Contacts
                </div>
              </div>
            </div>
            <MdArrowForward size={20} style={{ color: "#4A7C9B" }} aria-hidden="true" />
          </Link>
        </div>

        <div className="aurelia-bento-4">
          <Link to="/client/contracts" className="aurelia-quick-link-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
              <div
                className="icon-big"
                style={{ width: "3rem", height: "3rem", background: "#EDF4F1", color: "#5E8C7B" }}
                aria-hidden="true"
              >
                <MdDescription size={24} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "1.05rem", color: "#2C4A5E" }}>
                  My Contracts
                </div>
                <div style={{ fontSize: "0.86rem", color: "#52606D" }}>
                  {latestContract
                    ? `Latest ends ${formatDateShort(latestContract.end_date)}`
                    : "Review care agreement coverage"}
                </div>
              </div>
            </div>
            <MdArrowForward size={20} style={{ color: "#5E8C7B" }} aria-hidden="true" />
          </Link>
        </div>

        <div className="aurelia-bento-4">
          <Link to="/client/invoices" className="aurelia-quick-link-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
              <div className="icon-big" style={{ width: "3rem", height: "3rem" }} aria-hidden="true">
                <MdReceiptLong size={24} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: "1.05rem", color: "#2C4A5E" }}>
                  My Invoices
                </div>
                <div style={{ fontSize: "0.86rem", color: "#52606D" }}>
                  View, download &amp; print care statements
                </div>
              </div>
            </div>
            <MdArrowForward size={20} style={{ color: "#4A7C9B" }} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ClientDashboard;
