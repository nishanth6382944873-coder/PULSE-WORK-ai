import { useEffect, useMemo, useState } from "react";
import { projectsApi } from "../services/api";

const STATUS_OPTIONS = ["Todo", "In Progress", "Completed"];
const PRIORITY_OPTIONS = ["Low", "Medium", "High"];

const STATUS_BADGE = {
  Todo: "bg-slate-100 text-slate-700",
  "In Progress": "bg-amber-50 text-amber-700",
  Completed: "bg-emerald-50 text-emerald-700",
};

const PRIORITY_BADGE = {
  High: "bg-rose-50 text-rose-700",
  Medium: "bg-indigo-50 text-indigo-700",
  Low: "bg-slate-100 text-slate-600",
};

function Projects() {
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [status, setStatus] = useState("Todo");
  const [dueDate, setDueDate] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    projectsApi
      .list()
      .then((res) => {
        setProjects(Array.isArray(res.data?.data) ? res.data.data : []);
        setError("");
      })
      .catch(() => {
        setError("Could not load projects (check that backend is running on port 5000).");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  function resetForm() {
    setName("");
    setDescription("");
    setPriority("Medium");
    setStatus("Todo");
    setDueDate("");
    setEditingId(null);
    setShowForm(false);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      priority,
      status,
      dueDate,
    };

    setError("");
    setSaving(true);

    const request = editingId
      ? projectsApi.update(editingId, payload)
      : projectsApi.create(payload);

    request
      .then((res) => {
        const saved = res.data?.data;
        if (saved) {
          if (editingId) {
            setProjects((prev) => prev.map((p) => (p._id === editingId ? saved : p)));
          } else {
            setProjects((prev) => [saved, ...prev]);
          }
        }
        resetForm();
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Failed to save project.");
      })
      .finally(() => {
        setSaving(false);
      });
  }

  function startEdit(project) {
    setEditingId(project._id);
    setName(project.name || "");
    setDescription(project.description || "");
    setPriority(project.priority || "Medium");
    setStatus(project.status || (project.done ? "Completed" : "Todo"));
    setDueDate(project.dueDate || "");
    setShowForm(true);
    setError("");
  }

  function handleStatusChange(projectId, nextStatus) {
    setError("");
    projectsApi
      .update(projectId, { status: nextStatus })
      .then((res) => {
        const updated = res.data?.data;
        if (updated) {
          setProjects((prev) => prev.map((p) => (p._id === projectId ? updated : p)));
        }
      })
      .catch(() => {
        setError("Failed to update project status.");
      });
  }

  function handleDelete(id) {
    setError("");
    projectsApi
      .remove(id)
      .then(() => {
        setProjects((prev) => prev.filter((p) => p._id !== id));
        setConfirmDeleteId(null);
        if (editingId === id) resetForm();
      })
      .catch(() => {
        setError("Failed to delete project.");
      });
  }

  const counts = useMemo(() => {
    const map = { All: projects.length, Todo: 0, "In Progress": 0, Completed: 0 };
    for (const p of projects) {
      const s = p.status || (p.done ? "Completed" : "Todo");
      if (map[s] !== undefined) map[s] += 1;
    }
    return map;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((proj) => {
      const currentStatus = proj.status || (proj.done ? "Completed" : "Todo");
      const currentPriority = proj.priority || "Medium";
      const matchStatus = statusFilter === "All" || currentStatus === statusFilter;
      const matchPriority = priorityFilter === "All" || currentPriority === priorityFilter;
      const matchQuery =
        !query ||
        (proj.name || "").toLowerCase().includes(query) ||
        (proj.description || "").toLowerCase().includes(query);
      return matchStatus && matchPriority && matchQuery;
    });
  }, [projects, search, statusFilter, priorityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            Organize tasks by priority, status, and due date.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:opacity-95 cursor-pointer"
        >
          {showForm ? "Close Form" : "+ New Project"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {["All", ...STATUS_OPTIONS].map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
              statusFilter === key
                ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                : "border-slate-200/80 bg-white hover:border-slate-300"
            }`}
          >
            <p className="text-xs font-medium text-slate-500">{key}</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{counts[key]}</p>
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? "Edit Project" : "Create New Project"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="proj-name" className="block text-sm font-medium text-slate-700">
                Project Title *
              </label>
              <input
                id="proj-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Customer Portal v2"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="proj-desc" className="block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="proj-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of goals or deliverables..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label htmlFor="proj-status" className="block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="proj-priority" className="block text-sm font-medium text-slate-700">
                  Priority
                </label>
                <select
                  id="proj-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="proj-due" className="block text-sm font-medium text-slate-700">
                  Due Date
                </label>
                <input
                  id="proj-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : editingId ? "Update Project" : "Create Project"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects by title or description..."
          aria-label="Search projects"
          className="flex-1 rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Priorities</option>
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt} Priority
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      {loading && projects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No matching projects found.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredProjects.map((project) => {
            const currentStatus = project.status || (project.done ? "Completed" : "Todo");
            const currentPriority = project.priority || "Medium";
            return (
              <article
                key={project._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-indigo-200"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2
                      className={`text-base font-semibold ${
                        currentStatus === "Completed"
                          ? "text-slate-400 line-through"
                          : "text-slate-900"
                      }`}
                    >
                      {project.name}
                    </h2>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        STATUS_BADGE[currentStatus] || STATUS_BADGE.Todo
                      }`}
                    >
                      {currentStatus}
                    </span>
                  </div>

                  {project.description && (
                    <p className="mt-2 text-sm text-slate-600">{project.description}</p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-semibold ${
                        PRIORITY_BADGE[currentPriority] || PRIORITY_BADGE.Medium
                      }`}
                    >
                      {currentPriority}
                    </span>
                    {project.dueDate && (
                      <span className="text-slate-500">Due {project.dueDate}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Change status for ${project.name}`}
                      value={currentStatus}
                      onChange={(e) => handleStatusChange(project._id, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => startEdit(project)}
                      className="rounded-lg px-2 py-1 font-semibold text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                    >
                      Edit
                    </button>

                    {confirmDeleteId === project._id ? (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(project._id)}
                          className="rounded-lg bg-rose-600 px-2 py-1 font-semibold text-white cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(project._id)}
                        className="rounded-lg px-2 py-1 font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Projects;
