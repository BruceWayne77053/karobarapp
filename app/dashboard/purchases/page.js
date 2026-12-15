"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Swal from "sweetalert2";
import {
  ActionButton,
  ActionGroup,
  ActionLink,
} from "../../components/TableActions";

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString();
}

function money(value) {
  return `$${Number(value || 0).toLocaleString()}`;
}

function statusClasses(status) {
  if (status === "paid") return "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (status === "partial") return "bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300";
  return "bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300";
}

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rowLoading, setRowLoading] = useState({});

  async function loadPurchases() {
    const res = await fetch("/api/purchases", { cache: "no-store" });
    const data = await res.json();

    if (!data.success) {
      throw new Error(data.error || "Failed to load purchases");
    }

    return data.data;
  }

  useEffect(() => {
    let ignore = false;

    loadPurchases()
      .then((data) => {
        if (!ignore) setPurchases(data);
      })
      .catch((err) => {
        if (!ignore) {
          Swal.fire("Error", err.message || "Failed to load purchases", "error");
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function fetchPurchases() {
    try {
      setPurchases(await loadPurchases());
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to load purchases", "error");
    }
  }

  async function handleDelete(purchaseId) {
    const result = await Swal.fire({
      title: "Delete this purchase?",
      text: "The bill will be removed and product stock will be reduced again.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setRowLoading({ [purchaseId]: true });

    try {
      const res = await fetch("/api/purchases", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: purchaseId }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Purchase deleted successfully", "success");
        fetchPurchases();
      } else {
        Swal.fire("Error", data.error || "Failed to delete purchase", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to delete purchase", "error");
    } finally {
      setRowLoading({});
    }
  }

  const totalSpent = purchases.reduce(
    (sum, purchase) => sum + Number(purchase.totalAmount || 0),
    0,
  );
  const outstanding = purchases.reduce((sum, purchase) => {
    const bill = purchase.bill;
    if (!bill) return sum;
    return sum + (Number(bill.amount || 0) - Number(bill.paidAmount || 0));
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Purchases</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Record stock purchases and track supplier bills.
          </p>
        </div>
        <Link
          href="/dashboard/purchases/add"
          className="btn-primary"
        >
          New Purchase
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Purchase Entries</p>
          <p className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{purchases.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Purchased</p>
          <p className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{money(totalSpent)}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Outstanding Bills</p>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{money(outstanding)}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
          Purchase History
        </h2>

        {loading ? (
          <p className="text-zinc-500 dark:text-zinc-400">Loading purchases...</p>
        ) : purchases.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400">No purchases recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Invoice
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Supplier
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Purchase Date
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Items
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                    Total
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Bill
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right w-px whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((purchase) => {
                  const bill = purchase.bill;
                  const balance = bill
                    ? Number(bill.amount || 0) - Number(bill.paidAmount || 0)
                    : 0;

                  return (
                    <tr key={purchase._id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300 font-mono whitespace-nowrap">
                        {purchase.invoiceNo}
                      </td>
                      <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300">
                        {purchase.supplier?.name || "-"}
                      </td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {formatDate(purchase.purchaseDate)}
                      </td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {purchase.items?.length || 0} product(s)
                      </td>
                      <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300 text-right whitespace-nowrap tabular-nums">
                        {money(purchase.totalAmount)}
                      </td>
                      <td className="p-3 text-sm whitespace-nowrap">
                        {bill ? (
                          <div className="space-y-1">
                            <span
                              className={`inline-block inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClasses(
                                bill.status,
                              )}`}
                            >
                              {bill.status}
                            </span>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              Balance {money(balance)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-400">
                            No bill
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <ActionGroup>
                          <ActionLink
                            href={`/dashboard/purchases/${purchase._id}/bill`}
                            icon="view"
                            label="View bill"
                            tone="info"
                          />
                          <ActionButton
                            onClick={() => handleDelete(purchase._id)}
                            icon="delete"
                            label="Delete purchase"
                            tone="danger"
                            disabled={Boolean(rowLoading[purchase._id])}
                            loading={Boolean(rowLoading[purchase._id])}
                          />
                        </ActionGroup>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
