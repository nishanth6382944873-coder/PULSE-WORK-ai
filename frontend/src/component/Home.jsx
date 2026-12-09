import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/authState";
import { employeesApi, projectsApi, uploadApi, usersApi } from "../services/api";
import { useSocket } from "../context/socketState";
import ActivityFeed from "./ActivityFeed";

function Home() {
  const { user, logout } = useAuth();
  const { activities } = useSocket();
  const latestActivity = activities[0] || null;
  const latestActivityId = latestActivity?._id || null;
  const [summary, setSummary] = useState({
    projects: [],
    usersCount: 0,
    filesCount: 0,
    employeesCount: 0,
  });

  useEffect(() => {
    if (!latestActivity?.action) return;
    const action = latestActivity.action;
    setSummary((prev) => {
      if (action === "user_created") {
        return { ...prev, usersCount: prev.usersCount + 1 };
      }
      if (action === "user_deleted") {
        return { ...prev, usersCount: Math.max(0, prev.usersCount - 1) };
      }
      if (action === "file_uploaded") {
        return { ...prev, filesCount: prev.filesCount + 1 };
      }
      if (action === "file_deleted") {
        return { ...prev, filesCount: Math.max(0, prev.filesCount - 1) };
      }
      return prev;
    });
  }, [latestActivityId, latestActivity?.action]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      projectsApi.list(),
      usersApi.list(),
      uploadApi.list(),
      employeesApi.list(),
    ]).then(([projRes, userRes, fileRes, empRes]) => {
      if (!active) return;
      setSummary({
        projects:
          projRes.status === "fulfilled" && Array.isArray(projRes.value.data?.data)
            ? projRes.value.data.data
            : [],
        usersCount:
          userRes.status === "fulfilled" && Array.isArray(userRes.value.data?.data)
            ? userRes.value.data.data.length
            : 0,
        filesCount:
          fileRes.status === "fulfilled" && Array.isArray(fileRes.value.data?.data)
            ? fileRes.value.data.data.length
            : 0,
        employeesCount:
          empRes.status === "fulfilled" && Array.isArray(empRes.value.data)
            ? empRes.value.data.length
            : 0,
      });
    });
    return () => {
      active = false;
    };
  }, [latestActivityId]);

  const activeProjects = summary.projects.filter((p) => p.status !== "Completed").length;
  const stats = [
    { label: "Total Projects", value: summary.projects.length, sub: `${activeProjects} open`, to: "/projects" },
    { label: "Database Users", value: summary.usersCount, sub: "MongoDB pulse-work", to: "/users" },
    { label: "Uploaded Media", value: summary.filesCount, sub: "Cloudinary assets", to: "/upload" },
    { label: "Employees", value: summary.employeesCount, sub: "Directory contacts", to: "/employees" },
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-2">
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              Pulse Work Dashboard
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Welcome back, {user?.name || "User"}
            </h1>
            <p className="text-sm text-slate-600">
              You are signed in as{" "}
              <span className="font-semibold text-slate-800">{user?.email}</span>. Manage your
              projects, users, employees, and Cloudinary media below.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/projects"
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:opacity-95"
            >
              Open Projects
            </Link>
            <Link
              to="/upload"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Upload Media
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((stat) => (
            <Link
              key={stat.label}
              to={stat.to}
              className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stat.value}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{stat.sub}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="space-y-4 p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Authenticated Session
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
              <p className="mt-0.5 text-sm text-slate-600">{user?.email}</p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Role: <span className="uppercase text-indigo-600">{user?.role}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Projects</h2>
            <Link to="/projects" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all →
            </Link>
          </div>
          {summary.projects.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              No projects saved yet.{" "}
              <Link to="/projects" className="font-semibold text-indigo-600 hover:underline">
                Create one
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {summary.projects.slice(0, 4).map((proj) => (
                <div
                  key={proj._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{proj.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Priority: {proj.priority || "Medium"}
                      {proj.dueDate ? ` · Due ${proj.dueDate}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                    {proj.status || (proj.done ? "Completed" : "Todo")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ActivityFeed limit={10} title="Recent Workspace Activity (Real-Time)" />
    </div>
  );
}

export default Home;
