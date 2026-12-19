import React, { useState, useEffect, useMemo, useRef } from "react";
import Modal from "react-modal";
import { useReactToPrint } from "react-to-print";
import apiClient from "services/apiClient";
import { useAuth } from "contexts/AuthContext";
import StatusAlert from "components/ui/StatusAlert";
import { formatCurrency, formatDateShort } from "utils/ecmsHelpers";
import {
  MdClose,
  MdDownload,
  MdPrint,
  MdReceiptLong,
  MdSearch,
  MdVerifiedUser,
  MdVisibility,
} from "react-icons/md";

const modalStyles = {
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

export default function PersonalInvoicesView({
  title = "My Invoices",
  subtitle = "View, search, and print or download your statements.",
}) {
  const { userDetail } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const printRef = useRef(null);

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: previewInvoice
      ? `Aurelia-Invoice-${previewInvoice._id?.slice(-6) || "statement"}`
      : "Aurelia-Invoice",
  });

  useEffect(() => {
    let mounted = true;
    async function fetchInvoices() {
      if (!userDetail?.email) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await apiClient.get(
          `/api/invoice/show_invoice/${encodeURIComponent(userDetail.email)}`,
        );
        if (!mounted) return;
        if (res.data?.status) {
          const sorted = [...(res.data.data || [])].sort(
            (a, b) => new Date(b.date_created) - new Date(a.date_created),
          );
          setInvoices(sorted);
        } else {
          setErrorMsg("Unable to load your invoices.");
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(
            err?.response?.data?.msg || "Error loading invoice records.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchInvoices();
    return () => {
      mounted = false;
    };
  }, [userDetail?.email]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((inv) =>
      `${inv.description} ${inv.amount} ${inv.date_created}`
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

  function handleDownloadCsv() {
    const headers = ["Invoice ID", "Email", "Date", "Amount", "Description"];
    const rows = filteredInvoices.map((inv) => [
      inv._id,
      inv.email,
      inv.date_created,
      inv.amount,
      `"${String(inv.description || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aurelia-civic-care-invoices.csv";
    a.click();
    URL.revokeObjectURL(url);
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
            <MdReceiptLong size={14} aria-hidden="true" />
            Financial Transparency
          </span>
          <h2 style={{ margin: "0.25rem 0 0", fontSize: "1.45rem", color: "#2C4A5E" }}>
            {title}
          </h2>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.9rem", color: "#52606D" }}>
            {subtitle}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <div
            style={{
              padding: "0.45rem 0.95rem",
              borderRadius: "12px",
              background: "#EDF4F1",
              border: "1px solid #8FB3A5",
            }}
          >
            <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#3A5A4E" }}>
              Total ({filteredInvoices.length} statements)
            </div>
            <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#2C4A5E" }}>
              {formatCurrency(totalAmount)}
            </div>
          </div>

          {filteredInvoices.length > 0 ? (
            <button
              type="button"
              className="btn btn-secondary btn-round"
              onClick={handleDownloadCsv}
            >
              <MdDownload size={18} aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          ) : null}
        </div>
      </div>

      <StatusAlert
        type="error"
        message={errorMsg}
        onDismiss={() => setErrorMsg("")}
      />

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
              placeholder="Search statements by description or amount..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Date Issued</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", padding: "2rem" }}>
                      Loading statements...
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{ textAlign: "center", padding: "2rem", color: "#52606D" }}
                    >
                      No invoice statements found for your account.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr key={inv._id}>
                      <td style={{ fontWeight: 600 }}>
                        {formatDateShort(inv.date_created)}
                      </td>
                      <td style={{ color: "#52606D" }}>
                        {inv.description || "Aurelia Civic Care Statement"}
                      </td>
                      <td style={{ fontWeight: 800, color: "#5E8C7B" }}>
                        {formatCurrency(inv.amount)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: "0.38rem 0.85rem", fontSize: "0.82rem" }}
                          onClick={() => setPreviewInvoice(inv)}
                        >
                          <MdVisibility size={15} aria-hidden="true" />
                          <span>View / Print</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(previewInvoice)}
        onRequestClose={() => setPreviewInvoice(null)}
        style={modalStyles}
        contentLabel="Printable Invoice Statement"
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
                Aurelia Civic Care Statement
              </span>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="btn btn-primary btn-round"
                  style={{ padding: "0.45rem 1rem" }}
                  onClick={handlePrint}
                >
                  <MdPrint size={17} aria-hidden="true" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: "0.45rem" }}
                  onClick={() => setPreviewInvoice(null)}
                  aria-label="Close statement"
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
                  paddingBottom: "1.1rem",
                  borderBottom: "2px solid #4A7C9B",
                  marginBottom: "1.1rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div className="aurelia-brand-mark" aria-hidden="true">
                    A
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.2rem", color: "#2C4A5E" }}>
                      Aurelia Civic Care
                    </h3>
                    <div style={{ fontSize: "0.78rem", color: "#52606D" }}>
                      UNESCO-Aligned Civic Senior Care Platform
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#52606D" }}>
                    STATEMENT #{previewInvoice._id?.slice(-8).toUpperCase()}
                  </div>
                  <div style={{ fontSize: "0.85rem", color: "#2C4A5E", fontWeight: 600 }}>
                    {formatDateShort(previewInvoice.date_created)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#FFFFFF",
                  padding: "1rem",
                  borderRadius: "10px",
                  border: "1px solid rgba(44, 74, 94, 0.14)",
                  marginBottom: "1rem",
                }}
              >
                <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "#52606D" }}>
                  ACCOUNT HOLDER
                </div>
                <div style={{ fontWeight: 700, color: "#2C4A5E", marginTop: "0.2rem" }}>
                  {userDetail?.first_name} {userDetail?.last_name} ({previewInvoice.email})
                </div>
              </div>

              <table className="table" style={{ background: "#FFFFFF" }}>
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
                        "Civic Senior Care Statement"}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 800, color: "#5E8C7B" }}>
                      {formatCurrency(previewInvoice.amount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
