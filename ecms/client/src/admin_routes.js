import React from "react";
import Dashboard from "views/admin/Dashboard.js";
import CareGiver from "views/admin/CareGiver.js";
import Client from "views/admin/Client.js";
import Schedule from "views/admin/Schedule.js";
import Invoice from "views/admin/Invoice.js";
import Contract from "views/admin/Contract";
import UserPage from "views/admin/User.js";
import {
  MdDashboard,
  MdOutlineCalendarMonth,
  MdOutlinePeopleAlt,
} from "react-icons/md";
import {
  FaFileInvoice,
  FaFileContract,
  FaUserNurse,
  FaUserCircle,
} from "react-icons/fa";

const routes = [
  {
    path: "/dashboard",
    name: "Dashboard",
    icon_comp: <MdDashboard size={20} />,
    component: Dashboard,
    layout: "/admin",
  },
  {
    path: "/invoice",
    name: "Invoices",
    icon_comp: <FaFileInvoice size={18} />,
    component: Invoice,
    layout: "/admin",
  },
  {
    path: "/caregiver",
    name: "Caregivers",
    icon_comp: <FaUserNurse size={19} />,
    component: CareGiver,
    layout: "/admin",
  },
  {
    path: "/clients",
    name: "Clients",
    icon_comp: <MdOutlinePeopleAlt size={20} />,
    component: Client,
    layout: "/admin",
  },
  {
    path: "/contract",
    name: "Contracts",
    icon_comp: <FaFileContract size={18} />,
    component: Contract,
    layout: "/admin",
  },
  {
    path: "/schedule",
    name: "Schedules",
    icon_comp: <MdOutlineCalendarMonth size={20} />,
    component: Schedule,
    layout: "/admin",
  },
  {
    path: "/user-page",
    name: "User Profile",
    icon_comp: <FaUserCircle size={19} />,
    component: UserPage,
    layout: "/admin",
  },
];

export default routes;
