import React from "react";
import ReactDOM from "react-dom";
import Modal from "react-modal";
import App from "./App";
import AuthContext from "./contexts/AuthContext";
import AccessibilityProvider from "./contexts/AccessibilityContext";
import "./styles/design-system.css";

Modal.setAppElement("#root");

ReactDOM.render(
  <React.StrictMode>
    <AccessibilityProvider>
      <AuthContext>
        <App />
      </AuthContext>
    </AccessibilityProvider>
  </React.StrictMode>,
  document.getElementById("root"),
);
