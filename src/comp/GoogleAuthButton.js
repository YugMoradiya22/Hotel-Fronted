import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = process.env.REACT_APP_API_URL || "http://localhost:5000";

function loadGsiScript() {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Sign-In script")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In script"));
    document.head.appendChild(script);
  });
}

export default function GoogleAuthButton({ onError, onLoadingChange, text = "continue_with" }) {
  const navigate = useNavigate();
  const buttonContainerRef = useRef(null);
  const onErrorRef = useRef(onError);
  const onLoadingRef = useRef(onLoadingChange);
  onErrorRef.current = onError;
  onLoadingRef.current = onLoadingChange;

  const [clientId, setClientId] = useState(
    (process.env.REACT_APP_GOOGLE_CLIENT_ID || "").trim()
  );
  const [sdkReady, setSdkReady] = useState(false);

  // Fetch clientId from backend/.env if not defined in frontend env
  useEffect(() => {
    if (clientId) return;
    let active = true;
    fetch(`${API}/api/auth/google/config`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.clientId) {
          setClientId(data.clientId.trim());
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId || !buttonContainerRef.current) return;
    let cancelled = false;

    const handleCredentialResponse = async (response) => {
      if (!response?.credential) {
        onErrorRef.current?.("Google Sign-In did not return a credential.");
        return;
      }
      onErrorRef.current?.(null);
      onLoadingRef.current?.(true);
      try {
        const res = await fetch(`${API}/api/auth/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ credential: response.credential })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || "Google sign-in failed");
        }

        localStorage.setItem("token", data.token);
        if (data.user) {
          localStorage.setItem("user", JSON.stringify(data.user));
        }

        if (data.user?.role === "admin") {
          navigate("/admin");
        } else if (data.user?.role === "staff") {
          navigate("/staff");
        } else {
          navigate("/");
        }
      } catch (err) {
        onErrorRef.current?.(err.message || "Google sign-in failed");
      } finally {
        onLoadingRef.current?.(false);
      }
    };

    loadGsiScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id || !buttonContainerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse
        });
        buttonContainerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(buttonContainerRef.current, {
          theme: "outline",
          size: "large",
          width: buttonContainerRef.current.offsetWidth || 360,
          text,
          shape: "rectangular"
        });
        setSdkReady(true);
      })
      .catch(() => {
        if (!cancelled) setSdkReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, navigate, text]);

  const handleFallbackClick = () => {
    if (!clientId) {
      onError?.(
        "Google Sign-In needs your Google OAuth Client ID: add GOOGLE_CLIENT_ID in backend/.env (or REACT_APP_GOOGLE_CLIENT_ID in frontend/.env) and restart the server."
      );
      return;
    }
    onError?.("Google Sign-In could not load. Please check your internet connection or Client ID configuration.");
  };

  return (
    <div className="mt-4">
      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-slate-200" />
        <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">or</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>

      {clientId ? (
        <div ref={buttonContainerRef} className="w-full flex justify-center min-h-[44px]" />
      ) : null}

      {(!clientId || !sdkReady) && (
        <button
          type="button"
          onClick={handleFallbackClick}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors shadow-sm cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>
      )}
    </div>
  );
}
