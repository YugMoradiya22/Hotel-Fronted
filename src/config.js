const LIVE_BACKEND_URL = "https://royalpark-hotel-backend.onrender.com";

const isLocalhost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

const isSameOriginAsBackend =
  typeof window !== "undefined" &&
  window.location.origin === LIVE_BACKEND_URL;

const envApiUrl = (process.env.REACT_APP_API_URL || "").trim().replace(/\/+$/, "");

export const API_BASE_URL =
  envApiUrl ||
  (isSameOriginAsBackend
    ? ""
    : isLocalhost && window.location.port === "5000"
    ? ""
    : LIVE_BACKEND_URL);
