import { useMemo, useState } from "react";
import { useSocket } from "../context/socketState";

const TYPE_FILTERS = ["all", "admin", "team", "project", "task", "comment"];

const TYPE_STYLE = {
  admin: "bg-violet-100 text-violet-700",
  team: "bg-sky-100 text-sky-700",
  project: "bg-indigo-100 text-indigo-700",
  task: "bg-amber-100 text-amber-700",
  comment: "bg-emerald-100 text-emerald-700"
};

function ActivityFeed({ limit = 20, title = "Live Workspace Activity" }) {
  const { activities, status } = useSocket();
  const [filter, setFilter] = useState("all");

  const visibleActivities = useMemo(() => {
    const filtered =
      filter === "all" ? activities : activities.filter((a) => a.type === filter);
    return filtered.slice(0, limit);
  }, [activities, filter, limit]);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              status === "connected"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === "connected" ? "bg-emerald-500" : "bg-slate-400"
              }`}
            />
            {status === "connected" ? "Live" : "Offline"}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TYPE_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition cursor-pointer ${
                filter === t
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
        {visibleActivities.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 text-center text-xs text-slate-400">
            No workspace activities recorded yet.
          </p>
        ) : (
          visibleActivities.map((act) => (
            <div
              key={act._id}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      TYPE_STYLE[act.type] || "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {act.type}
                  </span>
                  <span className="text-xs font-semibold text-slate-800">
                    {act.performedByName || "System"}
                  </span>
                  {act.targetUserName && (
                    <span className="text-[11px] text-slate-500">
                      → {act.targetUserName}
                    </span>
                  )}
                  {act.targetTeam && (
                    <span className="text-[11px] text-slate-500">
                      · Team: {act.targetTeam}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-700">{act.message}</p>
              </div>

              <span className="shrink-0 text-[11px] text-slate-400">
                {new Date(act.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default ActivityFeed;
