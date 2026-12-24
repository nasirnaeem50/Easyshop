import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Boxes,
  CircleDollarSign,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  X,
} from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const TOKEN_KEY = "easyshop-admin-token";
const money = (value) => `$${Number(value || 0).toFixed(2)}`;
const emptyProduct = {
  name: "",
  category: "Home",
  price: "",
  previousPrice: "",
  image: "",
  badge: "",
  description: "",
  rating: "5",
  stock: "0",
};
const navItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ShoppingCart },
  { id: "products", label: "Products", icon: Package },
];

function Admin() {
  const [email, setEmail] = useState("nasirnaeem50@gmail.com");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || "");
  const [data, setData] = useState(null);
  const [activeView, setActiveView] = useState("overview");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [productSubmitting, setProductSubmitting] = useState(false);
  const [productNotice, setProductNotice] = useState("");
  const [productForm, setProductForm] = useState(emptyProduct);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return data?.orders || [];
    return (data?.orders || []).filter((order) =>
      `${order.customer.name} ${order.customer.email} ${order._id}`
        .toLowerCase()
        .includes(term),
    );
  }, [data, search]);

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return data?.products || [];
    return (data?.products || []).filter((product) =>
      `${product.name} ${product.category}`.toLowerCase().includes(term),
    );
  }, [data, search]);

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

  async function createProduct(event) {
    event.preventDefault();
    setProductSubmitting(true);
    setError("");
    setProductNotice("");
    try {
      const response = await fetch(`${API_BASE}/api/admin/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...productForm,
          price: Number(productForm.price),
          previousPrice: productForm.previousPrice === "" ? null : Number(productForm.previousPrice),
          rating: Number(productForm.rating),
          stock: Number(productForm.stock),
        }),
      });
      const result = await response.json();
      if (response.status === 401) {
        signOut();
        throw new Error("Your admin session expired. Please sign in again.");
      }
      if (!response.ok) throw new Error(result.message || "Could not add the product.");
      setProductForm(emptyProduct);
      setProductFormOpen(false);
      setProductNotice(`${result.product.name} was added to your catalog.`);
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setProductSubmitting(false);
    }
  }

  function selectView(view) {
    setActiveView(view);
    setSearch("");
    setMobileNavOpen(false);
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#f5f6f3] px-5 text-ink">
        <header className="mx-auto flex h-[72px] max-w-7xl items-center justify-between border-b border-black/[0.07]">
          <a href="/" className="flex items-center gap-2 text-sm font-semibold">
            <BrandMark />
            EasyShop <span className="font-normal text-ink/40">/ Admin</span>
          </a>
          <a href="/" className="inline-flex items-center gap-2 text-xs text-ink/60 hover:text-ink">
            <ArrowLeft size={15} /> Back to shop
          </a>
        </header>
        <main className="mx-auto grid min-h-[calc(100vh-73px)] max-w-7xl place-items-center py-10">
          <section className="w-full max-w-[420px] rounded-2xl border border-black/[0.06] bg-white p-7 shadow-[0_20px_70px_-45px_rgba(27,39,29,0.35)] sm:p-9">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-moss">
              <ShieldCheck size={22} />
            </span>
            <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-moss">
              EasyShop management
            </p>
            <h1 className="mt-1 font-display text-3xl tracking-tight">Welcome back</h1>
            <p className="mt-2 text-xs leading-5 text-ink/50">
              Sign in to manage your store, products, and orders.
            </p>
            <form onSubmit={signIn} className="mt-7 grid gap-4">
              <label className="grid gap-1.5 text-xs font-medium text-ink/65">
                Email
                <input
                  required
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="rounded-lg border border-black/10 bg-white px-3.5 py-3 text-sm text-ink outline-none transition focus:border-moss focus:ring-2 focus:ring-moss/10"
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
                  className="rounded-lg border border-black/10 bg-white px-3.5 py-3 text-sm text-ink outline-none transition focus:border-moss focus:ring-2 focus:ring-moss/10"
                />
              </label>
              {error && <ErrorBanner>{error}</ErrorBanner>}
              <button
                disabled={submitting}
                className="mt-1 rounded-full bg-moss py-3.5 text-xs font-semibold text-white transition hover:bg-ink disabled:cursor-wait disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Sign in to dashboard"}
              </button>
            </form>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f6f3] text-ink">
      <header className="sticky top-0 z-30 border-b border-black/[0.07] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="grid h-9 w-9 place-items-center rounded-lg border border-black/10 lg:hidden"
              aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
            >
              {mobileNavOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
            <a href="/" className="flex items-center gap-2 text-sm font-semibold">
              <BrandMark />
              EasyShop <span className="hidden font-normal text-ink/40 sm:inline">/ Store admin</span>
            </a>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href="/"
              className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-medium text-ink/55 transition hover:bg-sage hover:text-moss sm:inline-flex"
            >
              <Store size={14} /> View storefront <ArrowUpRight size={12} />
            </a>
            <span className="hidden h-7 w-px bg-black/10 sm:block" />
            <span className="hidden max-w-44 truncate text-[11px] text-ink/50 md:block">{email}</span>
            <button
              onClick={signOut}
              className="inline-flex items-center gap-2 rounded-full border border-black/10 px-3 py-2 text-[11px] font-medium text-ink/60 transition hover:border-black/20 hover:text-ink"
            >
              <LogOut size={14} /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside
          className={`${mobileNavOpen ? "block" : "hidden"} border-b border-black/[0.07] bg-white px-4 py-4 lg:sticky lg:top-[68px] lg:block lg:h-[calc(100vh-68px)] lg:border-b-0 lg:border-r lg:px-5 lg:py-7`}
        >
          <p className="mb-3 hidden px-3 text-[9px] font-semibold uppercase tracking-[0.17em] text-ink/35 lg:block">
            Store management
          </p>
          <nav aria-label="Dashboard navigation" className="grid grid-cols-3 gap-2 lg:grid-cols-1">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => selectView(id)}
                aria-current={activeView === id ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-medium transition ${
                  activeView === id
                    ? "bg-sage text-moss"
                    : "text-ink/55 hover:bg-[#f7f8f5] hover:text-ink"
                }`}
              >
                <Icon size={16} strokeWidth={1.8} />
                {label}
                {id === "orders" && data?.stats.placedCount > 0 && (
                  <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[9px] text-moss">
                    {data.stats.placedCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="mt-8 hidden rounded-xl bg-[#f7f8f5] p-4 lg:block">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-moss">
              <PackageCheck size={16} />
            </span>
            <p className="mt-3 text-[11px] font-semibold">Store status</p>
            <p className="mt-1 flex items-center gap-1.5 text-[10px] text-ink/50">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Your dashboard is up to date
            </p>
          </div>
          <a href="/" className="mt-7 hidden items-center gap-2 px-3 text-[11px] text-ink/45 transition hover:text-moss lg:flex">
            <ArrowLeft size={13} /> Back to storefront
          </a>
        </aside>

        <main className="min-w-0 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-9">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-moss">
                Store management
              </p>
              <h1 className="mt-1 font-display text-3xl tracking-tight sm:text-4xl">
                {activeView === "overview" ? "Good to see you." : activeView === "orders" ? "Orders" : "Products"}
              </h1>
              <p className="mt-1.5 text-xs text-ink/45">
                {activeView === "overview"
                  ? "Here’s what’s happening with your store."
                  : activeView === "orders"
                    ? "Review purchases and keep fulfillment moving."
                    : "Review your catalog and keep an eye on stock."}
              </p>
            </div>
            <button
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-2.5 text-[10px] font-medium text-ink/60 transition hover:border-black/20 hover:text-ink disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              {loading ? "Refreshing" : "Refresh"}
            </button>
          </div>

          {error && <ErrorBanner className="mb-5">{error}</ErrorBanner>}
          {loading && !data ? (
            <div className="grid min-h-64 place-items-center rounded-2xl border border-black/[0.06] bg-white text-sm text-ink/45">
              Loading your store data...
            </div>
          ) : data ? (
            <>
              {activeView === "overview" && (
                <>
                  <section className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                    <StatCard icon={Boxes} label="Products" value={data.stats.productCount} note="In your catalog" />
                    <StatCard icon={ShoppingBag} label="Total orders" value={data.stats.orderCount} note="All-time orders" />
                    <StatCard icon={Clock3} label="To fulfill" value={data.stats.placedCount} note="Awaiting processing" />
                    <StatCard icon={CircleDollarSign} label="Order revenue" value={money(data.stats.revenue)} note="All-time total" />
                  </section>
                  <div className="mt-7 grid gap-5 2xl:grid-cols-[1.35fr_0.85fr]">
                    <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
                      <SectionHeading
                        title="Recent orders"
                        description="Latest customer purchases"
                        action="All orders"
                        onAction={() => selectView("orders")}
                      />
                      <OrdersTable
                        orders={data.orders.slice(0, 5)}
                        onStatusChange={updateOrderStatus}
                        compact
                      />
                    </section>
                    <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
                      <SectionHeading
                        title="Stock watch"
                        description="Items with the fewest units"
                        action="All products"
                        onAction={() => selectView("products")}
                      />
                      <div className="divide-y divide-black/[0.05]">
                        {[...data.products]
                          .sort((a, b) => a.stock - b.stock)
                          .slice(0, 6)
                          .map((product) => (
                            <div key={product._id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium">{product.name}</p>
                                <p className="mt-1 text-[10px] text-ink/40">{product.category} · {money(product.price)}</p>
                              </div>
                              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-medium ${product.stock <= 5 ? "bg-amber-50 text-amber-700" : "bg-sage text-moss"}`}>
                                {product.stock} in stock
                              </span>
                            </div>
                          ))}
                        {!data.products.length && <EmptyState>No products to show yet.</EmptyState>}
                      </div>
                    </section>
                  </div>
                </>
              )}

              {activeView === "orders" && (
                <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
                  <SectionHeading title="All orders" description={`${data.orders.length} recent orders`} />
                  <div className="border-b border-black/[0.05] px-4 py-3 sm:px-5">
                    <SearchField value={search} onChange={setSearch} placeholder="Search customer or order..." />
                  </div>
                  <OrdersTable orders={visibleOrders} onStatusChange={updateOrderStatus} />
                </section>
              )}

              {activeView === "products" && (
                <>
                  {productNotice && (
                    <p role="status" className="mb-4 rounded-lg bg-sage px-4 py-3 text-xs text-moss">
                      {productNotice}
                    </p>
                  )}
                  {productFormOpen && (
                    <ProductForm
                      values={productForm}
                      onChange={(field, value) =>
                        setProductForm((current) => ({ ...current, [field]: value }))
                      }
                      onSubmit={createProduct}
                      onCancel={() => setProductFormOpen(false)}
                      submitting={productSubmitting}
                    />
                  )}
                  <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
                      <div>
                        <h2 className="text-sm font-semibold">Product catalog</h2>
                        <p className="mt-1 text-[10px] text-ink/40">{data.stats.productCount} products in your store</p>
                      </div>
                      <button
                        onClick={() => {
                          setProductFormOpen((open) => !open);
                          setProductNotice("");
                          setError("");
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-moss px-4 py-2.5 text-[10px] font-medium text-white transition hover:bg-ink"
                      >
                        {productFormOpen ? <X size={13} /> : <Plus size={13} />}
                        {productFormOpen ? "Close form" : "Add product"}
                      </button>
                    </div>
                    <div className="border-b border-black/[0.05] px-4 py-3 sm:px-5">
                      <SearchField value={search} onChange={setSearch} placeholder="Search product or category..." />
                    </div>
                    <ProductsTable products={visibleProducts} />
                  </section>
                </>
              )}
            </>
          ) : null}
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 text-[10px] text-ink/35">
            <span>EasyShop Store Admin</span>
            <span>Store data refreshes when you sign in or select refresh.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function BrandMark() {
  return (
    <span className="grid h-8 w-8 place-items-center rounded-full bg-moss text-white">
      <ShoppingBag size={15} />
    </span>
  );
}

function SectionHeading({ title, description, action, onAction }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-[10px] text-ink/40">{description}</p>
      </div>
      {action && (
        <button onClick={onAction} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-moss hover:text-ink">
          {action} <ArrowUpRight size={12} />
        </button>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note }) {
  return (
    <article className="rounded-2xl border border-black/[0.06] bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-ink/50">{label}</span>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-sage text-moss">
          <Icon size={17} strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-[10px] text-ink/35">{note}</p>
    </article>
  );
}

function SearchField({ value, onChange, placeholder }) {
  return (
    <label className="flex max-w-sm items-center gap-2 rounded-lg border border-black/[0.08] bg-[#fbfbfa] px-3 py-2.5 text-ink/40 focus-within:border-moss">
      <Search size={14} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink/35"
      />
    </label>
  );
}

function OrdersTable({ orders, onStatusChange, compact = false }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[610px] text-left text-xs">
        <thead className="bg-[#fafaf8] text-[9px] font-medium uppercase tracking-[0.12em] text-ink/40">
          <tr>
            <th className="px-5 py-3">Order</th>
            <th className="px-5 py-3">Customer</th>
            <th className="px-5 py-3">Total</th>
            <th className="px-5 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order._id} className="border-t border-black/[0.05]">
              <td className="px-5 py-3.5">
                <span className="font-medium">#{order._id.slice(-6).toUpperCase()}</span>
                <p className="mt-1 text-[9px] text-ink/40">{new Date(order.createdAt).toLocaleDateString()}</p>
              </td>
              <td className="px-5 py-3.5">
                <span className="font-medium">{order.customer.name}</span>
                <p className="mt-1 text-[9px] text-ink/40">{order.customer.email}</p>
              </td>
              <td className="px-5 py-3.5 font-medium">{money(order.total)}</td>
              <td className="px-5 py-3.5">
                <select
                  value={order.status}
                  onChange={(event) => onStatusChange(order._id, event.target.value)}
                  aria-label={`Update order ${order._id} status`}
                  className="rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-[10px] capitalize outline-none focus:border-moss"
                >
                  {["placed", "processing", "shipped"].map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
          {!orders.length && (
            <tr>
              <td colSpan="4"><EmptyState>{compact ? "No orders yet." : "No matching orders found."}</EmptyState></td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function ProductsTable({ products }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-left text-xs">
        <thead className="bg-[#fafaf8] text-[9px] font-medium uppercase tracking-[0.12em] text-ink/40">
          <tr>
            <th className="px-5 py-3">Product</th>
            <th className="px-5 py-3">Category</th>
            <th className="px-5 py-3">Price</th>
            <th className="px-5 py-3">Inventory</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product._id} className="border-t border-black/[0.05]">
              <td className="px-5 py-3.5 font-medium">{product.name}</td>
              <td className="px-5 py-3.5 text-ink/55">{product.category}</td>
              <td className="px-5 py-3.5 font-medium">{money(product.price)}</td>
              <td className="px-5 py-3.5">
                <span className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${product.stock <= 5 ? "bg-amber-50 text-amber-700" : "bg-sage text-moss"}`}>
                  {product.stock} in stock
                </span>
              </td>
            </tr>
          ))}
          {!products.length && (
            <tr><td colSpan="4"><EmptyState>No matching products found.</EmptyState></td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function ProductForm({ values, onChange, onSubmit, onCancel, submitting }) {
  const fields = [
    { name: "name", label: "Product name", type: "text", required: true, maxLength: 120 },
    { name: "price", label: "Price", type: "number", required: true, min: 0, step: "0.01" },
    { name: "previousPrice", label: "Previous price", type: "number", min: 0, step: "0.01" },
    { name: "image", label: "Image URL (HTTPS)", type: "url", required: true },
    { name: "badge", label: "Badge (optional)", type: "text", maxLength: 40 },
    { name: "rating", label: "Rating", type: "number", required: true, min: 0, max: 5, step: "0.1" },
    { name: "stock", label: "Stock quantity", type: "number", required: true, min: 0, step: "1" },
  ];

  return (
    <form onSubmit={onSubmit} className="mb-5 rounded-2xl border border-black/[0.06] bg-white p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="text-sm font-semibold">Add a product</h2>
        <p className="mt-1 text-[10px] text-ink/45">New items are saved to the catalog and appear in the storefront.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => (
          <label key={field.name} className="grid gap-1.5 text-[10px] font-medium text-ink/60">
            {field.label}
            <input
              type={field.type}
              required={field.required}
              maxLength={field.maxLength}
              min={field.min}
              max={field.max}
              step={field.step}
              value={values[field.name]}
              onChange={(event) => onChange(field.name, event.target.value)}
              className="min-w-0 rounded-lg border border-black/10 bg-white px-3 py-2.5 text-xs text-ink outline-none transition focus:border-moss focus:ring-2 focus:ring-moss/10"
            />
          </label>
        ))}
        <label className="grid gap-1.5 text-[10px] font-medium text-ink/60">
          Category
          <select
            required
            value={values.category}
            onChange={(event) => onChange("category", event.target.value)}
            className="rounded-lg border border-black/10 bg-white px-3 py-2.5 text-xs text-ink outline-none focus:border-moss"
          >
            {["Home", "Accessories", "Lifestyle"].map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-[10px] font-medium text-ink/60 sm:col-span-2 lg:col-span-3">
          Description
          <textarea
            required
            minLength={5}
            maxLength={1000}
            rows={3}
            value={values.description}
            onChange={(event) => onChange("description", event.target.value)}
            className="resize-y rounded-lg border border-black/10 bg-white px-3 py-2.5 text-xs text-ink outline-none focus:border-moss"
          />
        </label>
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-black/10 px-4 py-2.5 text-[10px] font-medium text-ink/60 hover:text-ink"
        >
          Cancel
        </button>
        <button
          disabled={submitting}
          className="rounded-full bg-moss px-5 py-2.5 text-[10px] font-medium text-white transition hover:bg-ink disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? "Saving product..." : "Save product"}
        </button>
      </div>
    </form>
  );
}

function EmptyState({ children }) {
  return <p className="px-5 py-10 text-center text-xs text-ink/40">{children}</p>;
}

function ErrorBanner({ children, className = "" }) {
  return <p role="alert" className={`rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700 ${className}`}>{children}</p>;
}

export default Admin;
