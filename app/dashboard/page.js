"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const STAT_ICONS = {
  products:
    "M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9",
  suppliers:
    "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
  purchases:
    "M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z",
  bills:
    "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
};

function money(value) {
  return `$${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function compactMoney(value) {
  const amount = Number(value || 0);

  if (Math.abs(amount) < 1000000) {
    return money(amount);
  }

  return `$${new Intl.NumberFormat(undefined, {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString();
}

function statusClasses(status) {
  if (status === "paid") return "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (status === "partial") return "bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300";
  return "bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300";
}

function StatIcon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d={STAT_ICONS[name]} />
    </svg>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      const responses = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/suppliers", { cache: "no-store" }),
        fetch("/api/purchases", { cache: "no-store" }),
        fetch("/api/bills", { cache: "no-store" }),
      ]);

      const [products, suppliers, purchases, bills] = await Promise.all(
        responses.map((res) => res.json()),
      );

      if (!products.success) {
        throw new Error(products.error || "Failed to load products");
      }

      return {
        products: products.data || [],
        suppliers: suppliers.data || [],
        purchases: purchases.data || [],
        bills: bills.data || [],
      };
    }

    loadDashboard()
      .then((result) => {
        if (!ignore) setData(result);
      })
      .catch((err) => {
        if (!ignore) setError(err.message || "Failed to load dashboard");
      });

    return () => {
      ignore = true;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-3xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70"
            />
          ))}
        </div>
      </div>
    );
  }

  const stockUnits = data.products.reduce(
    (sum, product) => sum + Number(product.availableQty || 0),
    0,
  );
  const outstanding = data.bills.reduce(
    (sum, bill) =>
      sum + Math.max(0, Number(bill.amount || 0) - Number(bill.paidAmount || 0)),
    0,
  );
  const unpaidBills = data.bills.filter((bill) => bill.status !== "paid").length;
  const lowStock = [...data.products]
    .filter((product) => Number(product.availableQty || 0) <= 2)
    .sort(
      (a, b) => Number(a.availableQty || 0) - Number(b.availableQty || 0),
    )
    .slice(0, 6);
  const recentPurchases = data.purchases.slice(0, 5);

  const stats = [
    {
      label: "Products",
      value: data.products.length,
      hint: `${stockUnits} unit(s) in stock`,
      icon: "products",
      tone: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Suppliers",
      value: data.suppliers.length,
      hint: "Active vendor accounts",
      icon: "suppliers",
      tone: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Purchases",
      value: data.purchases.length,
      hint: "Recorded purchase entries",
      icon: "purchases",
      tone: "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Outstanding",
      value: compactMoney(outstanding),
      title: money(outstanding),
      hint: `${unpaidBills} bill(s) awaiting payment`,
      icon: "bills",
      tone: "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-zinc-900 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />

        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
            Dashboard overview
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, Admin
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">
            Keep an eye on stock, suppliers and payable bills — then jump
            straight into the next purchase.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/dashboard/sales/add"
              className="inline-flex items-center justify-center rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 shadow-sm transition hover:bg-zinc-100"
            >
              Record a sale
            </Link>
            <Link
              href="/dashboard/purchases/add"
              className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Record a purchase
            </Link>
            <Link
              href="/dashboard/products/add"
              className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Add product
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="stat-card min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                  {stat.label}
                </p>
                <p
                  title={stat.title}
                  className="mt-2 break-words text-2xl font-bold leading-tight tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50"
                >
                  {stat.value}
                </p>
              </div>
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.tone}`}
              >
                <StatIcon name={stat.icon} />
              </span>
            </div>
            <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">{stat.hint}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="card xl:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                Recent purchases
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Latest stock entries and their bills
              </p>
            </div>
            <Link
              href="/dashboard/purchases"
              className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-50 hover:underline"
            >
              View all
            </Link>
          </div>

          {recentPurchases.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No purchases yet. Record your first purchase to get started.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[520px]">
                <thead>
                  <tr>
                    <th className="p-3 text-left">Invoice</th>
                    <th className="p-3 text-left">Supplier</th>
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3 text-left">Bill</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPurchases.map((purchase) => (
                    <tr key={purchase._id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="p-3 text-sm font-medium text-zinc-800 dark:text-zinc-100 whitespace-nowrap">
                        <Link
                          href={`/dashboard/purchases/${purchase._id}/bill`}
                          className="font-mono text-xs hover:underline"
                        >
                          {purchase.invoiceNo}
                        </Link>
                      </td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400">
                        {purchase.supplier?.name || "-"}
                      </td>
                      <td className="p-3 text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {formatDate(purchase.purchaseDate)}
                      </td>
                      <td className="p-3 text-right text-sm text-zinc-700 dark:text-zinc-300 whitespace-nowrap tabular-nums">
                        {money(purchase.totalAmount)}
                      </td>
                      <td className="p-3">
                        {purchase.bill ? (
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase ${statusClasses(
                              purchase.bill.status,
                            )}`}
                          >
                            {purchase.bill.status}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                Low stock
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Products with 2 units or fewer
              </p>
            </div>
            <Link
              href="/dashboard/products"
              className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-50 hover:underline"
            >
              Products
            </Link>
          </div>

          {lowStock.length === 0 ? (
            <div className="rounded-xl border border-emerald-100 dark:border-emerald-500/20 bg-emerald-50 dark:bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
              All products are above the low-stock threshold.
            </div>
          ) : (
            <ul className="space-y-2">
              {lowStock.map((product) => (
                <li
                  key={product._id}
                  className="flex items-center justify-between rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-800/60 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-100">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{product.sku}</p>
                  </div>
                  <span
                    className={`ml-3 shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      Number(product.availableQty || 0) === 0
                        ? "bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        : "bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {Number(product.availableQty || 0)} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
