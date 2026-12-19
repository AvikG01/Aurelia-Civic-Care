import React, { useState, useEffect, useMemo } from "react";
import apiClient from "services/apiClient";
import { useAuth } from "contexts/AuthContext";
import StatusAlert from "components/ui/StatusAlert";
import {
  formatDateShort,
  getContractProgress,
  isContractValid,
} from "utils/ecmsHelpers";
import { MdDescription, MdVerifiedUser, MdInfoOutline } from "react-icons/md";

export default function PersonalContractsView({
  title = "My Contracts",
  subtitle = "Review your active and historical care agreements.",
}) {
  const { userDetail } = useAuth();
  const [userRecord, setUserRecord] = useState(null);
  const [filter, setFilter] = useState("all"); // "all" | "valid" | "expired"
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    async function fetchContracts() {
      if (!userDetail?.email) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await apiClient.get(
          `/api/user/show_user_by_email/${encodeURIComponent(userDetail.email)}`,
        );
        if (!mounted) return;
        if (res.data?.status && res.data.data) {
          setUserRecord(res.data.data);
        } else {
          setErrorMsg("Unable to load your contract records.");
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(
            err?.response?.data?.msg || "Error loading contract records.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchContracts();
    return () => {
      mounted = false;
    };
  }, [userDetail?.email]);

  const contracts = useMemo(() => userRecord?.Contracts || [], [userRecord]);

  const counts = useMemo(() => {
    let valid = 0;
    let expired = 0;
    contracts.forEach((c) => {
      if (isContractValid(c.start_date, c.end_date)) valid += 1;
      else expired += 1;
    });
    return { all: contracts.length, valid, expired };
  }, [contracts]);

  const visibleContracts = useMemo(() => {
    if (filter === "all") return contracts;
    return contracts.filter((c) => {
      const valid = isContractValid(c.start_date, c.end_date);
      return filter === "valid" ? valid : !valid;
    });
  }, [contracts, filter]);

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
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
            Transparent Contract Governance
          </span>
          <h2 style={{ margin: "0.25rem 0 0", fontSize: "1.45rem", color: "#2C4A5E" }}>
            {title}
          </h2>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.9rem", color: "#52606D" }}>
            {subtitle}
          </p>
        </div>

        <div className="aurelia-segmented-tabs" role="tablist" aria-label="Filter contracts">
          {[
            { id: "all", label: `All (${counts.all})` },
            { id: "valid", label: `Valid (${counts.valid})` },
            { id: "expired", label: `Expired (${counts.expired})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`aurelia-tab-btn ${filter === tab.id ? "is-active" : ""}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <StatusAlert
        type="error"
        message={errorMsg}
        onDismiss={() => setErrorMsg("")}
      />

      {loading ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: "center", padding: "2rem" }}>
            Loading contract agreements...
          </div>
        </div>
      ) : visibleContracts.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: "center", padding: "2.25rem" }}>
            <MdInfoOutline size={32} style={{ color: "#4A7C9B", marginBottom: "0.5rem" }} />
            <h3 style={{ margin: "0 0 0.35rem", color: "#2C4A5E" }}>
              No Contracts in This View
            </h3>
            <p style={{ margin: 0, color: "#52606D" }}>
              Contact an Aurelia Civic Care coordinator if you need a new contract
              or renewal issued.
            </p>
          </div>
        </div>
      ) : (
        <div className="aurelia-bento-grid">
          {visibleContracts.map((contract, idx) => {
            const valid = isContractValid(contract.start_date, contract.end_date);
            const progress = getContractProgress(
              contract.start_date,
              contract.end_date,
            );
            return (
              <div key={contract._id || idx} className="aurelia-bento-6">
                <div className="card" style={{ marginBottom: 0, height: "100%" }}>
                  <div
                    className="card-header"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <MdDescription
                        size={20}
                        style={{ color: valid ? "#5E8C7B" : "#C85A53" }}
                        aria-hidden="true"
                      />
                      <span style={{ fontWeight: 700, color: "#2C4A5E" }}>
                        Agreement #{contracts.length - idx}
                      </span>
                    </div>

                    <span
                      className={`aurelia-badge ${
                        valid ? "aurelia-badge--valid" : "aurelia-badge--alert"
                      }`}
                    >
                      {valid ? "Valid" : "Expired"}
                    </span>
                  </div>

                  <div className="card-body">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "0.5rem",
                        fontSize: "0.9rem",
                        fontWeight: 600,
                        color: "#2C4A5E",
                        marginBottom: "0.65rem",
                      }}
                    >
                      <span>Start: {formatDateShort(contract.start_date)}</span>
                      <span>End: {formatDateShort(contract.end_date)}</span>
                    </div>

                    {/* Date Progress Bar */}
                    <div style={{ marginBottom: "1rem" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.78rem",
                          color: "#52606D",
                          fontWeight: 600,
                          marginBottom: "0.35rem",
                        }}
                      >
                        <span>Term Progress ({progress.percent}%)</span>
                        <span>{progress.statusLabel}</span>
                      </div>
                      <div
                        className="aurelia-progress-track"
                        role="progressbar"
                        aria-valuenow={progress.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Contract term progress"
                      >
                        <div
                          className={`aurelia-progress-fill ${
                            valid
                              ? "aurelia-progress-fill--valid"
                              : "aurelia-progress-fill--expired"
                          }`}
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        padding: "0.85rem 1rem",
                        borderRadius: "10px",
                        background: "var(--color-warm-sand)",
                        fontSize: "0.9rem",
                        color: "#1F2933",
                        lineHeight: 1.55,
                      }}
                    >
                      {contract.description ||
                        "Standard Aurelia Civic Care agreement terms."}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
