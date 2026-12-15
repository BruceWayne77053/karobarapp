"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  ActionButton,
  ActionGroup,
} from "../../components/TableActions";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [initialBalance, setInitialBalance] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editBalance, setEditBalance] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [editLoading, setEditLoading] = useState({});

  useEffect(() => {
    fetchSuppliers();
  }, []);

  async function fetchSuppliers() {
    try {
      const res = await fetch("/api/suppliers", {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.success) {
        setSuppliers(data.data);
      } else {
        Swal.fire("Error", data.error || "Failed to load suppliers", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to load suppliers", "error");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, initialBalance }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Supplier added successfully", "success");
        setName("");
        setPhone("");
        setInitialBalance("");
        fetchSuppliers();
      } else {
        Swal.fire("Error", data.error || "Failed to add supplier", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to add supplier", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(e) {
    e.preventDefault();
    setEditLoading({ [editingId]: true });

    try {
      const res = await fetch("/api/suppliers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _id: editingId,
          name: editName,
          phone: editPhone,
          initialBalance: editBalance,
          status: editStatus,
        }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Supplier updated successfully", "success");
        setEditingId(null);
        fetchSuppliers();
      } else {
        Swal.fire("Error", data.error || "Failed to update supplier", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to update supplier", "error");
    } finally {
      setEditLoading({});
    }
  }

  async function handleDelete(supplierId) {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to deactivate this supplier?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, deactivate",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) {
      return;
    }

    setEditLoading({ [supplierId]: true });

    try {
      const res = await fetch("/api/suppliers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: supplierId }),
      });

      const data = await res.json();

      if (data.success) {
        Swal.fire("Success", "Supplier deactivated successfully", "success");
        fetchSuppliers();
      } else {
        Swal.fire("Error", data.error || "Failed to deactivate supplier", "error");
      }
    } catch (err) {
      Swal.fire("Error", err.message || "Failed to deactivate supplier", "error");
    } finally {
      setEditLoading({});
    }
  }

  function startEdit(supplier) {
    setEditingId(supplier._id);
    setEditName(supplier.name);
    setEditPhone(supplier.phone);
    setEditBalance(supplier.initialBalance);
    setEditStatus(supplier.status);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditPhone("");
    setEditBalance("");
    setEditStatus("active");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Suppliers</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Manage your shop suppliers.</p>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold mb-4 text-zinc-900 dark:text-zinc-50">Add Supplier</h2>
        <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Supplier Name
            </label>
            <input
              type="text"
              className="input-modern"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter supplier name"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Phone Number
            </label>
            <input
              type="text"
              className="input-modern"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Initial Balance
            </label>
            <input
              type="number"
              step="0.01"
              className="input-modern"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              placeholder="0"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? "Adding..." : "Add Supplier"}
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold mb-4 text-zinc-900 dark:text-zinc-50">Supplier List</h2>
        {suppliers.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400">No suppliers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Name</th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Phone</th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right">
                    Initial Balance
                  </th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Status</th>
                  <th className="p-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 text-right w-px whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((supplier) => {
                  const isEditing = editingId === supplier._id;
                  if (isEditing) {
                    return (
                      <tr key={supplier._id} className="border-b border-zinc-100 dark:border-zinc-800">
                        <td className="p-3">
                          <input
                            type="text"
                            className="input-modern input-sm"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            className="input-modern input-sm"
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            step="0.01"
                            className="input-modern input-sm text-right tabular-nums"
                            value={editBalance}
                            onChange={(e) => setEditBalance(e.target.value)}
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
                              loading={Boolean(editLoading[supplier._id])}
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
                    <tr key={supplier._id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="p-3 text-sm text-zinc-700 dark:text-zinc-300">{supplier.name}</td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400">{supplier.phone}</td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400 text-right whitespace-nowrap tabular-nums">
                        {Number(supplier.initialBalance || 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-sm text-zinc-600 dark:text-zinc-400">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            supplier.status === "active"
                              ? "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                          }`}
                        >
                          {supplier.status}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <ActionGroup>
                          <ActionButton
                            onClick={() => startEdit(supplier)}
                            icon="edit"
                            label="Edit supplier"
                            tone="info"
                          />
                          <ActionButton
                            onClick={() => handleDelete(supplier._id)}
                            icon="delete"
                            label="Deactivate supplier"
                            tone="danger"
                            loading={Boolean(editLoading[supplier._id])}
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
