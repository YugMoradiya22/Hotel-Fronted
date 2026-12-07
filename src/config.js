const isDevFrontend =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
  window.location.port === "3000";

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || (isDevFrontend ? "http://localhost:5000" : "");
