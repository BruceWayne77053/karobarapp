"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ImageUploader from "../ImageUploader";

export default function AddProductPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    price: "",
    details: "",
    cid: "",
    status: "active",
    images: [],
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let ignore = false;

    async function loadCategories() {
      const res = await fetch("/api/categories", { cache: "no-store" });
      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to load categories");
      }

      return data.data;
    }

    loadCategories()
      .then((data) => {
        if (!ignore) setCategories(data);
      })
      .catch((err) => {
        if (!ignore) {
          Swal.fire("Error", err.message || "Failed to load categories", "error");
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function addImage(url) {
    setForm((prev) => {
      if (prev.images.includes(url)) return prev;
      return { ...prev, images: [...prev.images, url] };
    });
  }

  function removeImage(index) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const images = form.images
        .map((url) => url.trim())
        .filter((url) => url.length > 0);

      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: form.sku,
          name: form.name,
          price: Number(form.price),
          details: form.details,
          images,
          cid: form.cid,
          status: form.status,
        }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Product added successfully", "success");
        router.push("/dashboard/products");
      } else {
        Swal.fire("Error", data.error || "Failed to add product", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to add product", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/dashboard/products"
          className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 dark:text-zinc-400 transition hover:text-zinc-900 dark:hover:text-zinc-50"
        >
          ← Back to Products
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Add Product
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Create a product with pricing, category and images.
          </p>
        </div>
      </div>

      <div className="card max-w-2xl">
        <h2 className="text-lg font-semibold mb-6 text-zinc-900 dark:text-zinc-50">Product Details</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                SKU
              </label>
              <input
                type="text"
                className="input-modern"
                value={form.sku}
                onChange={(e) => setField("sku", e.target.value)}
                placeholder="e.g. PROD-001"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Name
              </label>
              <input
                type="text"
                className="input-modern"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="Product name"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Price
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="input-modern"
              value={form.price}
              onChange={(e) => setField("price", e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Details
            </label>
            <textarea
              className="input-modern"
              value={form.details}
              onChange={(e) => setField("details", e.target.value)}
              placeholder="Product description"
              rows={3}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Category
            </label>
            <select
              className="input-modern"
              value={form.cid}
              onChange={(e) => setField("cid", e.target.value)}
              required
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Status
            </label>
            <select
              className="input-modern"
              value={form.status}
              onChange={(e) => setField("status", e.target.value)}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <ImageUploader
            images={form.images}
            onAdd={addImage}
            onRemove={removeImage}
          />

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? "Adding..." : "Add Product"}
          </button>
        </form>
      </div>
    </div>
  );
}
