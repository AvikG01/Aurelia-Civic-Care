import React from "react";
import UserDirectory from "components/domain/UserDirectory";

function CareGivers() {
  return (
    <UserDirectory
      role="caregiver"
      bannerImage="/assets/images/bg-caregivers.jpg"
      badgeText="UN SDG 3 • Certified Care Workforce"
      title="Caregiver Hub"
      subtitle="Manage certified caregivers, Next of Kin records, staff classifications, and active rotation status."
      addButtonLabel="Add Caregiver"
    />
  );
}

export default CareGivers;
