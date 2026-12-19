import React from "react";
import Contracts from "views/client/Contract";
import Dashboard from "views/client/Dashboard.js";
import Invoice from "views/client/Invoice.js";
import UserPage from "views/client/User.js";
import { MdDashboard } from "react-icons/md";
import { FaFileInvoice, FaFileContract, FaUserCircle } from "react-icons/fa";

const routes = [
  {
    path: "/dashboard",
    name: "Dashboard",
    icon_comp: <MdDashboard size={20} />,
    component: Dashboard,
    layout: "/client",
  },
  {
    path: "/invoices",
    name: "Invoices",
    icon_comp: <FaFileInvoice size={18} />,
    component: Invoice,
    layout: "/client",
  },
  {
    path: "/contracts",
    name: "Contracts",
    icon_comp: <FaFileContract size={18} />,
    component: Contracts,
    layout: "/client",
  },
  {
    path: "/user-page",
    name: "User Profile",
    icon_comp: <FaUserCircle size={19} />,
    component: UserPage,
    layout: "/client",
  },
];

export default routes;
