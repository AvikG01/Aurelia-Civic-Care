import React, { useState } from "react";
import { Link, useLocation, useHistory } from "react-router-dom";
import Modal from "react-modal";
import { FaUserCircle } from "react-icons/fa";
import {
  MdMenu,
  MdLogout,
  MdClose,
  MdChevronLeft,
  MdChevronRight,
} from "react-icons/md";
import { useAuth } from "contexts/AuthContext";
import SeniorAccessibilityBar from "components/accessibility/SeniorAccessibilityBar";

const modalStyles = {
  overlay: {
    backgroundColor: "rgba(31, 41, 51, 0.55)",
    backdropFilter: "blur(6px)",
    zIndex: 100,
  },
  content: {
    top: "50%",
    left: "50%",
    right: "auto",
    bottom: "auto",
    transform: "translate(-50%, -50%)",
    borderRadius: "16px",
    border: "1px solid rgba(44, 74, 94, 0.18)",
    background: "#FFFFFF",
    padding: "1.5rem",
    maxWidth: "400px",
    width: "90%",
    boxShadow: "0 20px 45px -15px rgba(31, 41, 51, 0.25)",
  },
};

function Header({
  routes = [],
  roleBadge,
  isCollapsed = false,
  onToggleCollapse,
  onToggleSidebar,
}) {
  const [modalIsOpen, setIsModalOpen] = useState(false);
  const location = useLocation();
  const history = useHistory();
  const { userDetail, logout } = useAuth();

  const getBrand = () => {
    const matched = routes.find(
      (prop) => location.pathname.indexOf(prop.layout + prop.path) !== -1,
    );
    return matched ? matched.name : "Aurelia Civic Care";
  };

  const displayName = [userDetail?.first_name, userDetail?.last_name]
    .filter(Boolean)
    .join(" ") || "Account";

  const resolvedRoleBadge =
    roleBadge ||
    (userDetail?.role
      ? userDetail.role.charAt(0).toUpperCase() + userDetail.role.slice(1)
      : "Member");

  const profilePath = userDetail?.role
    ? `/${userDetail.role}/user-page`
    : "/login";

  function handleLogout() {
    setIsModalOpen(false);
    logout();
    history.replace("/");
  }

  return (
    <header className="aurelia-topbar">
      <div className="aurelia-topbar-left">
        <button
          type="button"
          className="aurelia-mobile-toggle"
          onClick={onToggleSidebar}
          aria-label="Open navigation menu"
        >
          <MdMenu size={22} />
        </button>

        {onToggleCollapse ? (
          <button
            type="button"
            className="aurelia-collapse-toggle"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={isCollapsed}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <MdChevronRight size={20} />
            ) : (
              <MdChevronLeft size={20} />
            )}
          </button>
        ) : null}

        <h1 className="aurelia-topbar-title">{getBrand()}</h1>
      </div>

      <div className="aurelia-topbar-right">
        <SeniorAccessibilityBar />

        <Link
          to={profilePath}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.3rem 0.75rem",
            borderRadius: "9999px",
            background: "var(--color-blue-mist)",
            color: "var(--color-blue-deep)",
            fontWeight: 600,
            fontSize: "0.86rem",
            textDecoration: "none",
          }}
        >
          <FaUserCircle size={19} aria-hidden="true" />
          <span>{displayName}</span>
          <span className="aurelia-role-badge">{resolvedRoleBadge}</span>
        </Link>

        <button
          type="button"
          className="btn btn-secondary"
          style={{ padding: "0.4rem 0.85rem", borderRadius: "9999px" }}
          onClick={() => setIsModalOpen(true)}
        >
          <MdLogout size={17} aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>

      <Modal
        isOpen={modalIsOpen}
        onRequestClose={() => setIsModalOpen(false)}
        style={modalStyles}
        contentLabel="Confirm Logout"
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "0.75rem",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "1.15rem", color: "#2C4A5E" }}>
            Sign out of Aurelia Civic Care?
          </h3>
          <button
            type="button"
            onClick={() => setIsModalOpen(false)}
            aria-label="Close modal"
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "#52606D",
            }}
          >
            <MdClose size={22} />
          </button>
        </div>
        <p style={{ color: "#52606D", fontSize: "0.92rem", marginBottom: "1.25rem" }}>
          Your accessibility preferences will remain saved for your next visit.
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
          <button
            type="button"
            className="btn btn-secondary btn-round"
            onClick={() => setIsModalOpen(false)}
          >
            Stay Signed In
          </button>
          <button
            type="button"
            className="btn btn-danger btn-round"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </Modal>
    </header>
  );
}

export default Header;
