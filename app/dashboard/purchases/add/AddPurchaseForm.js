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

export default function AddPurchasePage() {
  const router = useRouter();
  const today = toInputDate(new Date());

  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    supplier: "",
    purchaseDate: today,
    dueDate: addDays(today, 30),
    note: "",
    items: [{ product: "", quantity: "1", unitCost: "" }],
  });

  async function loadFormData() {
    const [suppliersRes, productsRes] = await Promise.all([
      fetch("/api/suppliers", { cache: "no-store" }),
      fetch("/api/products", { cache: "no-store" }),
    ]);

    const suppliersData = await suppliersRes.json();
    const productsData = await productsRes.json();

    return { suppliersData, productsData };
  }

  useEffect(() => {
    let ignore = false;

    loadFormData()
      .then(({ suppliersData, productsData }) => {
        if (ignore) return;

        if (suppliersData.success) {
          setSuppliers(
            suppliersData.data.filter(
              (supplier) => supplier.status === "active",
            ),
          );
        }

        if (productsData.success) {
          setProducts(productsData.data);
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

  function handlePurchaseDateChange(value) {
    setForm((prev) => ({
      ...prev,
      purchaseDate: value,
      dueDate: value ? addDays(value, 30) : prev.dueDate,
    }));
  }

  function setItem(index, field, value) {
    setForm((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: value };
      return { ...prev, items };
    });
  }

  function addItem() {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { product: "", quantity: "1", unitCost: "" }],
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
    const cost = Number(item.unitCost);
    if (!Number.isFinite(qty) || !Number.isFinite(cost)) return 0;
    return qty * cost;
  }

  const totalAmount = form.items.reduce(
    (sum, item) => sum + lineTotal(item),
    0,
  );

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.supplier) {
      Swal.fire("Missing supplier", "Please select a supplier.", "warning");
      return;
    }

    const items = form.items.filter((item) => item.product);

    if (items.length === 0) {
      Swal.fire("No products", "Please add at least one product.", "warning");
      return;
    }

    for (const item of items) {
      if (!(Number(item.quantity) > 0)) {
        Swal.fire("Invalid quantity", "Quantity must be greater than 0.", "warning");
        return;
      }
      if (!(Number(item.unitCost) >= 0) || item.unitCost === "") {
        Swal.fire("Invalid cost", "Please enter a valid unit cost.", "warning");
        return;
      }
    }

    setSaving(true);

    try {
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplier: form.supplier,
          purchaseDate: form.purchaseDate,
          dueDate: form.dueDate,
          note: form.note,
          items: items.map((item) => ({
            product: item.product,
            quantity: Number(item.quantity),
            unitCost: Number(item.unitCost),
          })),
        }),
      });

      const data = await res.json();

      if (data.success) {
        await Swal.fire("Success", "Purchase recorded successfully", "success");
        router.push(`/dashboard/purchases/${data.data.purchase._id}/bill`);
      } else {
        Swal.fire("Error", data.error || "Failed to record purchase", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to record purchase", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/dashboard/purchases"
          className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 dark:text-zinc-400 transition hover:text-zinc-900 dark:hover:text-zinc-50"
        >
          ← Back to Purchases
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            New Purchase
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Add products, quantities and costs — stock and a supplier bill are
            created automatically.
          </p>
        </div>
      </div>

      <div className="card max-w-4xl">
        <h2 className="text-lg font-semibold mb-6 text-zinc-900 dark:text-zinc-50">
          Purchase Details
        </h2>

        {loadingData ? (
          <p className="text-zinc-500 dark:text-zinc-400">Loading suppliers and products...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Supplier
                </label>
                <select
                  className="input-modern"
                  value={form.supplier}
                  onChange={(e) => setField("supplier", e.target.value)}
                  required
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier._id} value={supplier._id}>
                      {supplier.name} ({supplier.phone})
                    </option>
                  ))}
                </select>
                {suppliers.length === 0 && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    No active suppliers found. Add a supplier first.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Purchase Date
                </label>
                <input
                  type="date"
                  className="input-modern"
                  value={form.purchaseDate}
                  onChange={(e) => handlePurchaseDateChange(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Bill Due Date
                </label>
                <input
                  type="date"
                  className="input-modern"
                  value={form.dueDate}
                  onChange={(e) => setField("dueDate", e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Products
                </label>
                <button
                  type="button"
                  onClick={addItem}
                  className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 underline-offset-4 transition hover:text-zinc-900 dark:hover:text-zinc-50 hover:underline"
                >
                  + Add product
                </button>
              </div>

              <div className="space-y-3">
                {form.items.map((item, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 items-end gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-800/60 p-3 md:grid-cols-12"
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
                            {product.name} ({product.sku})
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
                        Unit Cost
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="input-modern"
                        value={item.unitCost}
                        onChange={(e) =>
                          setItem(index, "unitCost", e.target.value)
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
                        className="w-full py-2 text-sm font-medium text-rose-600 dark:text-rose-400 transition hover:text-rose-700 dark:hover:text-rose-300 disabled:opacity-40"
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
                placeholder="Optional note about this purchase"
                rows={2}
              />
            </div>

            <div className="flex flex-col gap-3 border-t border-zinc-200 dark:border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                Total: {money(totalAmount)}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-6"
              >
                {saving ? "Saving..." : "Record Purchase"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
