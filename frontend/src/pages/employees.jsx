import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { employeesApi } from "../services/api";

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("All");
  const [viewMode, setViewMode] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function loadEmployees() {
    setLoading(true);
    setError("");
    employeesApi
      .list()
      .then((res) => {
        setEmployees(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        setError("Failed to fetch employees.");
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(() => {
    employeesApi
      .list()
      .then((res) => {
        setEmployees(Array.isArray(res.data) ? res.data : []);
        setError("");
      })
      .catch(() => {
        setError("Failed to fetch employees.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const cities = useMemo(() => {
    const unique = new Set(employees.map((e) => e.address?.city).filter(Boolean));
    return ["All", ...Array.from(unique).sort()];
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return employees.filter((user) => {
      const matchesCity = cityFilter === "All" || user.address?.city === cityFilter;
      const matchesQuery =
        !query ||
        (user.name || "").toLowerCase().includes(query) ||
        (user.email || "").toLowerCase().includes(query) ||
        (user.company?.name || "").toLowerCase().includes(query);
      return matchesCity && matchesQuery;
    });
  }, [employees, search, cityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Employees Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Showing {filteredEmployees.length} of {employees.length} contacts
          </p>
        </div>
        <button
          type="button"
          onClick={loadEmployees}
          disabled={loading}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Loading..." : "Refresh List"}
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or company..."
            aria-label="Search employees"
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:min-w-60"
          />

          <select
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {cities.map((city) => (
              <option key={city} value={city}>
                {city === "All" ? "All Cities" : city}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 self-end rounded-xl bg-slate-100 p-1 sm:self-auto">
          {["grid", "table"].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition cursor-pointer ${
                viewMode === mode
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadEmployees}
            className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading && employees.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-10 w-10 rounded-xl bg-slate-200" />
              <div className="mt-3 h-4 w-1/2 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No employees match your filter.
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredEmployees.map((user) => (
            <div
              key={user.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-sm">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate font-semibold text-slate-900">{user.name}</h2>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {user.address?.city || "Remote"}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm text-indigo-600">{user.email}</p>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {user.company?.name || "Team"} · {user.phone}
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <Link
                  to={`/employees/${user.id}`}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  View Profile &amp; Tasks →
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{user.name}</td>
                  <td className="px-4 py-3 text-slate-600">{user.email}</td>
                  <td className="px-4 py-3 text-slate-600">{user.company?.name}</td>
                  <td className="px-4 py-3 text-slate-600">{user.address?.city}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/employees/${user.id}`}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Employees;
