import React, { useState, useEffect } from "react";
import apiClient from "services/apiClient";
import { useAuth } from "contexts/AuthContext";
import PageBanner from "components/ui/PageBanner";
import StatusAlert from "components/ui/StatusAlert";
import ContactFieldset from "components/domain/ContactFieldset";
import {
  getAgeFromDob,
  getStatusBadgeVariant,
  hasAnyContactField,
  isContactComplete,
  sanitizeUserUpdatePayload,
} from "utils/ecmsHelpers";
import { MdSave } from "react-icons/md";

function CaregiverProfile() {
  const { userDetail, getLoggedIn } = useAuth();
  const [profile, setProfile] = useState({
    ...userDetail,
    password: "",
    NextOfKin: userDetail?.NextOfKin || {},
    EmergencyContact: userDetail?.EmergencyContact || {},
  });
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ type: "", message: "" });

  useEffect(() => {
    setProfile({
      ...userDetail,
      password: "",
      NextOfKin: userDetail?.NextOfKin || {},
      EmergencyContact: userDetail?.EmergencyContact || {},
    });
  }, [userDetail]);

  async function handleUpdateProfile(e) {
    e.preventDefault();

    if (
      hasAnyContactField(profile.NextOfKin) &&
      !isContactComplete(profile.NextOfKin)
    ) {
      setAlert({
        type: "warning",
        message:
          "Please fill in all Next of Kin fields (Name, Phone, Address, Relationship) or clear them.",
      });
      return;
    }

    if (
      hasAnyContactField(profile.EmergencyContact) &&
      !isContactComplete(profile.EmergencyContact)
    ) {
      setAlert({
        type: "warning",
        message:
          "Please fill in all Emergency Contact fields (Name, Phone, Address, Relationship) or clear them.",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = sanitizeUserUpdatePayload(profile);
      const res = await apiClient.patch(
        `/api/user/update_user/${userDetail._id}`,
        payload,
      );
      if (res.data?.status) {
        await getLoggedIn();
        setAlert({
          type: "success",
          message: "Your caregiver profile has been updated.",
        });
      } else {
        setAlert({
          type: "error",
          message: res.data?.error || "Unable to update profile.",
        });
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

  const age = getAgeFromDob(profile.dob);

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
      <PageBanner
        image="/assets/images/bg-profile.jpg"
        badge={`${profile.staff_type || "Permanent"} Caregiver`}
        title={`${profile.first_name || ""} ${profile.last_name || ""}`}
        subtitle={`${profile.email || ""} ${age ? `• ${age} years old` : ""}`}
        actions={
          <span
            className={`aurelia-badge ${getStatusBadgeVariant(
              profile.status || "active",
            )}`}
            style={{ textTransform: "capitalize", padding: "0.45rem 0.9rem" }}
          >
            {profile.status || "active"}
          </span>
        }
      />

      <StatusAlert
        type={alert.type}
        message={alert.message}
        onDismiss={() => setAlert({ type: "", message: "" })}
      />

      <div className="card">
        <div className="card-header">
          <h3 style={{ margin: 0, fontSize: "1.15rem" }}>
            Caregiver Profile &amp; Contact Settings
          </h3>
        </div>

        <div className="card-body">
          <form onSubmit={handleUpdateProfile}>
            <div className="row">
              <div className="col-md-6 form-group">
                <label>First Name *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={profile.first_name || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, first_name: e.target.value })
                  }
                />
              </div>
              <div className="col-md-6 form-group">
                <label>Last Name *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={profile.last_name || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, last_name: e.target.value })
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
                  value={profile.email || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, email: e.target.value })
                  }
                />
              </div>
              <div className="col-md-6 form-group">
                <label>Phone Number *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={profile.phone || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, phone: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="row">
              <div className="col-md-6 form-group">
                <label>Home Address *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={profile.address || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, address: e.target.value })
                  }
                />
              </div>
              <div className="col-md-6 form-group">
                <label>New Password (optional)</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Leave blank to keep current password"
                  value={profile.password || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, password: e.target.value })
                  }
                />
              </div>
            </div>

            <ContactFieldset
              title="Next of Kin"
              value={profile.NextOfKin}
              onChange={(nextVal) =>
                setProfile({ ...profile, NextOfKin: nextVal })
              }
            />

            <ContactFieldset
              title="Emergency Contact"
              value={profile.EmergencyContact}
              onChange={(nextVal) =>
                setProfile({ ...profile, EmergencyContact: nextVal })
              }
            />

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="submit"
                className="btn btn-primary btn-round"
                disabled={saving}
                style={{ padding: "0.7rem 1.5rem" }}
              >
                <MdSave size={18} aria-hidden="true" />
                <span>{saving ? "Saving..." : "Update Profile"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CaregiverProfile;
