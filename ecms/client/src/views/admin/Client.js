import React from "react";
import UserDirectory from "components/domain/UserDirectory";

function Clients() {
  return (
    <UserDirectory
      role="client"
      bannerImage="/assets/images/bg-clients.jpg"
      badgeText="UN SDG 3 & 10 • Resident & Family Care"
      title="Senior Client Directory"
      subtitle="Oversee senior resident profiles, clinical blood/genotype/allergy summaries, and family emergency contacts."
      addButtonLabel="Add Senior Client"
    />
  );
}

export default Clients;
