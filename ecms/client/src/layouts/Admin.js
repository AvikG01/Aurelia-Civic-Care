import React from "react";
import PortalLayout from "components/layout/PortalLayout";
import admin_routes from "admin_routes.js";

function AdminLayout(props) {
  return (
    <PortalLayout
      {...props}
      routes={admin_routes}
      portalLabel="Civic Coordinator"
      roleBadge="Admin"
      defaultPath="/dashboard"
    />
  );
}

export default AdminLayout;
