// Demo-mode API: answers /api/* requests in the browser when the site is
// deployed without REACT_APP_API_URL. Data is stored in localStorage, so it
// only lives in the visitor's own browser. Once REACT_APP_API_URL is set,
// this file is never activated and all requests go to the real backend.

const DEMO_PASSWORD = "demo1234";
const BUILT_IN_USERS = [
  { _id: "demo-admin", name: "Demo Admin", email: "admin@royalpark.demo", role: "admin", password: DEMO_PASSWORD },
  { _id: "demo-staff", name: "Demo Staff", email: "staff@royalpark.demo", role: "staff", password: DEMO_PASSWORD }
];

const read = (key) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });

const unavailable = () =>
  json({ success: false, message: "Demo mode: this action needs the live backend, which isn't connected yet." }, 503);

const publicUser = ({ password, ...u }) => u;
const allUsers = () => [...BUILT_IN_USERS, ...read("demo_users")];

async function parseBody(init) {
  if (!init || typeof init.body !== "string") return {};
  try {
    return JSON.parse(init.body);
  } catch {
    return {};
  }
}

async function handle(path, method, init) {
  const url = new URL(path, window.location.origin);
  const route = url.pathname;

  if (method === "POST" && route === "/api/auth/register") {
    const body = await parseBody(init);
    const email = (body.email || "").trim().toLowerCase();
    if (!email || !body.password) return json({ message: "Email and password are required" }, 400);
    if (allUsers().some((u) => u.email === email)) return json({ message: "An account with this email already exists" }, 400);
    const users = read("demo_users");
    users.push({
      _id: `demo-user-${Date.now()}`,
      name: body.name || "Guest",
      email,
      phone: body.phone || "",
      role: "user",
      isActive: true,
      createdAt: new Date().toISOString(),
      password: body.password
    });
    write("demo_users", users);
    return json({ success: true, message: "Registered" }, 201);
  }

  if (method === "POST" && route === "/api/auth/login") {
    const body = await parseBody(init);
    const email = (body.email || "").trim().toLowerCase();
    const user = allUsers().find((u) => u.email === email && u.password === body.password);
    if (!user) return json({ message: "Invalid email or password" }, 401);
    return json({ success: true, token: `demo-token-${user._id}`, user: publicUser(user) });
  }

  if (method === "POST" && route === "/api/contact") {
    const body = await parseBody(init);
    const messages = read("demo_messages");
    messages.unshift({ _id: `demo-msg-${Date.now()}`, ...body, createdAt: new Date().toISOString() });
    write("demo_messages", messages);
    return json({ success: true, message: "Message received" });
  }

  if (method === "POST" && route === "/api/subscribe") {
    const body = await parseBody(init);
    const email = (body.email || "").trim().toLowerCase();
    const subs = read("demo_subscribers");
    if (email && !subs.includes(email)) subs.push(email);
    write("demo_subscribers", subs);
    return json({ success: true, discountPercent: 10 });
  }

  if (method === "GET" && route === "/api/subscribe/check") {
    const email = (url.searchParams.get("email") || "").toLowerCase();
    const subscribed = read("demo_subscribers").includes(email);
    return json({ subscribed, discountPercent: subscribed ? 10 : 0 });
  }

  if (method === "POST" && route === "/api/bookings") {
    const body = await parseBody(init);
    return json({
      success: true,
      booking: { _id: `demo-booking-${Date.now()}`, totalAmount: body.totalAmount }
    }, 201);
  }

  if (method === "PUT" && /^\/api\/bookings\/[^/]+\/cancel$/.test(route)) {
    return json({ success: true });
  }

  if (method === "GET" && route === "/api/admin/users") {
    return json({ users: allUsers().map(publicUser) });
  }
  if (method === "GET" && route === "/api/admin/messages") {
    return json({ messages: read("demo_messages") });
  }
  if (method === "DELETE" && route.startsWith("/api/admin/messages/")) {
    const id = decodeURIComponent(route.split("/").pop());
    write("demo_messages", read("demo_messages").filter((m) => m._id !== id));
    return json({ success: true, message: "Message deleted" });
  }

  // Staff panel shows its built-in sample boards when these lists are empty.
  if (method === "GET" && route === "/api/staff/rooms") return json({ rooms: [] });
  if (method === "GET" && route === "/api/staff/arrivals") return json({ arrivals: [] });
  if (method === "GET" && route === "/api/staff/tasks") return json({ tasks: [] });

  // Everything else (room catalogue, stock, admin edits, uploads, Google sign-in)
  // reports "unavailable" so the pages fall back to their built-in sample data.
  return unavailable();
}

export function installDemoApi() {
  if (typeof window === "undefined" || window.__demoApiInstalled) return;
  window.__demoApiInstalled = true;
  const realFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const rawUrl = typeof input === "string" ? input : input?.url || "";
    let isApi = false;
    try {
      const u = new URL(rawUrl, window.location.origin);
      isApi = u.origin === window.location.origin && u.pathname.startsWith("/api/");
    } catch {
      isApi = false;
    }
    if (!isApi) return realFetch(input, init);
    const method = (init.method || (typeof input !== "string" && input?.method) || "GET").toUpperCase();
    return handle(rawUrl, method, init);
  };

  // Small, clearly labelled notice so visitors know data is sample data.
  const showBanner = () => {
    if (document.getElementById("demo-mode-banner")) return;
    const el = document.createElement("div");
    el.id = "demo-mode-banner";
    el.setAttribute("role", "status");
    el.textContent = "Demo mode — sample data only, the live backend isn't connected.";
    Object.assign(el.style, {
      position: "fixed", bottom: "12px", left: "12px", zIndex: "9999",
      background: "rgba(15,23,42,0.92)", color: "#fbbf24", font: "600 12px/1.4 system-ui, sans-serif",
      padding: "8px 12px", borderRadius: "999px", border: "1px solid rgba(251,191,36,0.4)",
      pointerEvents: "none", boxShadow: "0 4px 14px rgba(0,0,0,0.25)"
    });
    document.body.appendChild(el);
  };
  if (document.body) showBanner();
  else window.addEventListener("DOMContentLoaded", showBanner);
}
