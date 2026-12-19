import React, { useState, useEffect } from "react";
import apiClient from "services/apiClient";
import { useAuth } from "contexts/AuthContext";
import PageBanner from "components/ui/PageBanner";
import SlideOverDrawer from "components/ui/SlideOverDrawer";
import StatusAlert from "components/ui/StatusAlert";
import ContactFieldset from "components/domain/ContactFieldset";
import {
  formatDateShort,
  getAgeFromDob,
  getStatusBadgeVariant,
  hasAnyContactField,
  isContactComplete,
  sanitizeUserUpdatePayload,
} from "utils/ecmsHelpers";
import {
  MdContactPhone,
  MdEdit,
  MdFamilyRestroom,
  MdMedicalServices,
  MdPerson,
  MdSave,
} from "react-icons/md";

function InfoRow({ label, value }) {
  return (
    <div style={{ marginBottom: "0.75rem" }}>
      <div
        style={{
          fontSize: "0.78rem",
          fontWeight: 700,
          color: "#52606D",
          textTransform: "uppercase",
          letterSpacing: "0.03em",
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: "1rem", fontWeight: 600, color: "#1F2933", marginTop: "0.15rem" }}>
        {value || "Not provided"}
      </div>
    </div>
  );
}

function ClientProfile() {
  const { userDetail, getLoggedIn } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [formState, setFormState] = useState({
    ...userDetail,
    NextOfKin: userDetail?.NextOfKin || {},
    EmergencyContact: userDetail?.EmergencyContact || {},
  });
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ type: "", message: "" });

  useEffect(() => {
    setFormState({
      ...userDetail,
      NextOfKin: userDetail?.NextOfKin || {},
      EmergencyContact: userDetail?.EmergencyContact || {},
    });
  }, [userDetail]);

  async function handleSaveContacts(e) {
    e.preventDefault();
    if (
      hasAnyContactField(formState.NextOfKin) &&
      !isContactComplete(formState.NextOfKin)
    ) {
      setAlert({
        type: "warning",
        message: "Please complete all Next of Kin fields or leave them blank.",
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
          "Please complete all Emergency Contact fields or leave them blank.",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = sanitizeUserUpdatePayload({
        phone: formState.phone,
        address: formState.address,
        NextOfKin: formState.NextOfKin,
        EmergencyContact: formState.EmergencyContact,
      });
      const res = await apiClient.patch(
        `/api/user/update_user/${userDetail._id}`,
        payload,
      );
      if (res.data?.status) {
        await getLoggedIn();
        setEditOpen(false);
        setAlert({
          type: "success",
          message: "Your contact details were updated.",
        });
      } else {
        setAlert({ type: "error", message: "Unable to update contact details." });
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "Error updating profile.",
      });
    } finally {
      setSaving(false);
    }
  }

  const age = getAgeFromDob(userDetail?.dob);

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
      <PageBanner
        image="/assets/images/bg-profile.jpg"
        badge="Senior Resident Profile"
        title={`${userDetail?.first_name || ""} ${userDetail?.last_name || ""}`}
        subtitle={`${userDetail?.email || ""} ${age ? `• ${age} years old` : ""}`}
        actions={
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
            <span
              className={`aurelia-badge ${getStatusBadgeVariant(
                userDetail?.status || "active",
              )}`}
              style={{ textTransform: "capitalize", padding: "0.45rem 0.9rem" }}
            >
              {userDetail?.status || "active"}
            </span>
            <button
              type="button"
              className="btn btn-primary btn-round"
              style={{ background: "#5E8C7B" }}
              onClick={() => setEditOpen(true)}
            >
              <MdEdit size={16} aria-hidden="true" />
              <span>Edit Contacts</span>
            </button>
          </div>
        }
      />

      <StatusAlert
        type={alert.type}
        message={alert.message}
        onDismiss={() => setAlert({ type: "", message: "" })}
      />

      <div className="aurelia-bento-grid">
        {/* Personal Info */}
        <div className="aurelia-bento-6">
          <div className="card" style={{ marginBottom: 0, height: "100%" }}>
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: "1.12rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <MdPerson size={20} style={{ color: "#4A7C9B" }} aria-hidden="true" />
                Personal Information
              </h3>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-6">
                  <InfoRow label="First Name" value={userDetail?.first_name} />
                </div>
                <div className="col-md-6">
                  <InfoRow label="Last Name" value={userDetail?.last_name} />
                </div>
                <div className="col-md-6">
                  <InfoRow label="Email" value={userDetail?.email} />
                </div>
                <div className="col-md-6">
                  <InfoRow label="Phone" value={userDetail?.phone} />
                </div>
                <div className="col-md-6">
                  <InfoRow
                    label="Date of Birth"
                    value={formatDateShort(userDetail?.dob)}
                  />
                </div>
                <div className="col-md-6">
                  <InfoRow label="Address" value={userDetail?.address} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Medical Details */}
        <div className="aurelia-bento-6">
          <div className="card" style={{ marginBottom: 0, height: "100%" }}>
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: "1.12rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <MdMedicalServices size={20} style={{ color: "#5E8C7B" }} aria-hidden="true" />
                Medical Profile
              </h3>
            </div>
            <div className="card-body">
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
                <span className="aurelia-medical-pill" style={{ fontSize: "0.86rem", padding: "0.3rem 0.75rem" }}>
                  Blood Group: {userDetail?.Medical?.blood_group || "Not set"}
                </span>
                <span className="aurelia-medical-pill" style={{ fontSize: "0.86rem", padding: "0.3rem 0.75rem" }}>
                  Genotype: {userDetail?.Medical?.genotype || "Not set"}
                </span>
              </div>
              <InfoRow
                label="Known Allergies"
                value={userDetail?.Medical?.allergy || "None recorded"}
              />
              <InfoRow
                label="Other Medical Information"
                value={userDetail?.Medical?.others || "No additional clinical notes"}
              />
            </div>
          </div>
        </div>

        {/* Next of Kin */}
        <div className="aurelia-bento-6">
          <div className="card" style={{ marginBottom: 0, height: "100%" }}>
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: "1.12rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <MdFamilyRestroom size={20} style={{ color: "#4A7C9B" }} aria-hidden="true" />
                Next of Kin
              </h3>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-6">
                  <InfoRow label="Name" value={userDetail?.NextOfKin?.name} />
                </div>
                <div className="col-md-6">
                  <InfoRow
                    label="Relationship"
                    value={userDetail?.NextOfKin?.relationship}
                  />
                </div>
                <div className="col-md-6">
                  <InfoRow label="Phone" value={userDetail?.NextOfKin?.phone} />
                </div>
                <div className="col-md-6">
                  <InfoRow
                    label="Address"
                    value={userDetail?.NextOfKin?.address}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="aurelia-bento-6">
          <div className="card" style={{ marginBottom: 0, height: "100%" }}>
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: "1.12rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <MdContactPhone size={20} style={{ color: "#C85A53" }} aria-hidden="true" />
                Emergency Contact
              </h3>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-6">
                  <InfoRow
                    label="Name"
                    value={userDetail?.EmergencyContact?.name}
                  />
                </div>
                <div className="col-md-6">
                  <InfoRow
                    label="Relationship"
                    value={userDetail?.EmergencyContact?.relationship}
                  />
                </div>
                <div className="col-md-6">
                  <InfoRow
                    label="Phone"
                    value={userDetail?.EmergencyContact?.phone}
                  />
                </div>
                <div className="col-md-6">
                  <InfoRow
                    label="Address"
                    value={userDetail?.EmergencyContact?.address}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Contacts Drawer */}
      <SlideOverDrawer
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Update Contact & Emergency Info"
        subtitle="Keep your phone, home address, and emergency contacts current."
      >
        <form onSubmit={handleSaveContacts}>
          <div className="row">
            <div className="col-md-6 form-group">
              <label>Phone Number *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formState.phone || ""}
                onChange={(e) =>
                  setFormState({ ...formState, phone: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 form-group">
              <label>Home Address *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formState.address || ""}
                onChange={(e) =>
                  setFormState({ ...formState, address: e.target.value })
                }
              />
            </div>
          </div>

          <ContactFieldset
            title="Next of Kin"
            value={formState.NextOfKin}
            onChange={(nextVal) =>
              setFormState({ ...formState, NextOfKin: nextVal })
            }
          />

          <ContactFieldset
            title="Emergency Contact"
            value={formState.EmergencyContact}
            onChange={(nextVal) =>
              setFormState({ ...formState, EmergencyContact: nextVal })
            }
          />

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button
              type="button"
              className="btn btn-secondary btn-round"
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-round"
              disabled={saving}
            >
              <MdSave size={17} aria-hidden="true" />
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}

export default ClientProfile;
