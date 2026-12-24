import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Heart,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { catalog } from "./catalog.js";
import CustomerAccount from "./CustomerAccount.jsx";

const categories = ["All", "Home", "Accessories", "Lifestyle"];
const money = (value) => `$${Number(value).toFixed(2)}`;
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function App() {
  const [products, setProducts] = useState(catalog);
  const [activeCategory, setActiveCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("easyshop-cart") || "[]");
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [checkoutPendingAuth, setCheckoutPendingAuth] = useState(false);
  const [accountToken, setAccountToken] = useState(() => sessionStorage.getItem("easyshop-customer-token") || "");
  const [accountUser, setAccountUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("easyshop-customer") || "null");
    } catch {
      return null;
    }
  });
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [apiNotice, setApiNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [customer, setCustomer] = useState({
    name: accountUser?.name || "",
    email: accountUser?.email || "",
    address: "",
  });

  useEffect(() => {
    fetch(`${API_BASE}/api/products`)
      .then(async (response) => {
        if (!response.ok) throw new Error("API unavailable");
        return response.json();
      })
      .then((data) => {
        if (Array.isArray(data) && data.length) setProducts(data);
        setApiNotice("");
      })
      .catch(() => setApiNotice("Preview mode — connect MongoDB to enable saved orders."));
  }, []);

  useEffect(() => {
    localStorage.setItem("easyshop-cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const results = products.filter((product) => {
      const matchesCategory = activeCategory === "All" || product.category === activeCategory;
      const matchesQuery =
        !normalizedQuery ||
        `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
    if (sort === "price-low") results.sort((a, b) => a.price - b.price);
    if (sort === "price-high") results.sort((a, b) => b.price - a.price);
    if (sort === "rating") results.sort((a, b) => b.rating - a.rating);
    return results;
  }, [products, activeCategory, query, sort]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  const signOutCustomer = useCallback(() => {
    sessionStorage.removeItem("easyshop-customer-token");
    sessionStorage.removeItem("easyshop-customer");
    setAccountToken("");
    setAccountUser(null);
  }, []);

  function addToCart(product) {
    const productId = product._id || product.name;
    setCart((items) => {
      const existing = items.find((item) => item._id === productId);
      if (existing) {
        return items.map((item) =>
          item._id === productId ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...items, { ...product, _id: productId, quantity: 1 }];
    });
    setToast("Added to your bag");
  }

  function changeQuantity(id, amount) {
    setCart((items) =>
      items
        .map((item) =>
          item._id === id ? { ...item, quantity: item.quantity + amount } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  async function placeOrder(event) {
    event.preventDefault();
    if (!accountToken) {
      setCheckoutOpen(false);
      setCheckoutPendingAuth(true);
      setAccountOpen(true);
      setToast("Create an account or sign in before placing your order.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountToken}`,
        },
        body: JSON.stringify({
          customer,
          items: cart.map((item) => ({
            productId: item._id,
            quantity: item.quantity,
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not place your order.");
      setCart([]);
      setOrderComplete(true);
      setApiNotice("");
    } catch (error) {
      setToast(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function startCheckout() {
    setCartOpen(false);
    setOrderComplete(false);
    if (!accountToken) {
      setCheckoutPendingAuth(true);
      setAccountOpen(true);
      setToast("Create an account or sign in to continue to checkout.");
      return;
    }
    setCheckoutPendingAuth(false);
    setCheckoutOpen(true);
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="bg-ink px-4 py-2 text-center text-[10px] font-medium tracking-[0.18em] text-white sm:text-[11px]">
        A LITTLE SOMETHING GOOD — COMPLIMENTARY SHIPPING OVER $75
      </div>
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-paper/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <button
            className="flex items-center gap-2 lg:hidden"
            aria-label="Open menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <a href="#" className="group flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-moss text-white">
              <Sparkles size={16} strokeWidth={1.7} />
            </span>
            <span className="font-display text-[25px] tracking-[-0.06em]">easyshop</span>
          </a>
          <nav className="hidden items-center gap-9 text-[12px] font-medium text-ink/70 lg:flex">
            <a className="transition hover:text-moss" href="#shop">Shop all</a>
            <a className="transition hover:text-moss" href="#shop" onClick={() => setActiveCategory("Home")}>Home goods</a>
            <a className="transition hover:text-moss" href="#shop" onClick={() => setActiveCategory("Accessories")}>Accessories</a>
            <a className="transition hover:text-moss" href="#story">Our story</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            <label className="hidden items-center gap-2 rounded-full bg-white px-3 py-2 text-ink/45 sm:flex">
              <Search size={15} />
              <input
                className="w-24 bg-transparent text-xs text-ink outline-none placeholder:text-ink/40 focus:w-36 transition-all"
                placeholder="Search..."
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
                }}
              />
            </label>
            <button
              onClick={() => setAccountOpen(true)}
              className="flex h-10 items-center gap-2 rounded-full px-2 text-ink/70 transition hover:bg-white hover:text-ink"
              aria-label={accountUser ? `Account for ${accountUser.email}` : "Sign in or create an account"}
            >
              <UserRound size={18} strokeWidth={1.7} />
              <span className="hidden text-[11px] sm:inline">{accountUser ? accountUser.name.split(" ")[0] : "Account"}</span>
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative grid h-10 w-10 place-items-center rounded-full transition hover:bg-white"
              aria-label={`Open shopping bag, ${cartCount} items`}
            >
              <ShoppingBag size={19} strokeWidth={1.7} />
              {cartCount > 0 && (
                <span className="absolute right-0 top-0 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-coral px-1 text-[9px] font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <nav className="grid gap-4 border-t border-black/5 bg-paper px-6 py-5 text-sm lg:hidden">
            {["Shop all", "Home goods", "Accessories", "Our story"].map((item) => (
              <a key={item} href={item === "Our story" ? "#story" : "#shop"} onClick={() => setMobileMenuOpen(false)}>{item}</a>
            ))}
          </nav>
        )}
      </header>

      <main>
        <section className="mx-auto grid max-w-[1440px] gap-8 px-5 pb-14 pt-9 sm:px-8 md:grid-cols-[0.86fr_1.14fr] md:items-center md:gap-10 md:pb-20 md:pt-12 lg:px-12 lg:pt-14">
          <div className="order-2 pb-2 md:order-1 md:pb-0 md:pl-5">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-sage px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-moss">
              <Sparkles size={12} /> Good things, thoughtfully found
            </span>
            <h1 className="max-w-[530px] font-display text-[48px] leading-[0.99] tracking-[-0.065em] sm:text-[64px] lg:text-[76px]">
              Find your <span className="italic text-moss">everyday.</span>
            </h1>
            <p className="mt-5 max-w-[360px] text-sm leading-7 text-ink/60 sm:text-[15px]">
              Little upgrades for the way you live. Thoughtful essentials, made to be loved a little longer.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a href="#shop" className="inline-flex items-center gap-3 rounded-full bg-moss px-6 py-3.5 text-xs font-medium text-white transition hover:bg-ink">
                Explore the collection <ArrowRight size={15} />
              </a>
              <span className="flex items-center gap-1.5 text-[11px] text-ink/55">
                <Star size={13} className="fill-coral text-coral" /> Loved by 2,000+ happy homes
              </span>
            </div>
            <div className="mt-10 flex gap-8 border-t border-black/10 pt-5">
              <div><p className="font-display text-2xl">1,200<span className="text-moss">+</span></p><p className="mt-1 text-[10px] text-ink/50">thoughtful finds</p></div>
              <div><p className="font-display text-2xl">4.9<span className="text-moss">/5</span></p><p className="mt-1 text-[10px] text-ink/50">customer love</p></div>
              <div><p className="font-display text-2xl">Free</p><p className="mt-1 text-[10px] text-ink/50">easy returns</p></div>
            </div>
          </div>
          <div className="hero-image order-1 min-h-[310px] overflow-hidden rounded-[5px] md:order-2 md:min-h-[490px] lg:min-h-[540px]">
            <div className="flex h-full min-h-[310px] items-end p-5 sm:p-8 md:min-h-[490px] lg:min-h-[540px]">
              <div className="rounded-[4px] bg-white/90 px-4 py-3 backdrop-blur-sm sm:px-5 sm:py-4">
                <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-moss">The slow living edit</p>
                <p className="mt-1 font-display text-lg tracking-tight sm:text-xl">Make room for good.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="shop" className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pb-20 sm:px-8 lg:px-12">
          <div className="mb-7 flex flex-col gap-5 border-t border-black/10 pt-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-moss">The good stuff</p>
              <h2 className="font-display text-4xl tracking-[-0.045em] sm:text-[45px]">A little bit of lovely.</h2>
            </div>
            <p className="max-w-[310px] text-xs leading-6 text-ink/55 sm:text-right">Everyday favorites chosen with care, made to fit right into your life.</p>
          </div>

          <div className="mb-6 flex flex-col gap-4 border-b border-black/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-full px-4 py-2 text-[11px] transition ${activeCategory === category ? "bg-ink text-white" : "bg-white text-ink/60 hover:bg-sage hover:text-ink"}`}
                >
                  {category}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs text-ink/50">
              <SlidersHorizontal size={14} />
              <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value)} className="cursor-pointer bg-transparent py-2 text-xs text-ink/70 outline-none">
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="rating">Top rated</option>
              </select>
              <ChevronDown size={13} className="-ml-2 pointer-events-none" />
            </div>
          </div>
          <div className="mb-5 flex items-center justify-between">
            <p className="text-[11px] text-ink/50">Showing <span className="font-medium text-ink">{filteredProducts.length} finds</span></p>
            <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-moss"><span className="h-1.5 w-1.5 rounded-full bg-moss" />Picked with purpose</div>
          </div>

          {apiNotice && <p className="mb-4 rounded-lg bg-sage px-4 py-3 text-xs text-moss">{apiNotice}</p>}
          {filteredProducts.length ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
              {filteredProducts.map((product, index) => (
                <article key={product._id || product.name} className="product-card group">
                  <div className="product-image relative aspect-[0.84] overflow-hidden rounded-[4px] bg-white">
                    <img src={product.image} alt={product.name} loading={index > 3 ? "lazy" : "eager"} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                    {product.badge && <span className="absolute left-2.5 top-2.5 rounded-full bg-paper px-2.5 py-1 text-[9px] font-medium text-ink sm:left-3 sm:top-3">{product.badge}</span>}
                    <button className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink/60 transition hover:text-coral sm:right-3 sm:top-3" aria-label={`Save ${product.name}`} onClick={() => setToast("Saved for later")}>
                      <Heart size={15} strokeWidth={1.5} />
                    </button>
                    <button onClick={() => addToCart(product)} className="absolute bottom-2.5 left-2.5 right-2.5 flex translate-y-1 items-center justify-center gap-2 rounded-full bg-white/95 py-2.5 text-[10px] font-medium opacity-0 shadow-soft transition duration-200 hover:bg-moss hover:text-white group-hover:translate-y-0 group-hover:opacity-100 sm:bottom-3 sm:left-3 sm:right-3 sm:py-3 sm:text-[11px]">
                      <Plus size={13} /> Add to bag
                    </button>
                  </div>
                  <div className="flex items-start justify-between gap-2 pt-3">
                    <div className="min-w-0">
                      <p className="truncate text-[9px] uppercase tracking-[0.13em] text-ink/40">{product.category}</p>
                      <h3 className="mt-1 truncate text-[12px] font-medium sm:text-[13px]">{product.name}</h3>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 pt-0.5 text-[9px] text-ink/50"><Star size={10} className="fill-coral text-coral" />{product.rating}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-xs font-medium">{money(product.price)}</span>
                    {product.previousPrice && <span className="text-[10px] text-ink/35 line-through">{money(product.previousPrice)}</span>}
                    <button className="ml-auto grid h-7 w-7 place-items-center rounded-full bg-white text-ink/70 hover:bg-moss hover:text-white sm:hidden" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to bag`}><Plus size={14} /></button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <p className="font-display text-2xl">Nothing found just yet.</p>
              <button onClick={() => { setQuery(""); setActiveCategory("All"); }} className="mt-3 text-xs text-moss underline underline-offset-4">Clear filters</button>
            </div>
          )}
        </section>

        <section id="story" className="bg-sage">
          <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-12 sm:px-8 md:grid-cols-2 md:items-center md:gap-16 md:py-16 lg:px-12">
            <div className="story-image min-h-[260px] rounded-[4px] sm:min-h-[330px]" />
            <div className="max-w-lg py-3">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-moss">A slower kind of shopping</p>
              <h2 className="font-display text-4xl leading-[1.06] tracking-[-0.05em] sm:text-5xl">Less scrolling.<br /><span className="italic text-moss">More loving.</span></h2>
              <p className="mt-5 max-w-[390px] text-sm leading-7 text-ink/60">We believe the best things aren't the most things. So we bring together the useful, the beautiful, and the just-right — so you can spend less time looking and more time living.</p>
              <a href="#shop" className="mt-6 inline-flex items-center gap-2 border-b border-ink/40 pb-1.5 text-xs font-medium">A little more about us <ArrowRight size={14} /></a>
              <div className="mt-8 flex gap-7">
                <div><p className="font-display text-xl">Made to last</p><p className="mt-1 text-[10px] text-ink/50">Better finds, fewer things</p></div>
                <div><p className="font-display text-xl">Kind by design</p><p className="mt-1 text-[10px] text-ink/50">Thoughtful at every step</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-5 py-12 text-center sm:px-8 sm:py-16">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-moss">A note from us</p>
          <h2 className="mx-auto mt-3 max-w-[620px] font-display text-3xl leading-tight tracking-[-0.04em] sm:text-4xl">“The easiest place to find things you’ll actually use — and love.”</h2>
          <div className="mt-4 flex justify-center gap-1 text-coral"><Star size={13} className="fill-coral" /><Star size={13} className="fill-coral" /><Star size={13} className="fill-coral" /><Star size={13} className="fill-coral" /><Star size={13} className="fill-coral" /></div>
          <p className="mt-2 text-[10px] text-ink/50">MAYA R. · EASYSHOP CUSTOMER</p>
        </section>
      </main>

      <footer className="bg-ink text-white">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-9 sm:px-8 md:grid-cols-[1.3fr_1fr_1fr] md:items-center lg:px-12">
          <a href="#" className="flex items-center gap-2 font-display text-2xl tracking-tight"><span className="grid h-8 w-8 place-items-center rounded-full bg-moss"><Sparkles size={15} /></span> easyshop</a>
          <p className="max-w-[290px] text-xs leading-5 text-white/55">A few good things for your everyday. Thoughtfully picked, always.</p>
          <div className="md:text-right"><p className="text-xs font-medium">Stay in the know</p><p className="mt-1 text-[10px] text-white/45">Little notes, lovely finds. No noise.</p><div className="mt-3 flex max-w-[290px] border-b border-white/30 pb-2 md:ml-auto"><input className="w-full bg-transparent text-xs outline-none placeholder:text-white/40" placeholder="Your email address" type="email" /><button className="text-white/70 hover:text-white" aria-label="Subscribe"><ArrowRight size={16} /></button></div></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4 text-[9px] text-white/35 sm:px-8">
          <span>© 2026 EasyShop. Made for the everyday.</span>
          <a href="/admin" className="transition hover:text-white/80">Admin</a>
        </div>
      </footer>

      {cartOpen && (
        <div className="fixed inset-0 z-50">
          <button className="absolute inset-0 bg-ink/35" aria-label="Close shopping bag" onClick={() => setCartOpen(false)} />
          <aside className="absolute bottom-0 right-0 top-0 flex w-full max-w-[440px] flex-col bg-paper shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 px-6 py-5">
              <div><h2 className="font-display text-2xl">Your bag</h2><p className="mt-1 text-[10px] text-ink/50">{cartCount} thoughtful find{cartCount === 1 ? "" : "s"}</p></div>
              <button onClick={() => setCartOpen(false)} aria-label="Close bag"><X size={20} /></button>
            </div>
            {cart.length ? (
              <>
                <div className="flex-1 overflow-y-auto px-6">
                  {cart.map((item) => (
                    <div key={item._id} className="flex gap-4 border-b border-black/[0.07] py-5">
                      <img src={item.image} alt="" className="h-24 w-20 rounded object-cover" />
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex justify-between gap-2"><div><p className="text-xs font-medium">{item.name}</p><p className="mt-1 text-[10px] text-ink/50">{item.category}</p></div><p className="text-xs">{money(item.price * item.quantity)}</p></div>
                        <div className="flex items-center gap-3"><button onClick={() => changeQuantity(item._id, -1)} aria-label="Decrease quantity" className="grid h-6 w-6 place-items-center rounded-full bg-white"><Minus size={11} /></button><span className="text-xs">{item.quantity}</span><button onClick={() => changeQuantity(item._id, 1)} aria-label="Increase quantity" className="grid h-6 w-6 place-items-center rounded-full bg-white"><Plus size={11} /></button><button onClick={() => setCart((items) => items.filter((cartItem) => cartItem._id !== item._id))} className="ml-auto text-[10px] text-ink/40 underline">Remove</button></div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-black/10 px-6 py-5">
                  <div className="mb-4 flex justify-between text-sm"><span>Subtotal</span><span className="font-medium">{money(subtotal)}</span></div>
                  <p className="mb-4 text-[10px] text-ink/50">Shipping and taxes calculated at checkout.</p>
                  <button onClick={startCheckout} className="flex w-full items-center justify-center gap-2 rounded-full bg-moss py-3.5 text-xs font-medium text-white transition hover:bg-ink">Continue to checkout <ArrowRight size={14} /></button>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center"><ShoppingBag size={28} className="text-moss" /><p className="mt-4 font-display text-2xl">Your bag is taking a breather.</p><p className="mt-2 text-xs leading-5 text-ink/55">Find something lovely to bring it back to life.</p><button onClick={() => setCartOpen(false)} className="mt-5 rounded-full bg-moss px-5 py-3 text-xs text-white">Keep exploring</button></div>
            )}
          </aside>
        </div>
      )}

      {accountOpen && (
        <CustomerAccount
          token={accountToken}
          user={accountUser}
          onAuth={(token, user) => {
            sessionStorage.setItem("easyshop-customer-token", token);
            sessionStorage.setItem("easyshop-customer", JSON.stringify(user));
            setAccountToken(token);
            setAccountUser(user);
            setAccountOpen(false);
            setCustomer((current) => ({
              ...current,
              name: user.name,
              email: user.email,
            }));
            if (checkoutPendingAuth) {
              setCheckoutPendingAuth(false);
              setCheckoutOpen(true);
            }
            setToast("You're signed in");
          }}
          onLogout={signOutCustomer}
          checkoutRequired={checkoutPendingAuth}
          onClose={() => {
            setAccountOpen(false);
            setCheckoutPendingAuth(false);
          }}
        />
      )}

      {checkoutOpen && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-ink/40 p-4">
          <div className="relative max-h-[92vh] w-full max-w-[500px] overflow-y-auto rounded-lg bg-paper p-6 shadow-2xl sm:p-8">
            <button onClick={() => setCheckoutOpen(false)} aria-label="Close checkout" className="absolute right-5 top-5"><X size={19} /></button>
            {orderComplete ? (
              <div className="py-8 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-sage text-moss"><Check size={23} /></span><h2 className="mt-4 font-display text-3xl">It’s on its way.</h2><p className="mt-2 text-sm text-ink/55">Thanks for shopping thoughtfully with us.</p><button onClick={() => setCheckoutOpen(false)} className="mt-6 rounded-full bg-moss px-6 py-3 text-xs text-white">Back to the good stuff</button></div>
            ) : (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-moss">Almost yours</p>
                <h2 className="mt-1 font-display text-3xl">Checkout</h2>
                <div className="mt-5 flex justify-between border-y border-black/10 py-3 text-xs"><span>{cartCount} item{cartCount === 1 ? "" : "s"}</span><span className="font-medium">{money(subtotal)}</span></div>
                <form onSubmit={placeOrder} className="mt-5 grid gap-3">
                  <label className="grid gap-1.5 text-[10px] font-medium text-ink/60">Full name<input required autoComplete="name" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} className="rounded border border-black/10 bg-white px-3 py-3 text-xs text-ink outline-none focus:border-moss" /></label>
                  <label className="grid gap-1.5 text-[10px] font-medium text-ink/60">Email address<input required type="email" autoComplete="email" value={customer.email} onChange={(event) => setCustomer({ ...customer, email: event.target.value })} className="rounded border border-black/10 bg-white px-3 py-3 text-xs text-ink outline-none focus:border-moss" /></label>
                  <label className="grid gap-1.5 text-[10px] font-medium text-ink/60">Shipping address<textarea required rows="3" autoComplete="street-address" value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} className="resize-none rounded border border-black/10 bg-white px-3 py-3 text-xs text-ink outline-none focus:border-moss" /></label>
                  <p className="text-[10px] leading-5 text-ink/45">Demo checkout only — no payment is collected.</p>
                  <button disabled={submitting} className="mt-1 flex items-center justify-center gap-2 rounded-full bg-moss py-3.5 text-xs font-medium text-white transition hover:bg-ink disabled:opacity-60">{submitting ? "Placing order..." : <>Place your order <ArrowRight size={14} /></>}</button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-[70] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-center text-xs text-white shadow-soft">{toast}</div>}
      <a href="#shop" className="sr-only focus:not-sr-only">Skip to products</a>
    </div>
  );
}

export default App;
