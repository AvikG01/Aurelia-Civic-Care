import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import apiClient from "services/apiClient";
import { useAuth } from "contexts/AuthContext";
import StatusAlert from "components/ui/StatusAlert";
import CaregiverSchedule from "./Schedule";
import { getStatusBadgeVariant, isContractValid } from "utils/ecmsHelpers";
import {
  MdArrowForward,
  MdDescription,
  MdReceiptLong,
  MdVerifiedUser,
  MdPerson,
} from "react-icons/md";

function CaregiverDashboard() {
  const { userDetail } = useAuth();
  const [invoiceCount, setInvoiceCount] = useState(0);
  const [contracts, setContracts] = useState(userDetail?.Contracts || []);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadCaregiverSummary() {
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
          setContracts(userRes.data.data.Contracts || []);
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(
            err?.response?.data?.msg || "Error loading dashboard summary.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadCaregiverSummary();
    return () => {
      mounted = false;
    };
  }, [userDetail?.email]);

  const activeContractsCount = contracts.filter((c) =>
    isContractValid(c.start_date, c.end_date),
  ).length;

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
      <StatusAlert
        type="error"
        message={errorMsg}
        onDismiss={() => setErrorMsg("")}
      />

      {/* Welcome Strip */}
      <div
        className="aurelia-glass-card"
        style={{
          padding: "1.35rem 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <span className="aurelia-sdg-pill" style={{ marginBottom: "0.45rem" }}>
            <MdVerifiedUser size={14} aria-hidden="true" />
            UN SDG 3 Caregiver Workspace
          </span>
          <h2 style={{ margin: "0.25rem 0 0", fontSize: "1.45rem", color: "#2C4A5E" }}>
            Welcome, {userDetail?.first_name} {userDetail?.last_name}
          </h2>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.9rem", color: "#52606D" }}>
            {userDetail?.staff_type || "Permanent"} Caregiver &bull;{" "}
            {userDetail?.email}
          </p>
        </div>

        <span
          className={`aurelia-badge ${getStatusBadgeVariant(
            userDetail?.status || "active",
          )}`}
          style={{ textTransform: "capitalize", padding: "0.45rem 0.95rem" }}
        >
          Status: {userDetail?.status || "active"}
        </span>
      </div>

      {/* Bento KPI Row */}
      <div className="aurelia-bento-grid" style={{ marginBottom: "1.25rem" }}>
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
                <p className="card-category">Employment Contracts</p>
                <div style={{ fontSize: "2rem", fontWeight: 800, color: "#5E8C7B" }}>
                  {loading ? "—" : contracts.length}
                </div>
                <Link
                  to="/caregiver/contracts"
                  style={{ fontSize: "0.82rem", fontWeight: 600, color: "#4A7C9B" }}
                >
                  {activeContractsCount} active &bull; View Contracts &rarr;
                </Link>
              </div>
              <div
                className="icon-big"
                style={{ background: "#EDF4F1", color: "#5E8C7B" }}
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
                <p className="card-category">Statements &amp; Invoices</p>
                <div style={{ fontSize: "2rem", fontWeight: 800, color: "#4A7C9B" }}>
                  {loading ? "—" : invoiceCount}
                </div>
                <Link
                  to="/caregiver/invoices"
                  style={{ fontSize: "0.82rem", fontWeight: 600, color: "#4A7C9B" }}
                >
                  Open Invoice Ledger &rarr;
                </Link>
              </div>
              <div className="icon-big" aria-hidden="true">
                <MdReceiptLong />
              </div>
            </div>
          </div>
        </div>

        <div className="aurelia-bento-4">
          <Link
            to="/caregiver/user-page"
            className="aurelia-quick-link-card"
            style={{ height: "100%" }}
          >
            <div>
              <p className="card-category" style={{ margin: "0 0 0.25rem" }}>
                Profile &amp; Emergency Info
              </p>
              <div style={{ fontSize: "1.12rem", fontWeight: 800, color: "#2C4A5E" }}>
                Update Personal Details
              </div>
              <div style={{ fontSize: "0.82rem", color: "#52606D", marginTop: "0.25rem" }}>
                Keep Next of Kin &amp; contact phone up to date
              </div>
            </div>
            <div className="icon-big" aria-hidden="true">
              <MdPerson />
            </div>
            <MdArrowForward size={20} style={{ color: "#4A7C9B" }} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Highlighted Weekly Shift Roster */}
      <CaregiverSchedule />
    </div>
  );
}

export default CaregiverDashboard;
