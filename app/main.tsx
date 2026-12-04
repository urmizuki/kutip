import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import Landing from "./landing/Landing";

// "/" is the landing page; every other path (e.g. /app) is the Kutip app.
const isLanding = window.location.pathname === "/";

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isLanding ? <Landing /> : <App />}</StrictMode>
);
