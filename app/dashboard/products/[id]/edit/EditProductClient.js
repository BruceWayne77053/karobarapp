"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ImageUploader from "../../ImageUploader";

export default function EditProductClient({ id }) {
  const router = useRouter();

  const [categories, setCategories] = useState([]);
  const [product, setProduct] = useState(null);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    price: "",
    details: "",
    cid: "",
    status: "active",
    images: [],
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return undefined;

    let ignore = false;

    async function loadData() {
      const [categoriesRes, productsRes] = await Promise.all([
        fetch("/api/categories", { cache: "no-store" }),
        fetch("/api/products", { cache: "no-store" }),
      ]);

      const categoriesData = await categoriesRes.json();
      const productsData = await productsRes.json();

      return { categoriesData, productsData };
    }

    loadData()
      .then(({ categoriesData, productsData }) => {
        if (ignore) return;

        if (categoriesData.success) {
          setCategories(categoriesData.data);
        }

        if (!productsData.success) {
          throw new Error(productsData.error || "Failed to load product");
        }

        const found = productsData.data.find((x) => x._id === id) || null;
        setProduct(found);

        if (found) {
          setForm({
            sku: found.sku || "",
            name: found.name || "",
            price: found.price || "",
            details: found.details || "",
            cid: found.cid || "",
            status: found.status || "active",
            images:
              Array.isArray(found.images) && found.images.length > 0
                ? [...found.images]
                : [],
          });
        }
      })
      .catch((err) => {
        if (!ignore) {
          Swal.fire("Error", err.message || "Failed to load product", "error");
        }
      });

    return () => {
      ignore = true;
    };
  }, [id]);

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
    setSaving(true);
    try {
      const images = form.images
        .map((url) => url.trim())
        .filter((url) => url.length > 0);

      const res = await fetch("/api/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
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
        Swal.fire("Success", "Product updated successfully", "success");
        router.push("/dashboard/products");
      } else {
        Swal.fire("Error", data.error || "Failed to update product", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to update product", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to delete this product?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch("/api/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Product deleted successfully", "success");
        router.push("/dashboard/products");
      } else {
        Swal.fire("Error", data.error || "Failed to delete product", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to delete product", "error");
    } finally {
      setDeleting(false);
    }
  }

  if (!product) {
    return (
      <div className="p-8 text-zinc-600 dark:text-zinc-400">
        <p>Loading product...</p>
      </div>
    );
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
            Edit Product
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Update details, pricing and images for this product.
          </p>
        </div>
      </div>

      <div className="card max-w-2xl">
        <h2 className="text-lg font-semibold mb-6 text-zinc-900 dark:text-zinc-50">
          Edit {product.name}
        </h2>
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

          <div className="pt-4 flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex-1"
            >
              {saving ? "Saving..." : "Update Product"}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="btn-danger"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
