import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import apiClient from "services/apiClient";
import StatusAlert from "components/ui/StatusAlert";
import {
  WEEK_DAYS,
  formatDateShort,
  isContractValid,
} from "utils/ecmsHelpers";
import {
  MdPeopleAlt,
  MdDescription,
  MdElderly,
  MdCalendarMonth,
  MdArrowForward,
  MdVerifiedUser,
  MdHealthAndSafety,
} from "react-icons/md";

function AdminDashboard() {
  const [counts, setCounts] = useState({ users: 0, contracts: 0, clients: 0 });
  const [contractSummary, setContractSummary] = useState({
    all: [],
    valid: [],
    expired: [],
    noContracts: [],
  });
  const [schedules, setSchedules] = useState([]);
  const [activeCaregivers, setActiveCaregivers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      setLoading(true);
      setErrorMsg("");
      try {
        const [countsRes, contractsRes, schedulesRes, caregiversRes] =
          await Promise.all([
            apiClient.get("/api/user/get_counts"),
            apiClient.get("/api/user/show_all_contracts"),
            apiClient.get("/api/schedule/show_all_schedules"),
            apiClient.get("/api/user/show_users/caregiver"),
          ]);

        if (!mounted) return;

        if (countsRes.data?.status) {
          setCounts(countsRes.data.data || {});
        }

        if (contractsRes.data?.status) {
          setContractSummary({
            all: contractsRes.data.data || [],
            valid: contractsRes.data.valid || [],
            expired: contractsRes.data.expired || [],
            noContracts: contractsRes.data.noContracts || [],
          });
        }

        if (schedulesRes.data?.status) {
          setSchedules(schedulesRes.data.data || []);
        }

        if (caregiversRes.data?.status) {
          const activeList = (caregiversRes.data.data || []).filter(
            (cg) => cg.status === "active",
          );
          setActiveCaregivers(activeList.length);
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(
            err?.response?.data?.msg ||
              "Unable to load dashboard telemetry. Please refresh.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      mounted = false;
    };
  }, []);

  const activeRoster = useMemo(() => {
    if (!schedules.length) return null;
    const now = new Date();
    const currentWeek = schedules.find((s) => {
      if (!s.start_date || !s.end_date) return false;
      const start = new Date(s.start_date);
      const end = new Date(s.end_date);
      end.setHours(23, 59, 59, 999);
      return now >= start && now <= end;
    });
    return currentWeek || schedules[0];
  }, [schedules]);

  const totalContractUsers = contractSummary.all.length || 1;
  const validPct = Math.round(
    (contractSummary.valid.length / totalContractUsers) * 100,
  );
  const expiredPct = Math.round(
    (contractSummary.expired.length / totalContractUsers) * 100,
  );

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
      <StatusAlert
        type="error"
        message={errorMsg}
        onDismiss={() => setErrorMsg("")}
      />

      {/* Top Welcome / Civic Status Strip */}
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
            UN SDG 3 &amp; SDG 10 Civic Operations Command
          </span>
          <h2 style={{ margin: "0.25rem 0 0", fontSize: "1.45rem", color: "#2C4A5E" }}>
            Aurelia Civic Care Overview
          </h2>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <span
            className={`aurelia-badge ${
              activeCaregivers >= 7
                ? "aurelia-badge--valid"
                : "aurelia-badge--warning"
            }`}
            style={{ padding: "0.45rem 0.9rem", fontSize: "0.82rem" }}
          >
            <MdHealthAndSafety size={16} aria-hidden="true" />
            Rotation Readiness: {activeCaregivers} / 7 Active Caregivers
          </span>
          <Link
            to="/admin/schedule"
            className="btn btn-primary btn-round"
            style={{ padding: "0.45rem 1rem", fontSize: "0.85rem" }}
          >
            Manage Shifts
          </Link>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="aurelia-bento-grid">
        {/* KPI 1: Total Users */}
        <div className="aurelia-bento-4">
          <div className="card card-stats" style={{ marginBottom: 0, height: "100%" }}>
            <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
              <div>
                <p className="card-category">Total Platform Users</p>
                <div style={{ fontSize: "2.1rem", fontWeight: 800, color: "#2C4A5E", lineHeight: 1.1 }}>
                  {loading ? "—" : counts.users ?? 0}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#52606D", marginTop: "0.35rem" }}>
                  Admins, Caregivers &amp; Senior Clients
                </div>
              </div>
              <div className="icon-big" aria-hidden="true">
                <MdPeopleAlt />
              </div>
            </div>
          </div>
        </div>

        {/* KPI 2: Active / Total Contracts */}
        <div className="aurelia-bento-4">
          <div className="card card-stats" style={{ marginBottom: 0, height: "100%" }}>
            <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
              <div>
                <p className="card-category">Care Contracts Logged</p>
                <div style={{ fontSize: "2.1rem", fontWeight: 800, color: "#5E8C7B", lineHeight: 1.1 }}>
                  {loading ? "—" : counts.contracts ?? 0}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#52606D", marginTop: "0.35rem" }}>
                  {contractSummary.valid.length} currently active agreements
                </div>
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

        {/* KPI 3: Registered Senior Clients */}
        <div className="aurelia-bento-4">
          <div className="card card-stats" style={{ marginBottom: 0, height: "100%" }}>
            <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
              <div>
                <p className="card-category">Registered Senior Clients</p>
                <div style={{ fontSize: "2.1rem", fontWeight: 800, color: "#4A7C9B", lineHeight: 1.1 }}>
                  {loading ? "—" : counts.clients ?? 0}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#52606D", marginTop: "0.35rem" }}>
                  <Link to="/admin/clients" style={{ color: "#4A7C9B", fontWeight: 600 }}>
                    Open Client Directory &rarr;
                  </Link>
                </div>
              </div>
              <div className="icon-big" aria-hidden="true">
                <MdElderly />
              </div>
            </div>
          </div>
        </div>

        {/* Widget 1: Active Weekly Shift Roster */}
        <div className="aurelia-bento-7">
          <div className="card" style={{ marginBottom: 0, height: "100%" }}>
            <div
              className="card-header"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <MdCalendarMonth size={20} style={{ color: "#4A7C9B" }} aria-hidden="true" />
                  Active Weekly Shift Roster
                </h3>
                <p style={{ margin: "0.2rem 0 0", fontSize: "0.82rem", color: "#52606D" }}>
                  {activeRoster
                    ? `Week ${activeRoster.week} • ${formatDateShort(
                        activeRoster.start_date,
                      )} – ${formatDateShort(activeRoster.end_date)}`
                    : "No weekly rotation published yet"}
                </p>
              </div>
              <Link
                to="/admin/schedule"
                className="btn btn-secondary"
                style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
              >
                Full Scheduler <MdArrowForward size={15} />
              </Link>
            </div>

            <div className="card-body">
              {loading ? (
                <p style={{ color: "#52606D", margin: 0 }}>Loading shift roster...</p>
              ) : activeRoster?.schedule ? (
                <div className="aurelia-calendar-grid">
                  {Object.values(activeRoster.schedule).map((staffList, idx) => (
                    <div key={idx} className="aurelia-day-card">
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: "0.86rem",
                          color: "#2C4A5E",
                          borderBottom: "1px solid var(--color-border-subtle)",
                          paddingBottom: "0.35rem",
                        }}
                      >
                        {WEEK_DAYS[idx] || `Day ${idx + 1}`}
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                        {(staffList || []).map((stf, sIdx) => (
                          <span
                            key={sIdx}
                            className="aurelia-medical-pill"
                            style={{ fontSize: "0.72rem" }}
                          >
                            {stf.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    padding: "2rem 1rem",
                    textAlign: "center",
                    color: "#52606D",
                    background: "var(--color-warm-sand)",
                    borderRadius: "12px",
                  }}
                >
                  <p style={{ margin: "0 0 0.75rem", fontWeight: 600 }}>
                    No schedule generated yet.
                  </p>
                  <Link to="/admin/schedule" className="btn btn-primary btn-round">
                    Generate Weekly Schedule
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Widget 2: Contract Health Summary */}
        <div className="aurelia-bento-5">
          <div className="card" style={{ marginBottom: 0, height: "100%" }}>
            <div
              className="card-header"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Contract Health Summary</h3>
                <p style={{ margin: "0.2rem 0 0", fontSize: "0.82rem", color: "#52606D" }}>
                  Governance coverage across platform members
                </p>
              </div>
              <Link
                to="/admin/contract"
                className="btn btn-secondary"
                style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
              >
                Manage <MdArrowForward size={15} />
              </Link>
            </div>

            <div className="card-body">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "0.65rem",
                  marginBottom: "1rem",
                }}
              >
                <div
                  style={{
                    padding: "0.75rem",
                    borderRadius: "12px",
                    background: "#EDF4F1",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#5E8C7B" }}>
                    {contractSummary.valid.length}
                  </div>
                  <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "#3A5A4E" }}>
                    Valid ({validPct}%)
                  </div>
                </div>

                <div
                  style={{
                    padding: "0.75rem",
                    borderRadius: "12px",
                    background: "#fbeeed",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#C85A53" }}>
                    {contractSummary.expired.length}
                  </div>
                  <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "#9B3B35" }}>
                    Expired ({expiredPct}%)
                  </div>
                </div>

                <div
                  style={{
                    padding: "0.75rem",
                    borderRadius: "12px",
                    background: "#fdf6ea",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#D99B43" }}>
                    {contractSummary.noContracts.length}
                  </div>
                  <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "#8C5A12" }}>
                    No Contract
                  </div>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contractSummary.all.slice(0, 5).map((member) => {
                      const latest = member.Contracts?.[0];
                      const valid = isContractValid(
                        latest?.start_date,
                        latest?.end_date,
                      );
                      const hasAny = (member.Contracts || []).length > 0;
                      return (
                        <tr key={member._id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>
                              {member.first_name} {member.last_name}
                            </div>
                            <div style={{ fontSize: "0.76rem", color: "#52606D" }}>
                              {member.email}
                            </div>
                          </td>
                          <td style={{ textTransform: "capitalize" }}>
                            {member.role}
                          </td>
                          <td>
                            {valid ? (
                              <span className="aurelia-badge aurelia-badge--valid">
                                Valid
                              </span>
                            ) : hasAny ? (
                              <span className="aurelia-badge aurelia-badge--alert">
                                Expired
                              </span>
                            ) : (
                              <span className="aurelia-badge aurelia-badge--warning">
                                None
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {!loading && contractSummary.all.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ textAlign: "center", color: "#52606D" }}>
                          No contract records found.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
