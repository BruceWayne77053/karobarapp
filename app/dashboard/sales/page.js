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

export default function SalesPage() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rowLoading, setRowLoading] = useState({});

  async function loadSales() {
    const res = await fetch("/api/sales", { cache: "no-store" });
    const data = await res.json();

    if (!data.success) {
      throw new Error(data.error || "Failed to load sales");
    }

    return data.data;
  }

  useEffect(() => {
    let ignore = false;

    loadSales()
      .then((data) => {
        if (!ignore) setSales(data);
      })
      .catch((err) => {
        if (!ignore) {
          Swal.fire("Error", err.message || "Failed to load sales", "error");
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function fetchSales() {
    try {
      setSales(await loadSales());
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to load sales", "error");
    }
  }

  async function handleDelete(saleId) {
    const result = await Swal.fire({
      title: "Delete this sale?",
      text: "The customer invoice will be removed and product stock will be restored.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setRowLoading({ [saleId]: true });

    try {
      const res = await fetch("/api/sales", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: saleId }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Sale deleted and stock restored", "success");
        fetchSales();
      } else {
        Swal.fire("Error", data.error || "Failed to delete sale", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to delete sale", "error");
    } finally {
      setRowLoading({});
    }
  }

  const totalSold = sales.reduce(
    (sum, sale) => sum + Number(sale.totalAmount || 0),
    0,
  );
  const outstanding = sales.reduce((sum, sale) => {
    const bill = sale.bill;
    if (!bill) return sum;
    return sum + (Number(bill.amount || 0) - Number(bill.paidAmount || 0));
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Sales</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Record customer sales and track unpaid invoices.
          </p>
        </div>
        <Link href="/dashboard/sales/add" className="btn-primary">
          New Sale
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Sale Entries</p>
          <p className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{sales.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Sold</p>
          <p className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{money(totalSold)}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Outstanding Invoices</p>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{money(outstanding)}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
          Sales History
        </h2>

        {loading ? (
          <p className="text-zinc-500 dark:text-zinc-400">Loading sales...</p>
        ) : sales.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400">No sales recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Invoice
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Customer
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Sale Date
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
                {sales.map((sale) => {
                  const bill = sale.bill;
                  const balance = bill
                    ? Number(bill.amount || 0) - Number(bill.paidAmount || 0)
                    : 0;

                  return (
                    <tr key={sale._id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300 font-mono whitespace-nowrap">
                        {sale.invoiceNo}
                      </td>
                      <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300">
                        {sale.customer?.name || "-"}
                      </td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {formatDate(sale.saleDate)}
                      </td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {sale.items?.length || 0} product(s)
                      </td>
                      <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300 text-right whitespace-nowrap tabular-nums">
                        {money(sale.totalAmount)}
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
                          <span className="text-xs text-zinc-400">No invoice</span>
                        )}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <ActionGroup>
                          <ActionLink
                            href={`/dashboard/sales/${sale._id}/bill`}
                            icon="view"
                            label="View invoice"
                            tone="info"
                          />
                          <ActionButton
                            onClick={() => handleDelete(sale._id)}
                            icon="delete"
                            label="Delete sale"
                            tone="danger"
                            disabled={Boolean(rowLoading[sale._id])}
                            loading={Boolean(rowLoading[sale._id])}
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
