const isDevFrontend =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
  window.location.port === "3000";

const configuredApiUrl = (process.env.REACT_APP_API_URL || "").trim().replace(/\/+$/, "");

export const API_BASE_URL =
  configuredApiUrl || (isDevFrontend ? "http://localhost:5000" : "");

// When no backend URL is configured for a deployed build, the site runs in
// demo mode: API calls are answered in the browser with sample data
// (see src/demoApi.js). Set REACT_APP_API_URL to use the real backend.
export const DEMO_MODE = !configuredApiUrl && !isDevFrontend;
