import React, { useState, useEffect, useMemo, useCallback } from "react";
import apiClient from "services/apiClient";
import PageBanner from "components/ui/PageBanner";
import SlideOverDrawer from "components/ui/SlideOverDrawer";
import StatusAlert from "components/ui/StatusAlert";
import ContactFieldset from "components/domain/ContactFieldset";
import {
  BLOOD_GROUP_OPTIONS,
  GENOTYPE_OPTIONS,
  STAFF_TYPE_OPTIONS,
  USER_STATUS_OPTIONS,
  formatDateShort,
  getAgeFromDob,
  getStatusBadgeVariant,
  hasAnyContactField,
  isContactComplete,
  isContractValid,
  normalizeEmail,
  sanitizeUserUpdatePayload,
} from "utils/ecmsHelpers";
import {
  MdAdd,
  MdEdit,
  MdSearch,
  MdSwapHoriz,
  MdMedicalServices,
  MdVerifiedUser,
} from "react-icons/md";

const EMPTY_FORM = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  dob: "",
  address: "",
  status: "active",
  staff_type: "Permanent",
  password: "",
  Medical: {
    blood_group: "",
    genotype: "",
    allergy: "",
    others: "",
  },
  NextOfKin: {
    name: "",
    phone: "",
    address: "",
    relationship: "",
  },
  EmergencyContact: {
    name: "",
    phone: "",
    address: "",
    relationship: "",
  },
};

export default function UserDirectory({
  role,
  bannerImage,
  badgeText,
  title,
  subtitle,
  addButtonLabel,
}) {
  const isCaregiver = role === "caregiver";
  const isClient = role === "client";

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [alert, setAlert] = useState({ type: "", message: "" });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState("add"); // "add" | "edit"
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/api/user/show_users/${role}`);
      if (res.data?.status) {
        setUsers(res.data.data || []);
      } else {
        setAlert({
          type: "error",
          message: `Unable to load ${role} records.`,
        });
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || `Failed to fetch ${role}s.`,
      });
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const activeCount = useMemo(
    () => users.filter((u) => u.status === "active").length,
    [users],
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== "all") {
        const normalizedUserStatus = (u.status || "").replace("-", "");
        const normalizedFilter = statusFilter.replace("-", "");
        if (normalizedUserStatus !== normalizedFilter) return false;
      }
      if (!q) return true;
      const haystack = [
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.staff_type,
        u.Medical?.blood_group,
        u.Medical?.genotype,
        u.Medical?.allergy,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [users, search, statusFilter]);

  function openAddDrawer() {
    setDrawerMode("add");
    setFormState({
      ...EMPTY_FORM,
      Medical: { ...EMPTY_FORM.Medical },
      NextOfKin: { ...EMPTY_FORM.NextOfKin },
      EmergencyContact: { ...EMPTY_FORM.EmergencyContact },
    });
    setDrawerOpen(true);
  }

  function openEditDrawer(userObj) {
    setDrawerMode("edit");
    setFormState({
      ...EMPTY_FORM,
      ...userObj,
      status:
        userObj.status === "inactive"
          ? "in-active"
          : userObj.status || "active",
      password: "",
      Medical: { ...EMPTY_FORM.Medical, ...(userObj.Medical || {}) },
      NextOfKin: { ...EMPTY_FORM.NextOfKin, ...(userObj.NextOfKin || {}) },
      EmergencyContact: {
        ...EMPTY_FORM.EmergencyContact,
        ...(userObj.EmergencyContact || {}),
      },
    });
    setDrawerOpen(true);
  }

  async function handleQuickStatusToggle(userObj) {
    const nextStatus = userObj.status === "active" ? "in-active" : "active";
    setTogglingId(userObj._id);
    try {
      const res = await apiClient.patch(`/api/user/update_user/${userObj._id}`, {
        status: nextStatus,
      });
      if (res.data?.status) {
        setUsers((prev) =>
          prev.map((u) =>
            u._id === userObj._id ? { ...u, status: nextStatus } : u,
          ),
        );
        setAlert({
          type: "success",
          message: `${userObj.first_name} ${userObj.last_name} marked as ${nextStatus}.`,
        });
      } else {
        setAlert({ type: "error", message: "Status update failed." });
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "Network error updating status.",
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleFormSubmit(e) {
    e.preventDefault();

    if (
      hasAnyContactField(formState.NextOfKin) &&
      !isContactComplete(formState.NextOfKin)
    ) {
      setAlert({
        type: "warning",
        message:
          "Please complete all Next of Kin fields (Name, Phone, Address, Relationship) or leave them all blank.",
      });
      return;
    }

    if (
      hasAnyContactField(formState.EmergencyContact) &&
      !isContactComplete(formState.EmergencyContact)
    ) {
      setAlert({
        type: "warning",
        message:
          "Please complete all Emergency Contact fields (Name, Phone, Address, Relationship) or leave them all blank.",
      });
      return;
    }

    setSubmitting(true);
    try {
      if (drawerMode === "add") {
        const payload = {
          first_name: formState.first_name.trim(),
          last_name: formState.last_name.trim(),
          email: normalizeEmail(formState.email),
          phone: formState.phone.trim(),
          dob: formState.dob,
          address: formState.address.trim(),
          password: formState.password,
          role,
          status: formState.status || "active",
        };

        if (isCaregiver) {
          payload.staff_type = formState.staff_type || "Permanent";
        }
        if (isClient) {
          payload.Medical = formState.Medical;
        }
        if (isContactComplete(formState.NextOfKin)) {
          payload.NextOfKin = formState.NextOfKin;
        }
        if (isContactComplete(formState.EmergencyContact)) {
          payload.EmergencyContact = formState.EmergencyContact;
        }

        const res = await apiClient.post("/api/user/add_user", payload);
        if (res.data?.status) {
          setAlert({
            type: "success",
            message: `${formState.first_name} ${formState.last_name} added successfully.`,
          });
          setDrawerOpen(false);
          await fetchUsers();
        } else {
          setAlert({
            type: "error",
            message: res.data?.msg || "Unable to create user.",
          });
        }
      } else {
        const sanitized = sanitizeUserUpdatePayload(formState);
        const res = await apiClient.patch(
          `/api/user/update_user/${formState._id}`,
          sanitized,
        );
        if (res.data?.status) {
          setAlert({
            type: "success",
            message: `${formState.first_name} ${formState.last_name} updated successfully.`,
          });
          setDrawerOpen(false);
          await fetchUsers();
        } else {
          setAlert({
            type: "error",
            message: res.data?.error || "Unable to update profile.",
          });
        }
      }
    } catch (err) {
      setAlert({
        type: "error",
        message:
          err?.response?.data?.msg ||
          err?.response?.data?.message ||
          "Operation failed. Verify all required fields.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
      <PageBanner
        image={bannerImage}
        badge={badgeText}
        title={title}
        subtitle={subtitle}
        actions={
          <button
            type="button"
            className="btn btn-primary btn-round"
            style={{ background: "#5E8C7B", padding: "0.7rem 1.35rem" }}
            onClick={openAddDrawer}
          >
            <MdAdd size={20} aria-hidden="true" />
            <span>{addButtonLabel}</span>
          </button>
        }
      />

      <StatusAlert
        type={alert.type}
        message={alert.message}
        onDismiss={() => setAlert({ type: "", message: "" })}
      />

      {/* Toolbar: Search, Status Filter Tabs & Active Count */}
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
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <div style={{ position: "relative", minWidth: "250px" }}>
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
                placeholder={`Search ${role}s by name, email, phone...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label={`Search ${role}s`}
              />
            </div>

            <div className="aurelia-segmented-tabs" role="tablist" aria-label="Filter by status">
              {["all", ...USER_STATUS_OPTIONS].map((statusOpt) => (
                <button
                  key={statusOpt}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === statusOpt}
                  className={`aurelia-tab-btn ${
                    statusFilter === statusOpt ? "is-active" : ""
                  }`}
                  onClick={() => setStatusFilter(statusOpt)}
                  style={{ textTransform: "capitalize" }}
                >
                  {statusOpt}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
            {isCaregiver ? (
              <span
                className={`aurelia-badge ${
                  activeCount >= 7
                    ? "aurelia-badge--valid"
                    : "aurelia-badge--warning"
                }`}
              >
                <MdVerifiedUser size={15} aria-hidden="true" />
                {activeCount} / 7 Active for Weekly Rotation
              </span>
            ) : (
              <span className="aurelia-badge aurelia-badge--valid">
                {activeCount} Active Residents
              </span>
            )}
            <span style={{ fontSize: "0.86rem", fontWeight: 700, color: "#2C4A5E" }}>
              Showing {filteredUsers.length} of {users.length}
            </span>
          </div>
        </div>
      </div>

      {/* Directory Table */}
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>{isCaregiver ? "Caregiver" : "Senior Client"}</th>
                  <th>Contact</th>
                  {isCaregiver ? <th>Staff Type</th> : <th>Medical Summary</th>}
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "2rem" }}>
                      Loading {role} directory...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{
                        textAlign: "center",
                        padding: "2rem",
                        color: "#52606D",
                      }}
                    >
                      No {role} records match your search or filter.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((item) => {
                    const age = getAgeFromDob(item.dob);
                    return (
                      <tr key={item._id}>
                        <td>
                          <div style={{ fontWeight: 700, color: "#2C4A5E" }}>
                            {item.first_name} {item.last_name}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "#52606D" }}>
                            {age !== null ? `${age} yrs` : "DOB N/A"} &bull;{" "}
                            {item.address || "No address"}
                          </div>
                        </td>

                        <td>
                          <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>
                            {item.email}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "#52606D" }}>
                            {item.phone || "No phone"}
                          </div>
                        </td>

                        {isCaregiver ? (
                          <td>
                            <span className="aurelia-medical-pill">
                              {item.staff_type || "Permanent"}
                            </span>
                          </td>
                        ) : (
                          <td>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                              <span className="aurelia-medical-pill">
                                <MdMedicalServices size={13} aria-hidden="true" />
                                Blood: {item.Medical?.blood_group || "—"}
                              </span>
                              <span className="aurelia-medical-pill">
                                Genotype: {item.Medical?.genotype || "—"}
                              </span>
                              {item.Medical?.allergy ? (
                                <span
                                  className="aurelia-badge aurelia-badge--warning"
                                  style={{ fontSize: "0.72rem", padding: "0.18rem 0.55rem" }}
                                >
                                  Allergy: {item.Medical.allergy}
                                </span>
                              ) : (
                                <span className="aurelia-medical-pill">
                                  Allergy: None
                                </span>
                              )}
                            </div>
                          </td>
                        )}

                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                            <span
                              className={`aurelia-badge ${getStatusBadgeVariant(
                                item.status,
                              )}`}
                              style={{ textTransform: "capitalize" }}
                            >
                              {item.status || "active"}
                            </span>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              disabled={togglingId === item._id}
                              onClick={() => handleQuickStatusToggle(item)}
                              title={`Toggle status to ${
                                item.status === "active" ? "in-active" : "active"
                              }`}
                              style={{ padding: "0.24rem 0.55rem", fontSize: "0.75rem" }}
                            >
                              <MdSwapHoriz size={15} aria-hidden="true" />
                              <span>
                                {item.status === "active" ? "Deactivate" : "Activate"}
                              </span>
                            </button>
                          </div>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: "0.38rem 0.75rem", fontSize: "0.82rem" }}
                            onClick={() => openEditDrawer(item)}
                          >
                            <MdEdit size={15} aria-hidden="true" />
                            <span>View / Edit</span>
                          </button>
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

      {/* Add / Edit Slide-Over Drawer */}
      <SlideOverDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={
          drawerMode === "add"
            ? addButtonLabel
            : `Edit ${formState.first_name} ${formState.last_name}`
        }
        subtitle={
          drawerMode === "add"
            ? `Register a new ${role} profile in Aurelia Civic Care.`
            : `${formState.email} • Update profile details and contacts.`
        }
      >
        <form onSubmit={handleFormSubmit}>
          <div className="row">
            <div className="col-md-6 form-group">
              <label>First Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formState.first_name}
                onChange={(e) =>
                  setFormState({ ...formState, first_name: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 form-group">
              <label>Last Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formState.last_name}
                onChange={(e) =>
                  setFormState({ ...formState, last_name: e.target.value })
                }
              />
            </div>
          </div>

          <div className="row">
            <div className="col-md-6 form-group">
              <label>Email Address *</label>
              <input
                type="email"
                className="form-control"
                required
                value={formState.email}
                onChange={(e) =>
                  setFormState({ ...formState, email: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 form-group">
              <label>Phone Number *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formState.phone}
                onChange={(e) =>
                  setFormState({ ...formState, phone: e.target.value })
                }
              />
            </div>
          </div>

          <div className="row">
            <div className="col-md-6 form-group">
              <label>Date of Birth *</label>
              <input
                type="date"
                className="form-control"
                required
                value={formState.dob}
                onChange={(e) =>
                  setFormState({ ...formState, dob: e.target.value })
                }
              />
            </div>

            <div className="col-md-6 form-group">
              <label>Status</label>
              <select
                className="form-control"
                value={formState.status || "active"}
                onChange={(e) =>
                  setFormState({ ...formState, status: e.target.value })
                }
              >
                {USER_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="row">
            {isCaregiver ? (
              <div className="col-md-6 form-group">
                <label>Staff Type</label>
                <select
                  className="form-control"
                  value={formState.staff_type || "Permanent"}
                  onChange={(e) =>
                    setFormState({ ...formState, staff_type: e.target.value })
                  }
                >
                  {STAFF_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className={isCaregiver ? "col-md-6 form-group" : "col-md-12 form-group"}>
              <label>Home Address *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formState.address}
                onChange={(e) =>
                  setFormState({ ...formState, address: e.target.value })
                }
              />
            </div>
          </div>

          {isClient ? (
            <fieldset
              style={{
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "12px",
                padding: "1rem 1.15rem 0.5rem",
                marginBottom: "1.1rem",
                background: "rgba(232, 241, 245, 0.45)",
              }}
            >
              <legend
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  color: "#2C4A5E",
                  padding: "0 0.5rem",
                  textTransform: "uppercase",
                }}
              >
                Clinical Medical Profile
              </legend>

              <div className="row">
                <div className="col-md-6 form-group">
                  <label>Blood Group</label>
                  <select
                    className="form-control"
                    value={formState.Medical?.blood_group || ""}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        Medical: {
                          ...formState.Medical,
                          blood_group: e.target.value,
                        },
                      })
                    }
                  >
                    <option value="">Select blood group...</option>
                    {BLOOD_GROUP_OPTIONS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6 form-group">
                  <label>Genotype</label>
                  <select
                    className="form-control"
                    value={formState.Medical?.genotype || ""}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        Medical: {
                          ...formState.Medical,
                          genotype: e.target.value,
                        },
                      })
                    }
                  >
                    <option value="">Select genotype...</option>
                    {GENOTYPE_OPTIONS.map((gt) => (
                      <option key={gt} value={gt}>
                        {gt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 form-group">
                  <label>Allergies</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Penicillin, Peanuts"
                    value={formState.Medical?.allergy || ""}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        Medical: {
                          ...formState.Medical,
                          allergy: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="col-md-6 form-group">
                  <label>Additional Clinical Notes</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Mobility, dietary or chronic notes"
                    value={formState.Medical?.others || ""}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        Medical: {
                          ...formState.Medical,
                          others: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </fieldset>
          ) : null}

          <ContactFieldset
            title="Next of Kin"
            value={formState.NextOfKin}
            required={drawerMode === "add"}
            onChange={(nextVal) =>
              setFormState({ ...formState, NextOfKin: nextVal })
            }
          />

          <ContactFieldset
            title="Emergency Contact"
            value={formState.EmergencyContact}
            required={drawerMode === "add" && isClient}
            onChange={(nextVal) =>
              setFormState({ ...formState, EmergencyContact: nextVal })
            }
          />

          <div className="form-group">
            <label>
              {drawerMode === "add"
                ? "Portal Password *"
                : "New Password (leave blank to keep current)"}
            </label>
            <input
              type="password"
              className="form-control"
              required={drawerMode === "add"}
              placeholder={drawerMode === "add" ? "Set initial password" : "Optional new password"}
              value={formState.password || ""}
              onChange={(e) =>
                setFormState({ ...formState, password: e.target.value })
              }
            />
          </div>

          {drawerMode === "edit" && Array.isArray(formState.Contracts) ? (
            <div
              style={{
                padding: "0.9rem 1rem",
                borderRadius: "12px",
                background: "var(--color-warm-sand)",
                marginBottom: "1rem",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#2C4A5E", marginBottom: "0.5rem" }}>
                Assigned Contracts ({formState.Contracts.length})
              </div>
              {formState.Contracts.length === 0 ? (
                <div style={{ fontSize: "0.84rem", color: "#52606D" }}>
                  No contracts assigned yet.
                </div>
              ) : (
                <div style={{ display: "grid", gap: "0.4rem" }}>
                  {formState.Contracts.map((c, idx) => {
                    const valid = isContractValid(c.start_date, c.end_date);
                    return (
                      <div
                        key={c._id || idx}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.5rem",
                          fontSize: "0.82rem",
                          background: "#FFFFFF",
                          padding: "0.45rem 0.7rem",
                          borderRadius: "8px",
                        }}
                      >
                        <span>
                          {formatDateShort(c.start_date)} –{" "}
                          {formatDateShort(c.end_date)}
                        </span>
                        <span
                          className={`aurelia-badge ${
                            valid ? "aurelia-badge--valid" : "aurelia-badge--alert"
                          }`}
                        >
                          {valid ? "Valid" : "Expired"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", paddingTop: "0.5rem" }}>
            <button
              type="button"
              className="btn btn-secondary btn-round"
              onClick={() => setDrawerOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-round"
              disabled={submitting}
            >
              {submitting
                ? "Saving..."
                : drawerMode === "add"
                  ? addButtonLabel
                  : "Save Changes"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
