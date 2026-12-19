import React, { useState, useEffect, useMemo, useCallback } from "react";
import apiClient from "services/apiClient";
import SlideOverDrawer from "components/ui/SlideOverDrawer";
import StatusAlert from "components/ui/StatusAlert";
import {
  formatDateShort,
  isContractValid,
  normalizeEmail,
} from "utils/ecmsHelpers";
import {
  MdAdd,
  MdDescription,
  MdSearch,
  MdVisibility,
  MdPersonSearch,
  MdVerifiedUser,
} from "react-icons/md";

const TABS = [
  { id: "all", label: "All" },
  { id: "valid", label: "Valid" },
  { id: "expired", label: "Expired" },
  { id: "noContracts", label: "No Contract" },
];

function Contracts() {
  const [buckets, setBuckets] = useState({
    all: [],
    valid: [],
    expired: [],
    noContracts: [],
  });
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ type: "", message: "" });

  // View history drawer
  const [viewUser, setViewUser] = useState(null);

  // Assign contract drawer
  const [assignOpen, setAssignOpen] = useState(false);
  const [lookupEmail, setLookupEmail] = useState("");
  const [foundUser, setFoundUser] = useState(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [newContract, setNewContract] = useState({
    start_date: "",
    end_date: "",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchContracts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/api/user/show_all_contracts");
      if (res.data?.status) {
        setBuckets({
          all: res.data.data || [],
          valid: res.data.valid || [],
          expired: res.data.expired || [],
          noContracts: res.data.noContracts || [],
        });
      } else {
        setAlert({ type: "error", message: "Error loading contract records." });
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "Failed to load contracts.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContracts();
  }, [fetchContracts]);

  const filteredList = useMemo(() => {
    const source = buckets[activeTab] || [];
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter((u) => {
      const haystack = `${u.first_name} ${u.last_name} ${u.email} ${u.role}`
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [buckets, activeTab, search]);

  async function handleLookupUser(emailOverride) {
    const targetEmail = normalizeEmail(emailOverride || lookupEmail);
    if (!targetEmail) {
      setAlert({
        type: "warning",
        message: "Please enter a member email address to look up.",
      });
      return;
    }

    setLookingUp(true);
    try {
      const res = await apiClient.get(
        `/api/user/show_user_by_email/${encodeURIComponent(targetEmail)}`,
      );
      if (res.data?.status && res.data.data) {
        setFoundUser(res.data.data);
        setAlert({
          type: "success",
          message: `Found ${res.data.data.first_name} ${res.data.data.last_name} (${res.data.data.role}).`,
        });
      } else {
        setFoundUser(null);
        setAlert({ type: "error", message: "User not found." });
      }
    } catch (err) {
      setFoundUser(null);
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "User not found.",
      });
    } finally {
      setLookingUp(false);
    }
  }

  async function handleAssignContract(e) {
    e.preventDefault();
    if (!foundUser?._id) {
      setAlert({
        type: "warning",
        message: "Please look up and select a member first.",
      });
      return;
    }
    if (!newContract.start_date || !newContract.end_date) {
      setAlert({
        type: "warning",
        message: "Please specify both Start Date and End Date.",
      });
      return;
    }
    if (new Date(newContract.end_date) < new Date(newContract.start_date)) {
      setAlert({
        type: "warning",
        message: "End Date must be on or after Start Date.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const updatedContracts = [
        {
          start_date: newContract.start_date,
          end_date: newContract.end_date,
          description: newContract.description.trim(),
        },
        ...(foundUser.Contracts || []),
      ];

      const res = await apiClient.patch(
        `/api/user/update_user/${foundUser._id}`,
        { Contracts: updatedContracts },
      );

      if (res.data?.status) {
        setAlert({
          type: "success",
          message: `Contract assigned to ${foundUser.first_name} ${foundUser.last_name}.`,
        });
        setAssignOpen(false);
        setFoundUser(null);
        setLookupEmail("");
        setNewContract({ start_date: "", end_date: "", description: "" });
        await fetchContracts();
      } else {
        setAlert({ type: "error", message: "Error assigning contract." });
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "Failed to assign contract.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  function openAssignForUser(member) {
    setAssignOpen(true);
    setNewContract({ start_date: "", end_date: "", description: "" });
    if (member) {
      setLookupEmail(member.email);
      setFoundUser(member);
    } else {
      setLookupEmail("");
      setFoundUser(null);
    }
  }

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
            Care &amp; Employment Contracts
          </h2>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-round"
          style={{ background: "#5E8C7B", padding: "0.68rem 1.3rem" }}
          onClick={() => openAssignForUser(null)}
        >
          <MdAdd size={20} aria-hidden="true" />
          <span>Assign Contract</span>
        </button>
      </div>

      <StatusAlert
        type={alert.type}
        message={alert.message}
        onDismiss={() => setAlert({ type: "", message: "" })}
      />

      {/* Segmented Tabs + Search */}
      <div className="card">
        <div
          className="card-body"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div
            className="aurelia-segmented-tabs"
            role="tablist"
            aria-label="Contract status filter"
          >
            {TABS.map((tab) => {
              const count = (buckets[tab.id] || []).length;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`aurelia-tab-btn ${isSelected ? "is-active" : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  <span
                    className="aurelia-medical-pill"
                    style={{ fontSize: "0.72rem", padding: "0.1rem 0.45rem" }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ position: "relative", minWidth: "260px" }}>
            <MdSearch
              size={19}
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
              type="search"
              className="form-control"
              style={{ paddingLeft: "2.35rem" }}
              placeholder="Search member name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Contracts Table */}
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Role</th>
                  <th>Total Contracts</th>
                  <th>Latest Term</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "2rem" }}>
                      Loading contracts...
                    </td>
                  </tr>
                ) : filteredList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ textAlign: "center", padding: "2rem", color: "#52606D" }}
                    >
                      No members in this contract category.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((member) => {
                    const list = member.Contracts || [];
                    const latest = list[0];
                    const valid = isContractValid(
                      latest?.start_date,
                      latest?.end_date,
                    );
                    return (
                      <tr key={member._id}>
                        <td>
                          <div style={{ fontWeight: 700, color: "#2C4A5E" }}>
                            {member.first_name} {member.last_name}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "#52606D" }}>
                            {member.email}
                          </div>
                        </td>
                        <td style={{ textTransform: "capitalize", fontWeight: 600 }}>
                          {member.role}
                        </td>
                        <td>{list.length}</td>
                        <td>
                          {latest ? (
                            <span>
                              {formatDateShort(latest.start_date)} –{" "}
                              {formatDateShort(latest.end_date)}
                            </span>
                          ) : (
                            <span style={{ color: "#52606D" }}>No term recorded</span>
                          )}
                        </td>
                        <td>
                          {valid ? (
                            <span className="aurelia-badge aurelia-badge--valid">
                              Valid
                            </span>
                          ) : list.length > 0 ? (
                            <span className="aurelia-badge aurelia-badge--alert">
                              Expired
                            </span>
                          ) : (
                            <span className="aurelia-badge aurelia-badge--warning">
                              No Contract
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem" }}
                              onClick={() => setViewUser(member)}
                            >
                              <MdVisibility size={15} aria-hidden="true" />
                              <span>History</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem" }}
                              onClick={() => openAssignForUser(member)}
                            >
                              <MdAdd size={15} aria-hidden="true" />
                              <span>Assign</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* View Contract History Drawer */}
      <SlideOverDrawer
        isOpen={Boolean(viewUser)}
        onClose={() => setViewUser(null)}
        title={
          viewUser
            ? `${viewUser.first_name} ${viewUser.last_name} — Contracts`
            : "Contracts"
        }
        subtitle={viewUser ? `${viewUser.email} • ${viewUser.role}` : ""}
      >
        {viewUser ? (
          <div style={{ display: "grid", gap: "0.85rem" }}>
            {(viewUser.Contracts || []).length === 0 ? (
              <div
                style={{
                  padding: "1.5rem",
                  borderRadius: "12px",
                  background: "var(--color-warm-sand)",
                  textAlign: "center",
                  color: "#52606D",
                }}
              >
                <p style={{ margin: "0 0 0.75rem" }}>
                  This member does not have any contracts yet.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-round"
                  onClick={() => {
                    const target = viewUser;
                    setViewUser(null);
                    openAssignForUser(target);
                  }}
                >
                  Assign First Contract
                </button>
              </div>
            ) : (
              viewUser.Contracts.map((c, idx) => {
                const valid = isContractValid(c.start_date, c.end_date);
                return (
                  <div
                    key={c._id || idx}
                    className="aurelia-glass-card"
                    style={{ padding: "1rem 1.15rem", marginBottom: 0 }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "0.45rem",
                      }}
                    >
                      <strong style={{ color: "#2C4A5E" }}>
                        <MdDescription size={16} aria-hidden="true" />{" "}
                        {formatDateShort(c.start_date)} –{" "}
                        {formatDateShort(c.end_date)}
                      </strong>
                      <span
                        className={`aurelia-badge ${
                          valid ? "aurelia-badge--valid" : "aurelia-badge--alert"
                        }`}
                      >
                        {valid ? "Valid" : "Expired"}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: "0.88rem", color: "#52606D" }}>
                      {c.description || "No contract notes provided."}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        ) : null}
      </SlideOverDrawer>

      {/* Assign Contract Drawer */}
      <SlideOverDrawer
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Care / Employment Contract"
        subtitle="Verify a member by email and attach a new contract term."
      >
        <form onSubmit={handleAssignContract}>
          <div className="form-group">
            <label>Quick Select Member</label>
            <select
              className="form-control"
              value={foundUser?.email || ""}
              onChange={(e) => {
                const emailVal = e.target.value;
                if (emailVal) {
                  setLookupEmail(emailVal);
                  handleLookupUser(emailVal);
                }
              }}
            >
              <option value="">Choose from directory or search below...</option>
              {buckets.all.map((u) => (
                <option key={u._id} value={u.email}>
                  {u.first_name} {u.last_name} ({u.role}) — {u.email}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Lookup Member by Email</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                type="email"
                className="form-control"
                placeholder="member@aureliaciviccare.org"
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary"
                disabled={lookingUp}
                onClick={() => handleLookupUser()}
              >
                <MdPersonSearch size={18} aria-hidden="true" />
                <span>{lookingUp ? "Finding..." : "Find"}</span>
              </button>
            </div>
          </div>

          {foundUser ? (
            <div
              style={{
                padding: "0.85rem 1rem",
                borderRadius: "12px",
                background: "#EDF4F1",
                border: "1px solid #8FB3A5",
                marginBottom: "1rem",
              }}
            >
              <div style={{ fontWeight: 700, color: "#2C4A5E" }}>
                {foundUser.first_name} {foundUser.last_name}
              </div>
              <div style={{ fontSize: "0.84rem", color: "#3A5A4E" }}>
                Role: <strong style={{ textTransform: "capitalize" }}>{foundUser.role}</strong>{" "}
                &bull; Existing contracts: {(foundUser.Contracts || []).length}
              </div>
            </div>
          ) : null}

          <div className="row">
            <div className="col-md-6 form-group">
              <label>Start Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={newContract.start_date}
                onChange={(e) =>
                  setNewContract({ ...newContract, start_date: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 form-group">
              <label>End Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={newContract.end_date}
                onChange={(e) =>
                  setNewContract({ ...newContract, end_date: e.target.value })
                }
              />
            </div>
          </div>

          <div className="form-group">
            <label>Contract Scope / Description</label>
            <textarea
              rows={4}
              className="form-control"
              placeholder="Outline care services, shift terms, or residency scope..."
              value={newContract.description}
              onChange={(e) =>
                setNewContract({ ...newContract, description: e.target.value })
              }
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button
              type="button"
              className="btn btn-secondary btn-round"
              onClick={() => setAssignOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-round"
              disabled={!foundUser?._id || submitting}
            >
              {submitting ? "Assigning..." : "Assign Contract"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}

export default Contracts;
