import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Modal from "react-modal";
import { useReactToPrint } from "react-to-print";
import apiClient from "services/apiClient";
import SlideOverDrawer from "components/ui/SlideOverDrawer";
import StatusAlert from "components/ui/StatusAlert";
import {
  formatCurrency,
  formatDateShort,
  normalizeEmail,
} from "utils/ecmsHelpers";
import {
  MdAdd,
  MdEdit,
  MdPrint,
  MdReceiptLong,
  MdSearch,
  MdVisibility,
  MdPersonSearch,
  MdClose,
  MdVerifiedUser,
} from "react-icons/md";

const previewModalStyles = {
  overlay: {
    backgroundColor: "rgba(31, 41, 51, 0.6)",
    backdropFilter: "blur(6px)",
    zIndex: 100,
  },
  content: {
    top: "50%",
    left: "50%",
    right: "auto",
    bottom: "auto",
    transform: "translate(-50%, -50%)",
    borderRadius: "18px",
    border: "1px solid rgba(44, 74, 94, 0.2)",
    background: "#FFFFFF",
    padding: "1.75rem",
    maxWidth: "680px",
    width: "92%",
    maxHeight: "90vh",
    overflowY: "auto",
    boxShadow: "0 25px 50px -15px rgba(31, 41, 51, 0.3)",
  },
};

function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [alert, setAlert] = useState({ type: "", message: "" });

  // Create / Edit drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState("add"); // "add" | "edit"
  const [formState, setFormState] = useState({
    _id: "",
    email: "",
    amount: "",
    description: "",
  });
  const [recipientUser, setRecipientUser] = useState(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Printable preview modal
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const printRef = useRef(null);

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: previewInvoice
      ? `Aurelia-Invoice-${previewInvoice._id?.slice(-6) || "statement"}`
      : "Aurelia-Invoice",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, usersRes] = await Promise.all([
        apiClient.get("/api/invoice/show_invoices"),
        apiClient.get("/api/user/show_all_users"),
      ]);

      if (invRes.data?.status) {
        const sorted = [...(invRes.data.data || [])].sort(
          (a, b) => new Date(b.date_created) - new Date(a.date_created),
        );
        setInvoices(sorted);
      } else {
        setAlert({ type: "error", message: "Unable to load invoices." });
      }

      if (usersRes.data?.status) {
        setUsersList(usersRes.data.data || []);
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "Failed to fetch billing data.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((inv) =>
      `${inv.email} ${inv.description} ${inv.amount}`
        .toLowerCase()
        .includes(q),
    );
  }, [invoices, search]);

  const totalAmount = useMemo(
    () =>
      filteredInvoices.reduce(
        (sum, inv) => sum + (Number(inv.amount) || 0),
        0,
      ),
    [filteredInvoices],
  );

  async function lookupRecipient(emailOverride) {
    const targetEmail = normalizeEmail(emailOverride || formState.email);
    if (!targetEmail) {
      setAlert({ type: "warning", message: "Enter an email to look up." });
      return;
    }
    setLookingUp(true);
    try {
      const res = await apiClient.get(
        `/api/user/show_user_by_email/${encodeURIComponent(targetEmail)}`,
      );
      if (res.data?.status && res.data.data) {
        setRecipientUser(res.data.data);
        setFormState((prev) => ({ ...prev, email: res.data.data.email }));
      } else {
        setRecipientUser(null);
        setAlert({ type: "error", message: "Recipient user not found." });
      }
    } catch (err) {
      setRecipientUser(null);
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "Recipient user not found.",
      });
    } finally {
      setLookingUp(false);
    }
  }

  function openAddDrawer() {
    setDrawerMode("add");
    setFormState({ _id: "", email: "", amount: "", description: "" });
    setRecipientUser(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(inv) {
    setDrawerMode("edit");
    setFormState({
      _id: inv._id,
      email: inv.email || "",
      amount: inv.amount ?? "",
      description: inv.description || "",
    });
    setRecipientUser(null);
    setDrawerOpen(true);
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const numericAmount = Number(formState.amount);
    if (!formState.email || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setAlert({
        type: "warning",
        message: "Please provide a valid recipient email and positive amount.",
      });
      return;
    }

    setSubmitting(true);
    try {
      if (drawerMode === "add") {
        const res = await apiClient.post("/api/invoice/add_invoice", {
          email: normalizeEmail(formState.email),
          amount: numericAmount,
          description: formState.description.trim(),
        });
        if (res.data?.status) {
          setAlert({
            type: "success",
            message: "Invoice created and issued successfully.",
          });
          setDrawerOpen(false);
          await loadData();
        } else {
          setAlert({
            type: "error",
            message: res.data?.reason || "Unable to create invoice.",
          });
        }
      } else {
        const res = await apiClient.patch("/api/invoice/update_invoice", {
          _id: formState._id,
          email: normalizeEmail(formState.email),
          amount: numericAmount,
          description: formState.description.trim(),
        });
        if (res.data?.status) {
          setAlert({
            type: "success",
            message: "Invoice updated successfully.",
          });
          setDrawerOpen(false);
          await loadData();
        } else {
          setAlert({
            type: "error",
            message: res.data?.error || "Unable to update invoice.",
          });
        }
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "Invoice operation failed.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
      {/* Header Summary Strip */}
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
            <MdReceiptLong size={14} aria-hidden="true" />
            Civic Billing &amp; Financial Transparency
          </span>
          <h2 style={{ margin: "0.25rem 0 0", fontSize: "1.45rem", color: "#2C4A5E" }}>
            Invoices &amp; Care Statements
          </h2>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap" }}>
          <div
            style={{
              padding: "0.45rem 0.95rem",
              borderRadius: "12px",
              background: "#EDF4F1",
              border: "1px solid #8FB3A5",
            }}
          >
            <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#3A5A4E" }}>
              Total Billed ({filteredInvoices.length} invoices)
            </div>
            <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#2C4A5E" }}>
              {formatCurrency(totalAmount)}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-round"
            style={{ background: "#5E8C7B", padding: "0.68rem 1.3rem" }}
            onClick={openAddDrawer}
          >
            <MdAdd size={20} aria-hidden="true" />
            <span>Issue Invoice</span>
          </button>
        </div>
      </div>

      <StatusAlert
        type={alert.type}
        message={alert.message}
        onDismiss={() => setAlert({ type: "", message: "" })}
      />

      {/* Search Bar */}
      <div className="card">
        <div className="card-body">
          <div style={{ position: "relative", maxWidth: "360px" }}>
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
              placeholder="Search invoices by email, description, amount..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Recipient Email</th>
                  <th>Date Issued</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "2rem" }}>
                      Loading invoices...
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{ textAlign: "center", padding: "2rem", color: "#52606D" }}
                    >
                      No invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr key={inv._id}>
                      <td style={{ fontWeight: 700, color: "#2C4A5E" }}>
                        {inv.email}
                      </td>
                      <td>{formatDateShort(inv.date_created)}</td>
                      <td style={{ maxWidth: "280px", color: "#52606D" }}>
                        {inv.description || "Care service billing statement"}
                      </td>
                      <td style={{ fontWeight: 700, color: "#5E8C7B" }}>
                        {formatCurrency(inv.amount)}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem" }}
                            onClick={() => setPreviewInvoice(inv)}
                          >
                            <MdVisibility size={15} aria-hidden="true" />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem" }}
                            onClick={() => openEditDrawer(inv)}
                          >
                            <MdEdit size={15} aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create / Edit Invoice Drawer */}
      <SlideOverDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerMode === "add" ? "Issue New Invoice" : "Edit Invoice"}
        subtitle={
          drawerMode === "add"
            ? "Create an itemized civic care or caregiver statement."
            : `Updating invoice ${formState._id?.slice(-6)}`
        }
      >
        <form onSubmit={handleFormSubmit}>
          {drawerMode === "add" ? (
            <div className="form-group">
              <label>Quick Select Member</label>
              <select
                className="form-control"
                value={formState.email}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormState({ ...formState, email: val });
                  if (val) lookupRecipient(val);
                }}
              >
                <option value="">Choose user from directory...</option>
                {usersList.map((u) => (
                  <option key={u._id} value={u.email}>
                    {u.first_name} {u.last_name} ({u.role}) — {u.email}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="form-group">
            <label>Recipient Email *</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                type="email"
                className="form-control"
                required
                placeholder="resident@aureliaciviccare.org"
                value={formState.email}
                onChange={(e) =>
                  setFormState({ ...formState, email: e.target.value })
                }
              />
              <button
                type="button"
                className="btn btn-secondary"
                disabled={lookingUp}
                onClick={() => lookupRecipient()}
              >
                <MdPersonSearch size={18} aria-hidden="true" />
                <span>Verify</span>
              </button>
            </div>
          </div>

          {recipientUser ? (
            <div
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "10px",
                background: "#EDF4F1",
                border: "1px solid #8FB3A5",
                marginBottom: "1rem",
                fontSize: "0.86rem",
                color: "#2C4A5E",
              }}
            >
              Verified recipient:{" "}
              <strong>
                {recipientUser.first_name} {recipientUser.last_name}
              </strong>{" "}
              ({recipientUser.role})
            </div>
          ) : null}

          <div className="form-group">
            <label>Amount (USD) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="form-control"
              required
              placeholder="0.00"
              value={formState.amount}
              onChange={(e) =>
                setFormState({ ...formState, amount: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label>Description / Service Notes</label>
            <textarea
              rows={4}
              className="form-control"
              placeholder="Monthly residential care plan, nursing support, etc."
              value={formState.description}
              onChange={(e) =>
                setFormState({ ...formState, description: e.target.value })
              }
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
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
                  ? "Send Invoice"
                  : "Update Invoice"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Printable Futuristic Invoice Preview Modal */}
      <Modal
        isOpen={Boolean(previewInvoice)}
        onRequestClose={() => setPreviewInvoice(null)}
        style={previewModalStyles}
        contentLabel="Invoice Preview"
      >
        {previewInvoice ? (
          <div>
            <div
              className="aurelia-no-print"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1rem",
              }}
            >
              <span className="aurelia-sdg-pill">
                <MdVerifiedUser size={14} aria-hidden="true" />
                Official Aurelia Statement
              </span>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="btn btn-primary btn-round"
                  style={{ padding: "0.45rem 1rem" }}
                  onClick={handlePrint}
                >
                  <MdPrint size={17} aria-hidden="true" />
                  <span>Print / PDF</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: "0.45rem" }}
                  onClick={() => setPreviewInvoice(null)}
                  aria-label="Close invoice preview"
                >
                  <MdClose size={19} />
                </button>
              </div>
            </div>

            <div
              ref={printRef}
              style={{
                padding: "1.75rem",
                borderRadius: "14px",
                border: "1px solid rgba(44, 74, 94, 0.2)",
                background: "#F9F7F4",
                color: "#1F2933",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: "1rem",
                  paddingBottom: "1.25rem",
                  borderBottom: "2px solid #4A7C9B",
                  marginBottom: "1.25rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div className="aurelia-brand-mark" aria-hidden="true">
                    A
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.25rem", color: "#2C4A5E" }}>
                      Aurelia Civic Care
                    </h3>
                    <div style={{ fontSize: "0.78rem", color: "#52606D" }}>
                      UNESCO-Aligned Civic Senior Care &amp; Social Resilience Platform
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: "#52606D",
                      textTransform: "uppercase",
                    }}
                  >
                    Invoice Reference
                  </div>
                  <div style={{ fontWeight: 800, color: "#2C4A5E" }}>
                    #{previewInvoice._id?.slice(-8).toUpperCase()}
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "#52606D" }}>
                    Issued {formatDateShort(previewInvoice.date_created)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#FFFFFF",
                  padding: "1.15rem",
                  borderRadius: "12px",
                  border: "1px solid rgba(44, 74, 94, 0.14)",
                  marginBottom: "1.25rem",
                }}
              >
                <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#52606D", textTransform: "uppercase" }}>
                  Billed To
                </div>
                <div style={{ fontSize: "1.05rem", fontWeight: 700, color: "#2C4A5E", marginTop: "0.2rem" }}>
                  {previewInvoice.email}
                </div>
              </div>

              <table className="table" style={{ background: "#FFFFFF", borderRadius: "10px", overflow: "hidden" }}>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      {previewInvoice.description ||
                        "Civic Senior Care & Wellness Services"}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 800, color: "#5E8C7B" }}>
                      {formatCurrency(previewInvoice.amount)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div
                style={{
                  marginTop: "1.25rem",
                  paddingTop: "1rem",
                  borderTop: "1px solid rgba(44, 74, 94, 0.14)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.8rem",
                  color: "#52606D",
                }}
              >
                <span>UN SDG 3 &amp; SDG 10 Civic Accountability Record</span>
                <strong style={{ fontSize: "1.1rem", color: "#2C4A5E" }}>
                  Total: {formatCurrency(previewInvoice.amount)}
                </strong>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default Invoices;
