"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Swal from "sweetalert2";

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

function toInputDate(date) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function statusClasses(status) {
  if (status === "paid") return "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (status === "partial") return "bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300";
  return "bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300";
}

export default function SupplierBillPage({ id }) {

  const [purchase, setPurchase] = useState(null);
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payment, setPayment] = useState({
    amount: "",
    paidOn: toInputDate(new Date()),
    note: "",
  });
  const [savingPayment, setSavingPayment] = useState(false);

  useEffect(() => {
    if (!id) return undefined;

    let ignore = false;

    async function loadPurchase() {
      const res = await fetch(`/api/purchases/${id}`, { cache: "no-store" });
      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to load bill");
      }

      return data.data;
    }

    loadPurchase()
      .then(({ purchase: loadedPurchase, bill: loadedBill }) => {
        if (ignore) return;

        setPurchase(loadedPurchase);
        setBill(loadedBill);
        setError("");

        if (loadedBill) {
          const balance =
            Number(loadedBill.amount || 0) - Number(loadedBill.paidAmount || 0);
          setPayment((prev) => ({ ...prev, amount: balance.toFixed(2) }));
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message || "Failed to load bill");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  async function handlePayment(e) {
    e.preventDefault();

    if (!bill) return;

    const amount = Number(payment.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      Swal.fire("Invalid amount", "Enter an amount greater than 0.", "warning");
      return;
    }

    const balance = Number(bill.amount || 0) - Number(bill.paidAmount || 0);

    if (amount > balance + 0.001) {
      Swal.fire(
        "Amount too high",
        `The remaining balance is ${money(balance)}.`,
        "warning",
      );
      return;
    }

    setSavingPayment(true);

    try {
      const res = await fetch("/api/bills", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: bill._id,
          amount,
          paidOn: payment.paidOn,
          note: payment.note,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setBill(data.data);
        const newBalance =
          Number(data.data.amount || 0) - Number(data.data.paidAmount || 0);
        setPayment({
          amount: newBalance > 0 ? newBalance.toFixed(2) : "",
          paidOn: toInputDate(new Date()),
          note: "",
        });
        Swal.fire("Success", "Payment recorded successfully", "success");
      } else {
        Swal.fire("Error", data.error || "Failed to record payment", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to record payment", "error");
    } finally {
      setSavingPayment(false);
    }
  }

  if (loading) {
    return <p className="text-zinc-500 dark:text-zinc-400">Loading bill...</p>;
  }

  if (error || !purchase) {
    return (
      <div className="space-y-4">
        <p className="text-rose-600 dark:text-rose-400">{error || "Purchase not found"}</p>
        <Link
          href="/dashboard/purchases"
          className="text-sm font-medium text-zinc-500 dark:text-zinc-400 underline transition hover:text-zinc-900 dark:hover:text-zinc-50"
        >
          ← Back to Purchases
        </Link>
      </div>
    );
  }

  const balance = bill
    ? Number(bill.amount || 0) - Number(bill.paidAmount || 0)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/dashboard/purchases"
          className="text-sm font-medium text-zinc-500 dark:text-zinc-400 transition hover:text-zinc-900 dark:hover:text-zinc-50"
        >
          ← Back to Purchases
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary"
        >
          Print Bill
        </button>
      </div>

      <div className="card max-w-4xl print:border-0 print:shadow-none">
        <div className="flex items-start justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Dukan Management
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Supplier Purchase Bill</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Bill No.</p>
            <p className="font-mono font-semibold text-zinc-900 dark:text-zinc-50">
              {bill?.billNumber || purchase.invoiceNo}
            </p>
            {bill && (
              <span
                className={`inline-block mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${statusClasses(
                  bill.status,
                )}`}
              >
                {bill.status}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
          <div>
            <h2 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase mb-2">
              Supplier
            </h2>
            <p className="text-zinc-900 dark:text-zinc-50 font-medium">
              {purchase.supplier?.name || bill?.supplierName || "-"}
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {purchase.supplier?.phone || bill?.supplierPhone || "-"}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              <span className="text-zinc-500 dark:text-zinc-400">Purchase Date: </span>
              {formatDate(purchase.purchaseDate)}
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              <span className="text-zinc-500 dark:text-zinc-400">Invoice No: </span>
              <span className="font-mono">{purchase.invoiceNo}</span>
            </p>
            {bill?.dueDate && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                <span className="text-zinc-500 dark:text-zinc-400">Due Date: </span>
                {formatDate(bill.dueDate)}
              </p>
            )}
          </div>
        </div>

        <div className="overflow-x-auto mb-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="py-2 px-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  SKU
                </th>
                <th className="py-2 px-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  Product
                </th>
                <th className="py-2 px-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                  Qty
                </th>
                <th className="py-2 px-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                  Unit Cost
                </th>
                <th className="py-2 px-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                  Line Total
                </th>
              </tr>
            </thead>
            <tbody>
              {purchase.items.map((item, index) => (
                <tr key={index} className="border-b border-zinc-100 dark:border-zinc-800">
                  <td className="py-2 px-3 text-sm text-zinc-600 dark:text-zinc-400 font-mono">
                    {item.sku}
                  </td>
                  <td className="py-2 px-3 text-sm text-zinc-700 dark:text-zinc-300">
                    {item.name}
                  </td>
                  <td className="py-2 px-3 text-sm text-zinc-700 dark:text-zinc-300 text-right">
                    {item.quantity}
                  </td>
                  <td className="py-2 px-3 text-sm text-zinc-700 dark:text-zinc-300 text-right">
                    {money(item.unitCost)}
                  </td>
                  <td className="py-2 px-3 text-sm text-zinc-700 dark:text-zinc-300 text-right">
                    {money(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end mb-6">
          <div className="w-full sm:w-72 space-y-2">
            <div className="flex justify-between text-sm text-zinc-600 dark:text-zinc-400">
              <span>Total</span>
              <span>{money(purchase.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-sm text-zinc-600 dark:text-zinc-400">
              <span>Paid</span>
              <span>{money(bill?.paidAmount || 0)}</span>
            </div>
            <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-2 font-semibold text-zinc-900 dark:text-zinc-50">
              <span>Balance Due</span>
              <span>{money(balance)}</span>
            </div>
          </div>
        </div>

        {purchase.note && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400 border-t border-zinc-200 dark:border-zinc-800 pt-4 mb-6">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">Note: </span>
            {purchase.note}
          </p>
        )}

        {bill && bill.payments.length > 0 && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 mb-6">
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
              Payment History
            </h3>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="py-2 px-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Date
                  </th>
                  <th className="py-2 px-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                    Amount
                  </th>
                  <th className="py-2 px-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Note
                  </th>
                </tr>
              </thead>
              <tbody>
                {bill.payments.map((paymentItem) => (
                  <tr key={paymentItem._id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="py-2 px-3 text-sm text-zinc-600 dark:text-zinc-400">
                      {formatDate(paymentItem.paidOn)}
                    </td>
                    <td className="py-2 px-3 text-sm text-zinc-700 dark:text-zinc-300 text-right whitespace-nowrap tabular-nums">
                      {money(paymentItem.amount)}
                    </td>
                    <td className="py-2 px-3 text-sm text-zinc-600 dark:text-zinc-400">
                      {paymentItem.note || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-xs text-zinc-400 text-center border-t border-zinc-200 dark:border-zinc-800 pt-4">
          This bill was generated automatically by Dukan Management.
        </p>
      </div>

      {bill && balance > 0 && (
        <div className="card max-w-4xl print:hidden">
          <h2 className="text-base font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
            Record Payment
          </h2>
          <form
            onSubmit={handlePayment}
            className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Amount
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                max={balance}
                className="input-modern"
                value={payment.amount}
                onChange={(e) =>
                  setPayment((prev) => ({ ...prev, amount: e.target.value }))
                }
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Payment Date
              </label>
              <input
                type="date"
                className="input-modern"
                value={payment.paidOn}
                onChange={(e) =>
                  setPayment((prev) => ({ ...prev, paidOn: e.target.value }))
                }
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Note
              </label>
              <input
                type="text"
                className="input-modern"
                value={payment.note}
                onChange={(e) =>
                  setPayment((prev) => ({ ...prev, note: e.target.value }))
                }
                placeholder="Optional"
              />
            </div>
            <button
              type="submit"
              disabled={savingPayment}
              className="btn-primary"
            >
              {savingPayment ? "Saving..." : "Record Payment"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
