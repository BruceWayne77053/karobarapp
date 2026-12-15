"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  ActionButton,
  ActionGroup,
} from "../../components/TableActions";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("active");
  const [id, setId] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [editLoading, setEditLoading] = useState({});

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    try {
      const res = await fetch("/api/categories", {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.success) {
        setCategories(data.data);
      } else {
        Swal.fire("Error", data.error || "Failed to load categories", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to load categories", "error");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, name, status }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Category added successfully", "success");
        setName("");
        setId("");
        setStatus("active");
        fetchCategories();
      } else {
        Swal.fire("Error", data.error || "Failed to add category", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to add category", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(e) {
    e.preventDefault();
    setEditLoading({ [editingId]: true });

    try {
      const res = await fetch("/api/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingId, name: editName, status: editStatus }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Category updated successfully", "success");
        setEditingId(null);
        fetchCategories();
      } else {
        Swal.fire("Error", data.error || "Failed to update category", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to update category", "error");
    } finally {
      setEditLoading({});
    }
  }

  async function handleDelete(categoryId) {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to deactivate this category?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, deactivate",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) {
      return;
    }

    setEditLoading({ [categoryId]: true });

    try {
      const res = await fetch("/api/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: categoryId }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Category deactivated successfully", "success");
        fetchCategories();
      } else {
        Swal.fire("Error", data.error || "Failed to deactivate category", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to deactivate category", "error");
    } finally {
      setEditLoading({});
    }
  }

  function startEdit(cat) {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditStatus(cat.status);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditStatus("active");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Categories</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Manage your shop categories.
        </p>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold mb-4 text-zinc-900 dark:text-zinc-50">Add Category</h2>
        <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              ID
            </label>
            <input
              type="text"
              className="input-modern"
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="Enter category ID"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Category Name
            </label>
            <input
              type="text"
              className="input-modern"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter category name"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Status
            </label>
            <select
              className="input-modern"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? "Adding..." : "Add Category"}
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold mb-4 text-zinc-900 dark:text-zinc-50">Category List</h2>
        {categories.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400">No categories found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">ID</th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Name</th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Status</th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right w-px whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => {
                  const isEditing = editingId === cat.id;
                  if (isEditing) {
                    return (
                      <tr key={cat.id} className="border-b border-zinc-100 dark:border-zinc-800">
                        <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400">{cat.id}</td>
                        <td className="p-3">
                          <input
                            type="text"
                            className="input-modern input-sm"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                          />
                        </td>
                        <td className="p-3">
                          <select
                            className="input-modern input-sm"
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value)}
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <ActionGroup>
                            <ActionButton
                              onClick={handleUpdate}
                              icon="save"
                              label="Save changes"
                              tone="success"
                              loading={Boolean(editLoading[cat.id])}
                            />
                            <ActionButton
                              onClick={cancelEdit}
                              icon="cancel"
                              label="Cancel editing"
                              tone="neutral"
                            />
                          </ActionGroup>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={cat.id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400">{cat.id}</td>
                      <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300">{cat.name}</td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            cat.status === "active"
                              ? "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                          }`}
                        >
                          {cat.status}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <ActionGroup>
                          <ActionButton
                            onClick={() => startEdit(cat)}
                            icon="edit"
                            label="Edit category"
                            tone="info"
                          />
                          <ActionButton
                            onClick={() => handleDelete(cat.id)}
                            icon="delete"
                            label="Deactivate category"
                            tone="danger"
                            loading={Boolean(editLoading[cat.id])}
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
