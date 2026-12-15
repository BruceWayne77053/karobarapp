"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Swal from "sweetalert2";
import { ActionGroup, ActionLink } from "../../components/TableActions";

function money(value) {
  return `$${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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

export default function CustomerBillsPage() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let ignore = false;

    async function loadBills() {
      const res = await fetch("/api/customer-bills", { cache: "no-store" });
      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to load customer bills");
      }

      return data.data;
    }

    loadBills()
      .then((data) => {
        if (!ignore) setBills(data);
      })
      .catch((err) => {
        if (!ignore) {
          Swal.fire(
            "Error",
            err.message || "Failed to load customer bills",
            "error",
          );
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const filteredBills = useMemo(() => {
    const query = search.trim().toLowerCase();

    return bills.filter((bill) => {
      const matchesStatus =
        statusFilter === "all" || bill.status === statusFilter;

      if (!matchesStatus) return false;
      if (!query) return true;

      const customerName = bill.customer?.name || bill.customerName || "";
      const customerPhone = bill.customer?.phone || bill.customerPhone || "";

      return (
        String(bill.billNumber || "").toLowerCase().includes(query) ||
        customerName.toLowerCase().includes(query) ||
        customerPhone.toLowerCase().includes(query)
      );
    });
  }, [bills, search, statusFilter]);

  const totalBilled = bills.reduce(
    (sum, bill) => sum + Number(bill.amount || 0),
    0,
  );
  const totalPaid = bills.reduce(
    (sum, bill) => sum + Number(bill.paidAmount || 0),
    0,
  );
  const totalOutstanding = totalBilled - totalPaid;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Customer Invoices
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            View and search unpaid and paid invoices generated from sales.
          </p>
        </div>
        <Link href="/dashboard/sales/add" className="btn-primary">
          New Sale
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Invoiced</p>
          <p className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{money(totalBilled)}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Received</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{money(totalPaid)}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Outstanding</p>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">
            {money(totalOutstanding)}
          </p>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Search
            </label>
            <input
              type="text"
              className="input-modern"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by invoice number, customer name or phone"
            />
          </div>
          <div className="sm:w-48">
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Status
            </label>
            <select
              className="input-modern"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
            </select>
          </div>
          <div className="sm:pt-6">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              className="btn-neutral w-full sm:w-auto"
            >
              Clear
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-zinc-500 dark:text-zinc-400">Loading invoices...</p>
        ) : bills.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400">No customer invoices found.</p>
        ) : filteredBills.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400">
            No invoices match your search. Try a different term or status.
          </p>
        ) : (
          <>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
              Showing {filteredBills.length} of {bills.length} invoice(s)
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800">
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      Invoice No.
                    </th>
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      Customer
                    </th>
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      Invoice Date
                    </th>
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      Payment Due Date
                    </th>
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                      Amount
                    </th>
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                      Paid
                    </th>
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                      Balance
                    </th>
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      Status
                    </th>
                    <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right w-px whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBills.map((bill) => {
                    const balance =
                      Number(bill.amount || 0) - Number(bill.paidAmount || 0);

                    return (
                      <tr key={bill._id} className="border-b border-zinc-100 dark:border-zinc-800">
                        <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300 font-mono whitespace-nowrap">
                          {bill.billNumber}
                        </td>
                        <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300">
                          <p>{bill.customer?.name || bill.customerName}</p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            {bill.customer?.phone || bill.customerPhone || "-"}
                          </p>
                        </td>
                        <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                          {formatDate(bill.createdAt)}
                        </td>
                        <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                          {formatDate(bill.dueDate)}
                        </td>
                        <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300 text-right whitespace-nowrap tabular-nums">
                          {money(bill.amount)}
                        </td>
                        <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300 text-right whitespace-nowrap tabular-nums">
                          {money(bill.paidAmount)}
                        </td>
                        <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300 text-right whitespace-nowrap tabular-nums">
                          {money(balance)}
                        </td>
                        <td className="p-3 text-sm whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${statusClasses(
                              bill.status,
                            )}`}
                          >
                            {bill.status}
                          </span>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <ActionGroup>
                            <ActionLink
                              href={`/dashboard/sales/${bill.sale?._id || bill.sale}/bill`}
                              icon="view"
                              label="View invoice"
                              tone="info"
                            />
                          </ActionGroup>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
