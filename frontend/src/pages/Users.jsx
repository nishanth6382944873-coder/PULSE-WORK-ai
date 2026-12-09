import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { usersApi } from "../services/api";
import { useAuth } from "../context/authState";
import { useSocket } from "../context/socketState";

const userSchema = z.object({
  name: z.string().min(2, { error: "Name must be at least 2 characters" }),
  email: z.email({ error: "Enter a valid email address" }),
  role: z.enum(["user", "admin"]),
});

function Users() {
  const { user: currentUser } = useAuth();
  const { activities } = useSocket();
  const latestActivity = activities[0] || null;
  const isAdmin = currentUser?.role === "admin";
  const [users, setUsers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: { name: "", email: "", role: "user" },
  });

  useEffect(() => {
    if (latestActivity?.type === "admin") {
      usersApi
        .list()
        .then((res) => {
          if (Array.isArray(res.data?.data)) {
            setUsers(res.data.data);
          }
        })
        .catch(() => {});
    }
  }, [latestActivity]);

  function loadUsers() {
    setLoading(true);
    setError("");
    usersApi
      .list()
      .then((res) => {
        setUsers(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch(() => {
        setError("Could not connect to server (make sure backend is running on port 5000).");
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(() => {
    usersApi
      .list()
      .then((res) => {
        setUsers(Array.isArray(res.data?.data) ? res.data.data : []);
        setError("");
      })
      .catch(() => {
        setError("Could not connect to server (make sure backend is running on port 5000).");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  function clearEditing() {
    setEditingId(null);
    reset({ name: "", email: "", role: "user" });
  }

  function onSubmitUser(data) {
    setMessage("");
    setError("");
    setSaving(true);

    const request = editingId
      ? usersApi.update(editingId, data)
      : usersApi.create(data);

    request
      .then((res) => {
        const savedUser = res.data?.data;
        if (savedUser) {
          if (editingId) {
            setUsers((prev) => prev.map((u) => (u._id === editingId ? savedUser : u)));
            setMessage("User updated successfully!");
          } else {
            setUsers((prev) => [savedUser, ...prev]);
            setMessage("User added successfully!");
          }
        }
        clearEditing();
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Failed to save user.");
      })
      .finally(() => {
        setSaving(false);
      });
  }

  function startEditUser(user) {
    setEditingId(user._id);
    setValue("name", user.name || "");
    setValue("email", user.email || "");
    setValue("role", user.role === "admin" ? "admin" : "user");
    setMessage("");
    setError("");
  }

  function handleDeleteUser(id) {
    setMessage("");
    setError("");
    usersApi
      .remove(id)
      .then(() => {
        setUsers((prev) => prev.filter((u) => u._id !== id));
        setConfirmDeleteId(null);
        if (editingId === id) clearEditing();
      })
      .catch(() => {
        setError("Failed to delete user.");
      });
  }

  const roleCounts = useMemo(() => {
    const counts = { all: users.length, admin: 0, user: 0 };
    for (const u of users) {
      if (u.role === "admin") counts.admin += 1;
      else counts.user += 1;
    }
    return counts;
  }, [users]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const matchesQuery =
        !query ||
        (u.name || "").toLowerCase().includes(query) ||
        (u.email || "").toLowerCase().includes(query);
      return matchesRole && matchesQuery;
    });
  }, [users, search, roleFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Users</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, filter, and edit accounts stored in MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {isAdmin ? (
        <form
          onSubmit={handleSubmit(onSubmitUser)}
          noValidate
          className={`space-y-4 rounded-2xl border bg-white p-6 shadow-sm transition ${
            editingId ? "border-indigo-300 ring-2 ring-indigo-500/10" : "border-slate-200/80"
          }`}
        >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? "Edit User" : "Add New User"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={clearEditing}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="user-name" className="block text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              id="user-name"
              type="text"
              placeholder="e.g. John Doe"
              {...register("name")}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="user-email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="user-email"
              type="email"
              placeholder="john@example.com"
              {...register("email")}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="user-role" className="block text-sm font-medium text-slate-700">
              Role
            </label>
            <select
              id="user-role"
              {...register("role")}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              <option value="user">user</option>
              <option value="admin">admin</option>
            </select>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm text-emerald-700">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Saving..." : editingId ? "Update User" : "Add User"}
        </button>
      </form>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-4 text-sm text-amber-800">
          <span className="font-semibold">Read-only access:</span> Only <span className="font-semibold">admin</span> users can add, edit, or delete users.
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["all", "admin", "user"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                roleFilter === r
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {r} ({roleCounts[r]})
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email..."
          aria-label="Search users"
          className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-64"
        />
      </div>

      {loading && users.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
          Loading users...
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No matching users found.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredUsers.map((user) => (
            <div
              key={user._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-indigo-200"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
                  {(user.name || "U")[0].toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-900">{user.name}</p>
                    <span
                      className={
                        user.role === "admin"
                          ? "rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700"
                          : "rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                      }
                    >
                      {user.role}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">{user.email}</p>
                </div>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditUser(user)}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 cursor-pointer"
                  >
                    Edit
                  </button>
                  {currentUser?.id !== user._id &&
                    (confirmDeleteId === user._id ? (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user._id)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(user._id)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Users;
