import React from "react";
import PersonalInvoicesView from "components/domain/PersonalInvoicesView";

function Invoices() {
  return (
    <PersonalInvoicesView
      title="Caregiver Payment Statements"
      subtitle="Search, export, and print your Aurelia Civic Care invoice statements."
    />
  );
}

export default Invoices;
