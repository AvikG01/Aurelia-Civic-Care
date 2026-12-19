import React from "react";
import PersonalInvoicesView from "components/domain/PersonalInvoicesView";

function Invoices() {
  return (
    <PersonalInvoicesView
      title="My Billing & Care Invoices"
      subtitle="Review, download, or print itemized care billing statements."
    />
  );
}

export default Invoices;
