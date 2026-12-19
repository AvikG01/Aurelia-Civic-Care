import React from "react";
import PortalLayout from "components/layout/PortalLayout";
import client_routes from "client_routes.js";

function ClientLayout(props) {
  return (
    <PortalLayout
      {...props}
      routes={client_routes}
      portalLabel="Resident & Family"
      roleBadge="Client"
      defaultPath="/dashboard"
    />
  );
}

export default ClientLayout;
