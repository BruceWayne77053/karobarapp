"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Link from "next/link";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rowLoading, setRowLoading] = useState({});

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  async function fetchProducts() {
    setLoading(true);
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setProducts(data.data);
      } else {
        Swal.fire("Error", data.error || "Failed to load products", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to load products", "error");
    } finally {
      setLoading(false);
    }
  }

  async function fetchCategories() {
    try {
      const res = await fetch("/api/categories", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setCategories(data.data);
      }
    } catch (err) {
      // categories are optional for display
    }
  }

  function categoryName(cid) {
    const cat = categories.find((c) => c.id === cid);
    return cat ? cat.name : cid;
  }

  async function handleDelete(productId) {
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

    setRowLoading({ [productId]: true });

    try {
      const res = await fetch("/api/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: productId }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Product deleted successfully", "success");
        fetchProducts();
      } else {
        Swal.fire("Error", data.error || "Failed to delete product", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to delete product", "error");
    } finally {
      setRowLoading({});
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Products</h1>
          <p className="mt-1 text-sm text-zinc-500">Manage your shop products.</p>
        </div>
        <Link
          href="/dashboard/products/add"
          className="btn-primary"
        >
          Add Product
        </Link>
      </div>

      {loading ? (
        <p className="text-zinc-500">Loading products...</p>
      ) : (
        <div className="card">
          <h2 className="text-base font-semibold mb-4 text-zinc-900">Product List</h2>
          {products.length === 0 ? (
            <p className="text-zinc-500">No products found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200">
                    <th className="p-3 text-sm font-semibold text-zinc-700">Image</th>
                    <th className="p-3 text-sm font-semibold text-zinc-700">SKU</th>
                    <th className="p-3 text-sm font-semibold text-zinc-700">Name</th>
                    <th className="p-3 text-sm font-semibold text-zinc-700">Price</th>
                    <th className="p-3 text-sm font-semibold text-zinc-700">Available Qty</th>
                    <th className="p-3 text-sm font-semibold text-zinc-700">Category</th>
                    <th className="p-3 text-sm font-semibold text-zinc-700">Status</th>
                    <th className="p-3 text-sm font-semibold text-zinc-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product._id} className="border-b border-zinc-100">
                      <td className="p-3">
                        <div className="flex gap-1">
                          {(product.images || []).slice(0, 4).map((url, i) => (
                            <img
                              key={i}
                              src={url}
                              alt=""
                              className="h-10 w-10 rounded-lg border border-zinc-200 object-cover"
                            />
                          ))}
                          {(product.images || []).length > 4 && (
                            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                              +{(product.images || []).length - 4}
                            </span>
                          )}
                          {(product.images || []).length === 0 && (
                            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-zinc-50 text-xs text-zinc-400">
                              —
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-sm text-zinc-600 font-mono">
                        {product.sku}
                      </td>
                      <td className="p-3 text-sm text-zinc-700">
                        {product.name}
                      </td>
                      <td className="p-3 text-sm text-zinc-700">
                        ${Number(product.price || 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-sm">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            Number(product.availableQty || 0) > 0
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {Number(product.availableQty || 0)}
                        </span>
                      </td>
                      <td className="p-3 text-sm text-zinc-600">
                        {categoryName(product.cid)}
                      </td>
                      <td className="p-3 text-sm">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            product.status === "active"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td className="p-3 space-y-1">
                        <Link
                          href={`/dashboard/products/${product._id}/edit`}
                          className="btn-info btn-sm w-full"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDelete(product._id)}
                          disabled={rowLoading[product._id]}
                          className="btn-danger btn-sm w-full"
                        >
                          {rowLoading[product._id] ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
