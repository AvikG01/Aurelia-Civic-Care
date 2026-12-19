import React from "react";
import { RELATIONSHIP_OPTIONS } from "utils/ecmsHelpers";

export default function ContactFieldset({
  title,
  value = {},
  onChange,
  required = false,
}) {
  const updateField = (field, fieldValue) => {
    onChange({
      ...value,
      [field]: fieldValue,
    });
  };

  return (
    <fieldset
      style={{
        border: "1px solid var(--color-border-subtle)",
        borderRadius: "12px",
        padding: "1rem 1.15rem 0.5rem",
        marginBottom: "1.1rem",
        background: "rgba(255, 255, 255, 0.72)",
      }}
    >
      <legend
        style={{
          fontSize: "0.85rem",
          fontWeight: 700,
          color: "#2C4A5E",
          padding: "0 0.5rem",
          textTransform: "uppercase",
          letterSpacing: "0.03em",
        }}
      >
        {title}
      </legend>

      <div className="row">
        <div className="col-md-6 form-group">
          <label>Full Name</label>
          <input
            type="text"
            className="form-control"
            placeholder="Full name"
            required={required}
            value={value?.name || ""}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </div>

        <div className="col-md-6 form-group">
          <label>Phone Number</label>
          <input
            type="text"
            className="form-control"
            placeholder="Phone number"
            required={required}
            value={value?.phone || ""}
            onChange={(e) => updateField("phone", e.target.value)}
          />
        </div>
      </div>

      <div className="row">
        <div className="col-md-7 form-group">
          <label>Address</label>
          <input
            type="text"
            className="form-control"
            placeholder="Street address"
            required={required}
            value={value?.address || ""}
            onChange={(e) => updateField("address", e.target.value)}
          />
        </div>

        <div className="col-md-5 form-group">
          <label>Relationship</label>
          <select
            className="form-control"
            required={required}
            value={value?.relationship || ""}
            onChange={(e) => updateField("relationship", e.target.value)}
          >
            <option value="">Select relationship...</option>
            {RELATIONSHIP_OPTIONS.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </select>
        </div>
      </div>
    </fieldset>
  );
}
