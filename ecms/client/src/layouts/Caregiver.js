import React from "react";
import PortalLayout from "components/layout/PortalLayout";
import caregiver_routes from "caregiver_routes.js";

function CaregiverLayout(props) {
  return (
    <PortalLayout
      {...props}
      routes={caregiver_routes}
      portalLabel="Caregiver Portal"
      roleBadge="Caregiver"
      defaultPath="/dashboard"
    />
  );
}

export default CaregiverLayout;
