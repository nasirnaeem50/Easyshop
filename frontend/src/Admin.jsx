import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Boxes,
  CircleDollarSign,
  Clock3,
  LogOut,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const TOKEN_KEY = "easyshop-admin-token";
const money = (value) => `$${Number(value || 0).toFixed(2)}`;

function Admin() {
  const [email, setEmail] = useState("nasirnaeem50@gmail.com");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || "");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const signOut = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken("");
    setData(null);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (response.status === 401) {
        signOut();
        throw new Error("Your admin session expired. Please sign in again.");
      }
      if (!response.ok) throw new Error(result.message || "Could not load the dashboard.");
      setData(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [signOut, token]);

  useEffect(() => {
    if (token) loadDashboard();
  }, [loadDashboard, token]);

  async function signIn(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not sign in.");
      sessionStorage.setItem(TOKEN_KEY, result.token);
      setToken(result.token);
      setEmail(result.email);
      setPassword("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function updateOrderStatus(orderId, status) {
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (response.status === 401) {
        signOut();
        throw new Error("Your admin session expired. Please sign in again.");
      }
      if (!response.ok) throw new Error(result.message || "Could not update the order.");
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f6f3] text-ink">
      <header className="border-b border-black/[0.07] bg-white">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-moss text-white">
              <ShoppingBag size={15} />
            </span>
            EasyShop <span className="font-normal text-ink/40">/ Admin</span>
          </a>
          {token ? (
            <button onClick={signOut} className="inline-flex items-center gap-2 text-xs text-ink/60 hover:text-ink">
              <LogOut size={15} /> Sign out
            </button>
          ) : (
            <a href="/" className="inline-flex items-center gap-2 text-xs text-ink/60 hover:text-ink">
              <ArrowLeft size={15} /> Back to shop
            </a>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">
        {!token ? (
          <section className="mx-auto max-w-md rounded-xl border border-black/[0.06] bg-white p-7 shadow-soft sm:p-9">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-sage text-moss">
              <ShieldCheck size={21} />
            </span>
            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-moss">EasyShop management</p>
            <h1 className="mt-1 font-display text-3xl tracking-tight">Admin sign in</h1>
            <p className="mt-2 text-xs leading-5 text-ink/50">Sign in to review orders and inventory.</p>
            <form onSubmit={signIn} className="mt-6 grid gap-4">
              <label className="grid gap-1.5 text-xs font-medium text-ink/65">
                Email
                <input
                  required
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="rounded-md border border-black/10 px-3 py-3 text-sm text-ink outline-none focus:border-moss"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium text-ink/65">
                Password
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="rounded-md border border-black/10 px-3 py-3 text-sm text-ink outline-none focus:border-moss"
                />
              </label>
              {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
              <button disabled={submitting} className="mt-1 rounded-full bg-moss py-3 text-xs font-medium text-white hover:bg-ink disabled:opacity-60">
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>
          </section>
        ) : (
          <>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-moss">Store overview</p>
                <h1 className="mt-1 font-display text-4xl tracking-tight">Your dashboard</h1>
              </div>
              <p className="text-xs text-ink/45">Signed in as {email}</p>
            </div>

            {error && <p role="alert" className="mb-5 rounded-md bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
            {loading && !data ? (
              <p className="py-12 text-center text-sm text-ink/50">Loading your store data...</p>
            ) : data ? (
              <>
                <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard icon={Boxes} label="Products" value={data.stats.productCount} />
                  <StatCard icon={ShoppingBag} label="Total orders" value={data.stats.orderCount} />
                  <StatCard icon={Clock3} label="Awaiting processing" value={data.stats.placedCount} />
                  <StatCard icon={CircleDollarSign} label="Order revenue" value={money(data.stats.revenue)} />
                </section>

                <section className="mt-9 grid gap-8 xl:grid-cols-[1.4fr_0.8fr]">
                  <div className="overflow-hidden rounded-xl border border-black/[0.06] bg-white">
                    <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
                      <div>
                        <h2 className="text-sm font-semibold">Recent orders</h2>
                        <p className="mt-1 text-[11px] text-ink/45">Update the fulfillment status as orders move.</p>
                      </div>
                      <PackageCheck size={18} className="text-moss" />
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left text-xs">
                        <thead className="bg-[#fafaf8] text-[10px] uppercase tracking-wide text-ink/45">
                          <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">Status</th></tr>
                        </thead>
                        <tbody>
                          {data.orders.map((order) => (
                            <tr key={order._id} className="border-t border-black/[0.05]">
                              <td className="px-5 py-3.5"><span className="font-medium">#{order._id.slice(-6).toUpperCase()}</span><p className="mt-1 text-[10px] text-ink/40">{new Date(order.createdAt).toLocaleDateString()}</p></td>
                              <td className="px-5 py-3.5"><span className="font-medium">{order.customer.name}</span><p className="mt-1 text-[10px] text-ink/45">{order.customer.email}</p></td>
                              <td className="px-5 py-3.5 font-medium">{money(order.total)}</td>
                              <td className="px-5 py-3.5">
                                <select
                                  value={order.status}
                                  onChange={(event) => updateOrderStatus(order._id, event.target.value)}
                                  aria-label={`Update order ${order._id} status`}
                                  className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-[11px] capitalize outline-none focus:border-moss"
                                >
                                  {["placed", "processing", "shipped"].map((status) => <option key={status} value={status}>{status}</option>)}
                                </select>
                              </td>
                            </tr>
                          ))}
                          {!data.orders.length && <tr><td colSpan="4" className="px-5 py-10 text-center text-ink/45">No orders yet.</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-black/[0.06] bg-white">
                    <div className="border-b border-black/[0.06] px-5 py-4">
                      <h2 className="text-sm font-semibold">Inventory</h2>
                      <p className="mt-1 text-[11px] text-ink/45">Current catalog stock levels.</p>
                    </div>
                    <div className="divide-y divide-black/[0.05]">
                      {data.products.map((product) => (
                        <div key={product._id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                          <div className="min-w-0"><p className="truncate text-xs font-medium">{product.name}</p><p className="mt-1 text-[10px] text-ink/45">{product.category} · {money(product.price)}</p></div>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] ${product.stock <= 5 ? "bg-amber-50 text-amber-700" : "bg-sage text-moss"}`}>{product.stock} in stock</span>
                        </div>
                      ))}
                      {!data.products.length && <p className="px-5 py-10 text-center text-xs text-ink/45">No products in the database yet.</p>}
                    </div>
                  </div>
                </section>
              </>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <article className="rounded-xl border border-black/[0.06] bg-white p-5">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-sage text-moss"><Icon size={17} /></span>
      <p className="mt-4 text-xs text-ink/50">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
    </article>
  );
}

export default Admin;
