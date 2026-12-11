"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Swal from "sweetalert2";

function toInputDate(date) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toInputDate(date);
}

function money(value) {
  return `$${Number(value || 0).toLocaleString()}`;
}

function createInitialForm() {
  const today = toInputDate(new Date());

  return {
    customer: "",
    saleDate: today,
    dueDate: addDays(today, 30),
    note: "",
    items: [{ product: "", quantity: "1", unitPrice: "" }],
  };
}

export default function AddSaleForm() {
  const router = useRouter();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(createInitialForm);

  async function loadFormData() {
    const [customersRes, productsRes] = await Promise.all([
      fetch("/api/customers", { cache: "no-store" }),
      fetch("/api/products", { cache: "no-store" }),
    ]);

    const customersData = await customersRes.json();
    const productsData = await productsRes.json();

    return { customersData, productsData };
  }

  useEffect(() => {
    let ignore = false;

    loadFormData()
      .then(({ customersData, productsData }) => {
        if (ignore) return;

        if (customersData.success) {
          setCustomers(
            customersData.data.filter(
              (customer) => customer.status === "active",
            ),
          );
        }

        if (productsData.success) {
          setProducts(
            productsData.data.filter(
              (product) => product.status === "active",
            ),
          );
        }
      })
      .catch((err) => {
        if (!ignore) {
          Swal.fire("Error", err.message || "Failed to load form data", "error");
        }
      })
      .finally(() => {
        if (!ignore) setLoadingData(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSaleDateChange(value) {
    setForm((prev) => ({
      ...prev,
      saleDate: value,
      dueDate: value ? addDays(value, 30) : prev.dueDate,
    }));
  }

  function setItem(index, field, value) {
    setForm((prev) => {
      const items = [...prev.items];
      const nextItem = { ...items[index], [field]: value };

      // Auto-fill the price from the product, but keep it editable afterwards.
      if (field === "product") {
        const product = products.find((item) => item._id === value);
        nextItem.unitPrice = product ? String(product.price ?? "") : "";
      }

      items[index] = nextItem;
      return { ...prev, items };
    });
  }

  function addItem() {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { product: "", quantity: "1", unitPrice: "" }],
    }));
  }

  function removeItem(index) {
    setForm((prev) => {
      if (prev.items.length <= 1) return prev;
      return { ...prev, items: prev.items.filter((_, i) => i !== index) };
    });
  }

  function lineTotal(item) {
    const qty = Number(item.quantity);
    const price = Number(item.unitPrice);
    if (!Number.isFinite(qty) || !Number.isFinite(price)) return 0;
    return qty * price;
  }

  const totalAmount = form.items.reduce(
    (sum, item) => sum + lineTotal(item),
    0,
  );

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.customer) {
      Swal.fire("Missing customer", "Please select a customer.", "warning");
      return;
    }

    const items = form.items.filter((item) => item.product);

    if (items.length === 0) {
      Swal.fire("No products", "Please add at least one product.", "warning");
      return;
    }

    for (const item of items) {
      const product = products.find((entry) => entry._id === item.product);

      if (!(Number(item.quantity) > 0)) {
        Swal.fire(
          "Invalid quantity",
          `Quantity for ${product?.name || "the product"} must be greater than 0.`,
          "warning",
        );
        return;
      }

      if (item.unitPrice === "" || !(Number(item.unitPrice) >= 0)) {
        Swal.fire(
          "Invalid price",
          `Please enter a valid unit price for ${product?.name || "the product"}.`,
          "warning",
        );
        return;
      }

      if (product && Number(item.quantity) > Number(product.availableQty || 0)) {
        Swal.fire(
          "Not enough stock",
          `${product.name} has only ${Number(product.availableQty || 0)} unit(s) available.`,
          "warning",
        );
        return;
      }
    }

    setSaving(true);

    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: form.customer,
          saleDate: form.saleDate,
          dueDate: form.dueDate,
          note: form.note,
          items: items.map((item) => ({
            product: item.product,
            quantity: Number(item.quantity),
            unitPrice: Number(item.unitPrice),
          })),
        }),
      });

      const data = await res.json();

      if (data.success) {
        setForm(createInitialForm());
        await Swal.fire(
          "Success",
          "Sale recorded and customer invoice created as unpaid",
          "success",
        );
        router.push(`/dashboard/sales/${data.data.sale._id}/bill`);
      } else {
        Swal.fire("Error", data.error || "Failed to record sale", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to record sale", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/dashboard/sales"
          className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          ← Back to Sales
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            New Sale
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Record a customer sale, adjust prices if needed, and create an
            unpaid customer invoice automatically.
          </p>
        </div>
      </div>

      <div className="card max-w-4xl">
        <h2 className="text-lg font-semibold mb-6 text-zinc-900 dark:text-zinc-50">
          Sale Details
        </h2>

        {loadingData ? (
          <p className="text-zinc-500 dark:text-zinc-400">
            Loading customers and products...
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Customer
                </label>
                <select
                  className="input-modern"
                  value={form.customer}
                  onChange={(e) => setField("customer", e.target.value)}
                  required
                >
                  <option value="">Select customer</option>
                  {customers.map((customer) => (
                    <option key={customer._id} value={customer._id}>
                      {customer.name} ({customer.phone})
                    </option>
                  ))}
                </select>
                {customers.length === 0 && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    No active customers found. Add a customer first.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Sale Date
                </label>
                <input
                  type="date"
                  className="input-modern"
                  value={form.saleDate}
                  onChange={(e) => handleSaleDateChange(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Payment Due Date
                </label>
                <input
                  type="date"
                  className="input-modern"
                  value={form.dueDate}
                  min={form.saleDate}
                  onChange={(e) => setField("dueDate", e.target.value)}
                  required
                />
              </div>
            </div>

            <p className="-mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Sale date is when the sale happened. Payment due date is the deadline
              for the customer to pay.
            </p>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Products
                  </label>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Price is filled from the product and can be edited for this
                    sale.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addItem}
                  className="text-sm font-semibold text-zinc-500 underline-offset-4 transition hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-50"
                >
                  + Add product
                </button>
              </div>

              <div className="space-y-3">
                {form.items.map((item, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 items-end gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-3 dark:border-zinc-800 dark:bg-zinc-800/60 md:grid-cols-12"
                  >
                    <div className="md:col-span-5">
                      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                        Product
                      </label>
                      <select
                        className="input-modern"
                        value={item.product}
                        onChange={(e) =>
                          setItem(index, "product", e.target.value)
                        }
                      >
                        <option value="">Select product</option>
                        {products.map((product) => (
                          <option key={product._id} value={product._id}>
                            {product.name} ({product.sku}) — $
                            {Number(product.price || 0).toLocaleString()} ·{" "}
                            {Number(product.availableQty || 0)} in stock
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                        Qty
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        className="input-modern"
                        value={item.quantity}
                        onChange={(e) =>
                          setItem(index, "quantity", e.target.value)
                        }
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                        Unit Price
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="input-modern"
                        value={item.unitPrice}
                        onChange={(e) =>
                          setItem(index, "unitPrice", e.target.value)
                        }
                        placeholder="0.00"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                        Line Total
                      </label>
                      <p className="px-3 py-2 text-sm font-medium text-zinc-800 dark:text-zinc-100">
                        {money(lineTotal(item))}
                      </p>
                    </div>

                    <div className="md:col-span-1">
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        disabled={form.items.length <= 1}
                        className="w-full py-2 text-sm font-medium text-rose-600 transition hover:text-rose-700 disabled:opacity-40 dark:text-rose-400 dark:hover:text-rose-300"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Note
              </label>
              <textarea
                className="input-modern"
                value={form.note}
                onChange={(e) => setField("note", e.target.value)}
                placeholder="Optional note about this sale"
                rows={2}
              />
            </div>

            <div className="flex flex-col gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                Total: {money(totalAmount)}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-6"
              >
                {saving ? "Saving..." : "Record Sale"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
