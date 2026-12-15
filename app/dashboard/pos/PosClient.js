"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function money(value) {
  return `$${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function categoryLabelFor(product, categoryMap) {
  return categoryMap.get(product.cid) || "Uncategorized";
}

function ArrowLeftIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
    </svg>
  );
}

export default function PosClient() {
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [flash, setFlash] = useState("");

  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const flashTimer = useRef(null);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      try {
        const responses = await Promise.all([
          fetch("/api/products", { cache: "no-store" }),
          fetch("/api/categories", { cache: "no-store" }),
          fetch("/api/customers", { cache: "no-store" }),
        ]);

        const [productsData, categoriesData, customersData] = await Promise.all(
          responses.map((response) => response.json()),
        );

        if (!productsData.success) {
          throw new Error(productsData.error || "Failed to load products");
        }

        if (!categoriesData.success) {
          throw new Error(categoriesData.error || "Failed to load categories");
        }

        if (!customersData.success) {
          throw new Error(customersData.error || "Failed to load customers");
        }

        if (ignore) return;

        setProducts(
          (productsData.data || []).filter(
            (product) => product.status === "active",
          ),
        );
        setCategories(categoriesData.data || []);
        setCustomers(
          (customersData.data || []).filter(
            (customer) =>
              customer.status === "active" &&
              customer.name !== "Walk-in Customer",
          ),
        );
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load POS data");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadData();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  function showFlash(message) {
    setFlash(message);

    if (flashTimer.current) clearTimeout(flashTimer.current);

    flashTimer.current = setTimeout(() => setFlash(""), 2500);
  }

  const categoryMap = new Map(
    categories.map((categoryItem) => [categoryItem.id, categoryItem.name]),
  );
  const selectableCategories = categories.filter(
    (categoryItem) => categoryItem.status !== "inactive",
  );

  const query = search.trim().toLowerCase();
  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      category === "all" || String(product.cid) === String(category);
    const matchesSearch =
      !query ||
      String(product.name || "")
        .toLowerCase()
        .includes(query) ||
      String(product.sku || "")
        .toLowerCase()
        .includes(query);

    return matchesCategory && matchesSearch;
  });

  const selectedCustomer = customers.find(
    (customer) => customer._id === customerId,
  );
  const customerLabel = selectedCustomer
    ? selectedCustomer.name
    : "Walk-in Customer";

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = round2(
    cart.reduce((sum, item) => sum + item.quantity * item.price, 0),
  );
  const amountValue = Number(amount);
  const received = Number.isFinite(amountValue) ? amountValue : 0;
  const change = round2(received - total);
  const canPay = cart.length > 0 && total > 0 && received >= total;

  function addToCart(product) {
    const stock = Number(product.availableQty || 0);

    if (stock <= 0) {
      showFlash(`${product.name} is out of stock.`);
      return;
    }

    const existing = cart.find((item) => item._id === product._id);

    if (existing) {
      if (existing.quantity >= stock) {
        showFlash(`${product.name} has only ${stock} unit(s) in stock.`);
        return;
      }

      setCart(
        cart.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        ),
      );
      return;
    }

    setCart([
      ...cart,
      {
        _id: product._id,
        name: product.name,
        sku: product.sku,
        price: Number(product.price || 0),
        availableQty: stock,
        quantity: 1,
      },
    ]);
  }

  function changeQuantity(id, delta) {
    const item = cart.find((cartItem) => cartItem._id === id);

    if (!item) return;

    const nextQuantity = item.quantity + delta;

    if (nextQuantity < 1) return;

    if (nextQuantity > item.availableQty) {
      showFlash(`${item.name} has only ${item.availableQty} unit(s) in stock.`);
      return;
    }

    setCart(
      cart.map((cartItem) =>
        cartItem._id === id
          ? { ...cartItem, quantity: nextQuantity }
          : cartItem,
      ),
    );
  }

  function removeItem(id) {
    setCart(cart.filter((item) => item._id !== id));
  }

  function clearCart() {
    setCart([]);
    setAmount("");
    setFlash("");
  }

  function useExactAmount() {
    if (total > 0) setAmount(total.toFixed(2));
  }

  function openPayment() {
    if (!canPay) return;

    setPayError("");
    setCompleted(false);
    setReceipt(null);
    setModalOpen(true);
  }

  function closePayment() {
    if (paying) return;

    setModalOpen(false);
    setCompleted(false);
    setReceipt(null);
    setPayError("");
  }

  function startNewSale() {
    setModalOpen(false);
    setCompleted(false);
    setReceipt(null);
    setPayError("");
    setCart([]);
    setAmount("");
    setCustomerId("");
    setFlash("");
  }

  async function confirmPayment() {
    if (!canPay || paying) return;

    const itemsPayload = cart.map((item) => ({
      product: item._id,
      quantity: item.quantity,
      unitPrice: item.price,
    }));
    const receivedAmount = received;

    setPaying(true);
    setPayError("");

    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: customerId || undefined,
          saleDate: new Date().toISOString(),
          note: "POS sale",
          paidAmount: total,
          paidInFull: true,
          items: itemsPayload,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to complete payment");
      }

      const sale = data.data.sale;
      const bill = data.data.bill;
      const saleTotal = Number(sale.totalAmount || total);

      setReceipt({
        sale,
        bill,
        tendered: receivedAmount,
        change: round2(Math.max(0, receivedAmount - saleTotal)),
        customerName: customerLabel,
      });
      setCompleted(true);

      setProducts((previousProducts) =>
        previousProducts.map((product) => {
          const soldItem = itemsPayload.find(
            (item) => item.product === product._id,
          );

          if (!soldItem) return product;

          return {
            ...product,
            availableQty: Math.max(
              0,
              Number(product.availableQty || 0) - soldItem.quantity,
            ),
          };
        }),
      );

      setCart([]);
      setAmount("");
    } catch (err) {
      setPayError(err.message || "Failed to complete payment");
    } finally {
      setPaying(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  function clearFilters() {
    setSearch("");
    setCategory("all");
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50 lg:h-screen lg:overflow-hidden print:min-h-0 print:bg-white">
      <style>{`
        .pos-receipt-print { display: none; }

        .receipt-line { display: flex; justify-content: space-between; gap: 8px; }
        .receipt-name { font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
        .receipt-muted { font-size: 10px; }
        .receipt-dashed { border-top: 1px dashed #000; margin: 5px 0; }
        .receipt-center { text-align: center; }
        .receipt-items { margin: 4px 0; }
        .receipt-item { margin-bottom: 4px; }
        .receipt-item-meta { display: flex; justify-content: space-between; gap: 8px; }

        @media print {
          @page { size: 80mm auto; margin: 0; }

          body * { visibility: hidden !important; }

          .pos-receipt-print,
          .pos-receipt-print * { visibility: visible !important; }

          .pos-receipt-print {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 80mm;
            box-sizing: border-box;
            margin: 0;
            padding: 3mm;
            background: #ffffff;
            color: #000000;
            font-family: "Courier New", ui-monospace, monospace;
            font-size: 11px;
            line-height: 1.45;
          }
        }
      `}</style>

      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200/80 bg-white px-3 shadow-sm sm:px-4 dark:border-zinc-800 dark:bg-zinc-900 print:hidden">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <ArrowLeftIcon />
          <span className="hidden sm:inline">Dashboard</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-400 text-[11px] font-black text-white shadow-md">
            POS
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight">Point of Sale</p>
            <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-400">
              Dukan Management
            </p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 sm:inline-flex">
            Register open
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
          >
            <LogoutIcon />
            Logout
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row print:hidden">
        <section className="flex flex-1 flex-col lg:min-h-0">
          <div className="shrink-0 border-b border-zinc-200/80 bg-white/90 p-3 backdrop-blur sm:p-4 dark:border-zinc-800 dark:bg-zinc-900/90">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
                  <SearchIcon />
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products by name or SKU..."
                  className="input-modern pl-9"
                  aria-label="Search products"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="input-modern min-w-40"
                  aria-label="Filter by category"
                >
                  <option value="all">All categories</option>
                  {selectableCategories.map((categoryItem) => (
                    <option key={categoryItem.id} value={categoryItem.id}>
                      {categoryItem.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={clearFilters}
                  disabled={!search && category === "all"}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-600 shadow-sm transition hover:bg-zinc-50 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  >
                    <path d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Clear
                </button>
              </div>
            </div>

            <div className="mt-3 flex gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === "all"
                    ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                }`}
              >
                All
              </button>
              {selectableCategories.map((categoryItem) => (
                <button
                  key={categoryItem.id}
                  type="button"
                  onClick={() => setCategory(categoryItem.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    category === categoryItem.id
                      ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                  }`}
                >
                  {categoryItem.name}
                </button>
              ))}
            </div>

            {flash && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                {flash}
              </p>
            )}
          </div>

          <div className="p-3 sm:p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {loading ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {Array.from({ length: 10 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-36 animate-pulse rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex h-full min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-8 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                  No products match your filters
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Try a different search term or clear the filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 btn-neutral btn-sm"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {filteredProducts.map((product) => {
                  const stock = Number(product.availableQty || 0);
                  const outOfStock = stock <= 0;
                  const inCart = cart.find(
                    (item) => item._id === product._id,
                  );

                  return (
                    <button
                      key={product._id}
                      type="button"
                      onClick={() => addToCart(product)}
                      disabled={outOfStock}
                      className={`group flex min-h-36 flex-col rounded-2xl border bg-white p-3.5 text-left shadow-sm transition dark:bg-zinc-900 ${
                        outOfStock
                          ? "cursor-not-allowed border-zinc-200 opacity-60 dark:border-zinc-800"
                          : "border-zinc-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                          {categoryLabelFor(product, categoryMap)}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            outOfStock
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                              : stock <= 2
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                          }`}
                        >
                          {outOfStock ? "Out" : `${stock} left`}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-50">
                        {product.name}
                      </p>

                      <div className="mt-auto flex items-end justify-between pt-3">
                        <div>
                          <p className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                            {money(product.price)}
                          </p>
                          <p className="font-mono text-[10px] text-zinc-400">
                            {product.sku}
                          </p>
                        </div>
                        {inCart ? (
                          <span className="rounded-lg bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            {inCart.quantity} in cart
                          </span>
                        ) : (
                          <span className="rounded-lg border border-zinc-200 px-2 py-1 text-[10px] font-bold text-zinc-400 transition group-hover:border-zinc-900 group-hover:text-zinc-900 dark:border-zinc-700 dark:group-hover:border-zinc-300 dark:group-hover:text-zinc-100">
                            Add
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <aside className="flex w-full shrink-0 flex-col border-t border-zinc-200/80 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900 lg:min-h-0 lg:w-[390px] lg:border-l lg:border-t-0 xl:w-[430px]">
          <div className="flex shrink-0 items-center justify-between border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
            <div>
              <h2 className="text-sm font-bold tracking-tight">Current Sale</h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {itemCount} item{itemCount === 1 ? "" : "s"} in cart
              </p>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                Clear cart
              </button>
            )}
          </div>

          <div className="shrink-0 border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
            <label
              htmlFor="pos-customer"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-zinc-400"
            >
              Customer
            </label>
            <select
              id="pos-customer"
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className="input-modern"
            >
              <option value="">Walk-in Customer</option>
              {customers.map((customer) => (
                <option key={customer._id} value={customer._id}>
                  {customer.name} ({customer.phone})
                </option>
              ))}
            </select>
          </div>

          <div className="px-4 py-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {cart.length === 0 ? (
              <div className="flex h-full min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-6 text-center dark:border-zinc-700 dark:bg-zinc-800/30">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                    aria-hidden="true"
                  >
                    <path d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
                  </svg>
                </span>
                <p className="mt-3 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                  Cart is empty
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Select products to start a sale.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {cart.map((item) => (
                  <li
                    key={item._id}
                    className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-800/50"
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                          {money(item.price)} each
                          {item.sku ? ` · ${item.sku}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item._id)}
                        aria-label={`Remove ${item.name}`}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        >
                          <path d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
                        <button
                          type="button"
                          onClick={() => changeQuantity(item._id, -1)}
                          disabled={item.quantity <= 1}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-8 w-8 items-center justify-center text-lg font-semibold text-zinc-600 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          −
                        </button>
                        <span className="w-9 text-center text-sm font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(item._id, 1)}
                          disabled={item.quantity >= item.availableQty}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="flex h-8 w-8 items-center justify-center text-lg font-semibold text-zinc-600 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          +
                        </button>
                      </div>

                      <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                        {money(item.quantity * item.price)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="shrink-0 space-y-3 border-t border-zinc-200/80 p-4 dark:border-zinc-800">
            <div className="flex items-end justify-between">
              <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                Total
              </span>
              <span className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
                {money(total)}
              </span>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="pos-amount"
                  className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400"
                >
                  Amount received
                </label>
                <button
                  type="button"
                  onClick={useExactAmount}
                  disabled={total <= 0}
                  className="text-[11px] font-semibold text-indigo-600 underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-40 dark:text-indigo-300"
                >
                  Exact amount
                </button>
              </div>
              <input
                id="pos-amount"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                className="input-modern text-right text-lg font-bold"
              />
            </div>

            {received >= total && total > 0 && (
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                <span>Change</span>
                <span>{money(change)}</span>
              </div>
            )}

            {received > 0 && received < total && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                Amount received is less than the total by{" "}
                {money(total - received)}.
              </p>
            )}

            <button
              type="button"
              onClick={openPayment}
              disabled={!canPay}
              className="btn-primary w-full py-3 text-base"
            >
              Pay Now
            </button>
          </div>
        </aside>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm print:hidden">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            {completed && receipt ? (
              <>
                <div className="text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-7 w-7"
                      aria-hidden="true"
                    >
                      <path d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  </span>
                  <h2 className="mt-4 text-xl font-bold tracking-tight">
                    Payment confirmed
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    Receipt{" "}
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      {receipt.bill?.billNumber || receipt.sale?.invoiceNo}
                    </span>
                  </p>
                </div>

                <div className="mt-5 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-800/50">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                    <span>Customer</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                      {receipt.customerName}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                    <span>Items</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                      {receipt.sale?.items?.length || 0}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                    <span>Total</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                      {money(receipt.sale?.totalAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                    <span>Received</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                      {money(receipt.tendered)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-200 pt-2 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
                    <span>Change</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-300">
                      {money(receipt.change)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-primary w-full py-2.5"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M6.72 13.829A4.5 4.5 0 003 18.375V21h18v-2.625a4.5 4.5 0 00-3.72-4.546M6.72 13.829V3h10.56v10.829M6.72 13.829h10.56M6 17.25h.008v.008H6v-.008zm12 0h.008v.008H18v-.008z" />
                    </svg>
                    Print Receipt
                  </button>
                  <button
                    type="button"
                    onClick={startNewSale}
                    className="btn-neutral w-full py-2.5"
                  >
                    Start New Sale
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Confirm payment
                  </p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight">
                    Collect {money(total)}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    Review the sale before completing the payment.
                  </p>
                </div>

                <div className="mt-5 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-800/50">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                    <span>Customer</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                      {customerLabel}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                    <span>Items</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                      {itemCount}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                    <span>Total</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                      {money(total)}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                    <span>Received</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                      {money(received)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-200 pt-2 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
                    <span>Change</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-300">
                      {money(change)}
                    </span>
                  </div>
                </div>

                {payError && (
                  <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                    {payError}
                  </p>
                )}

                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={closePayment}
                    disabled={paying}
                    className="btn-neutral flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmPayment}
                    disabled={paying}
                    className="btn-success flex-1"
                  >
                    {paying ? "Processing..." : "Complete Payment"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {receipt && (
        <div className="pos-receipt-print" aria-hidden="true">
          <div className="receipt-center">
            <div className="receipt-name" style={{ fontSize: "15px" }}>
              Dukan Management
            </div>
            <div>Sales Receipt</div>
          </div>

          <div className="receipt-dashed" />

          <div className="receipt-line">
            <span>Receipt</span>
            <span>{receipt.bill?.billNumber || receipt.sale?.invoiceNo}</span>
          </div>
          <div className="receipt-line">
            <span>Date</span>
            <span>{formatDateTime(receipt.sale?.saleDate || new Date())}</span>
          </div>
          <div className="receipt-line">
            <span>Customer</span>
            <span>{receipt.customerName}</span>
          </div>

          <div className="receipt-dashed" />

          <div className="receipt-items">
            {(receipt.sale?.items || []).map((item, index) => (
              <div key={`${item.sku || item.name}-${index}`} className="receipt-item">
                <div>{item.name}</div>
                <div className="receipt-item-meta">
                  <span>
                    {item.quantity} x {money(item.unitPrice)}
                  </span>
                  <span>{money(item.lineTotal)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="receipt-dashed" />

          <div className="receipt-line">
            <span>TOTAL</span>
            <span>{money(receipt.sale?.totalAmount)}</span>
          </div>
          <div className="receipt-line">
            <span>CASH</span>
            <span>{money(receipt.tendered)}</span>
          </div>
          <div className="receipt-line">
            <span>CHANGE</span>
            <span>{money(receipt.change)}</span>
          </div>

          <div className="receipt-dashed" />

          <div className="receipt-center">Thank you for shopping!</div>
          <div className="receipt-center receipt-muted">
            Powered by Dukan Management
          </div>
        </div>
      )}
    </div>
  );
}
