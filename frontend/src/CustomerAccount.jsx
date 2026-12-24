import { useEffect, useState } from "react";
import { ArrowRight, LogOut, X } from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const money = (value) => `$${Number(value || 0).toFixed(2)}`;

function CustomerAccount({ token, user, onAuth, onLogout, onClose, checkoutRequired = false }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    setLoading(true);
    fetch(`${API_BASE}/api/account/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 401) {
          onLogout();
          throw new Error("Your session expired. Please sign in again.");
        }
        if (!response.ok) throw new Error(result.message || "Could not load your orders.");
        return result;
      })
      .then((result) => {
        if (active) {
          setOrders(result.orders);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onLogout, token]);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const isRegister = mode === "register";
      const response = await fetch(`${API_BASE}/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(isRegister ? { name } : {}), email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not sign in.");
      setPassword("");
      onAuth(result.token, result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-ink/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
        className="relative max-h-[90vh] w-full max-w-[480px] overflow-y-auto rounded-lg bg-paper p-6 shadow-2xl sm:p-8"
      >
        <button onClick={onClose} aria-label="Close account" className="absolute right-5 top-5">
          <X size={19} />
        </button>
        {token ? (
          <>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-moss">Your EasyShop account</p>
            <h2 id="account-title" className="mt-1 font-display text-3xl">Hi, {user?.name || "there"}.</h2>
            <p className="mt-1 text-xs text-ink/50">{user?.email}</p>
            <div className="mt-6 flex items-center justify-between border-y border-black/10 py-3">
              <span className="text-xs font-medium">Your orders</span>
              <button onClick={onLogout} className="inline-flex items-center gap-1.5 text-[10px] text-ink/50 hover:text-ink">
                <LogOut size={13} /> Sign out
              </button>
            </div>
            {loading ? (
              <p className="py-8 text-center text-xs text-ink/50">Loading orders...</p>
            ) : orders.length ? (
              <div className="divide-y divide-black/[0.07]">
                {orders.map((order) => (
                  <article key={order._id} className="py-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-medium">Order #{order._id.slice(-6).toUpperCase()}</p>
                      <span className="rounded-full bg-sage px-2.5 py-1 text-[10px] capitalize text-moss">{order.status}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-ink/45">{new Date(order.createdAt).toLocaleDateString()}</p>
                    <p className="mt-2 text-[11px] text-ink/65">{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</p>
                    <p className="mt-2 text-xs font-medium">{money(order.total)}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-ink/50">No account orders yet. Orders placed while signed in will show here.</p>
            )}
          </>
        ) : (
          <>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-moss">A little more personal</p>
            <h2 id="account-title" className="mt-1 font-display text-3xl">{mode === "login" ? "Welcome back." : "Create your account."}</h2>
            <p className="mt-2 text-xs leading-5 text-ink/55">
              {checkoutRequired
                ? "Create an account or sign in before placing your order."
                : mode === "login"
                  ? "Sign in to see orders placed with your account."
                  : "Keep track of your EasyShop orders in one place."}
            </p>
            <form onSubmit={submit} className="mt-6 grid gap-3">
              {mode === "register" && (
                <label className="grid gap-1.5 text-[10px] font-medium text-ink/60">
                  Your name
                  <input required maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="rounded border border-black/10 bg-white px-3 py-3 text-xs text-ink outline-none focus:border-moss" />
                </label>
              )}
              <label className="grid gap-1.5 text-[10px] font-medium text-ink/60">
                Email address
                <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="rounded border border-black/10 bg-white px-3 py-3 text-xs text-ink outline-none focus:border-moss" />
              </label>
              <label className="grid gap-1.5 text-[10px] font-medium text-ink/60">
                Password
                <input required type="password" minLength={mode === "register" ? 12 : 1} maxLength={72} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="rounded border border-black/10 bg-white px-3 py-3 text-xs text-ink outline-none focus:border-moss" />
                {mode === "register" && <span className="font-normal text-ink/40">Use at least 12 characters.</span>}
              </label>
              {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>}
              <button disabled={submitting} className="mt-1 flex items-center justify-center gap-2 rounded-full bg-moss py-3.5 text-xs font-medium text-white hover:bg-ink disabled:opacity-60">
                {submitting ? "Please wait..." : <>{mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={14} /></>}
              </button>
            </form>
            <p className="mt-5 text-center text-[11px] text-ink/50">
              {mode === "login" ? "New to EasyShop?" : "Already have an account?"}{" "}
              <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} className="font-medium text-moss underline underline-offset-2">
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </>
        )}
      </section>
    </div>
  );
}

export default CustomerAccount;
