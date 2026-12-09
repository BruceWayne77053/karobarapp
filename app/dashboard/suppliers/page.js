"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";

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
        <h1 className="text-2xl font-bold text-zinc-900">Suppliers</h1>
        <p className="text-zinc-600">Manage your shop suppliers.</p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-zinc-200">
        <h2 className="text-lg font-semibold mb-4 text-zinc-900">Add Supplier</h2>
        <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Supplier Name
            </label>
            <input
              type="text"
              className="w-full border border-zinc-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter supplier name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Phone Number
            </label>
            <input
              type="text"
              className="w-full border border-zinc-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Initial Balance
            </label>
            <input
              type="number"
              step="0.01"
              className="w-full border border-zinc-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              placeholder="0"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white py-2 rounded hover:bg-zinc-800 transition font-medium disabled:opacity-50"
          >
            {loading ? "Adding..." : "Add Supplier"}
          </button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-zinc-200">
        <h2 className="text-lg font-semibold mb-4 text-zinc-900">Supplier List</h2>
        {suppliers.length === 0 ? (
          <p className="text-zinc-500">No suppliers found.</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200">
                <th className="p-3 text-sm font-semibold text-zinc-700">Name</th>
                <th className="p-3 text-sm font-semibold text-zinc-700">Phone</th>
                <th className="p-3 text-sm font-semibold text-zinc-700">
                  Initial Balance
                </th>
                <th className="p-3 text-sm font-semibold text-zinc-700">Status</th>
                <th className="p-3 text-sm font-semibold text-zinc-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => {
                const isEditing = editingId === supplier._id;
                if (isEditing) {
                  return (
                    <tr key={supplier._id} className="border-b border-zinc-100">
                      <td className="p-3">
                        <input
                          type="text"
                          className="w-full border border-zinc-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-black"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="text"
                          className="w-full border border-zinc-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-black"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          step="0.01"
                          className="w-full border border-zinc-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-black"
                          value={editBalance}
                          onChange={(e) => setEditBalance(e.target.value)}
                        />
                      </td>
                      <td className="p-3">
                        <select
                          className="border border-zinc-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-black"
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </td>
                      <td className="p-3 space-y-1">
                        <button
                          onClick={handleUpdate}
                          disabled={editLoading[supplier._id]}
                          className="w-full bg-green-600 text-white py-1 px-2 rounded text-sm hover:bg-green-700 transition disabled:opacity-50"
                        >
                          {editLoading[supplier._id] ? "Saving..." : "Save"}
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="w-full bg-zinc-500 text-white py-1 px-2 rounded text-sm hover:bg-zinc-600 transition"
                        >
                          Cancel
                        </button>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={supplier._id} className="border-b border-zinc-100">
                    <td className="p-3 text-sm text-zinc-700">{supplier.name}</td>
                    <td className="p-3 text-sm text-zinc-600">{supplier.phone}</td>
                    <td className="p-3 text-sm text-zinc-600">
                      {Number(supplier.initialBalance || 0).toLocaleString()}
                    </td>
                    <td className="p-3 text-sm text-zinc-600">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          supplier.status === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {supplier.status}
                      </span>
                    </td>
                    <td className="p-3 space-y-1">
                      <button
                        onClick={() => startEdit(supplier)}
                        className="w-full bg-blue-600 text-white py-1 px-2 rounded text-sm hover:bg-blue-700 transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(supplier._id)}
                        disabled={editLoading[supplier._id]}
                        className="w-full bg-red-600 text-white py-1 px-2 rounded text-sm hover:bg-red-700 transition disabled:opacity-50"
                      >
                        {editLoading[supplier._id] ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
