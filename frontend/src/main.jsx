import React from "react";
import ReactDOM from "react-dom/client";
import Admin from "./Admin.jsx";
import App from "./App.jsx";
import "./styles.css";

const Page = window.location.pathname === "/admin" ? Admin : App;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>,
);
