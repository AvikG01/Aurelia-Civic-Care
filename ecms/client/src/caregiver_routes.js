import React from "react";
import Contracts from "views/caregiver/Contract";
import Dashboard from "views/caregiver/Dashboard.js";
import Invoice from "views/caregiver/Invoice.js";
import UserPage from "views/caregiver/User.js";
import { MdDashboard } from "react-icons/md";
import { FaFileInvoice, FaFileContract, FaUserCircle } from "react-icons/fa";

const routes = [
  {
    path: "/dashboard",
    name: "Dashboard",
    icon_comp: <MdDashboard size={20} />,
    component: Dashboard,
    layout: "/caregiver",
  },
  {
    path: "/invoices",
    name: "Invoices",
    icon_comp: <FaFileInvoice size={18} />,
    component: Invoice,
    layout: "/caregiver",
  },
  {
    path: "/contracts",
    name: "Contracts",
    icon_comp: <FaFileContract size={18} />,
    component: Contracts,
    layout: "/caregiver",
  },
  {
    path: "/user-page",
    name: "User Profile",
    icon_comp: <FaUserCircle size={19} />,
    component: UserPage,
    layout: "/caregiver",
  },
];

export default routes;
