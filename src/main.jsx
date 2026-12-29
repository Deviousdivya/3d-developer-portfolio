import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./v3.css";
import "./v4.css";
import "./v5.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
