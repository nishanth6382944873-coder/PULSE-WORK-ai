import { useState } from "react";
import { useAuth } from "../context/authState";
import { useSocket } from "../context/socketState";
import ActivityFeed from "../component/ActivityFeed";

function LiveFeed() {
  const { user } = useAuth();
  const { status, onlineUsers, chatMessages, sendChatMessage } = useSocket();
  const [chatInput, setChatInput] = useState("");

  function handleSendMessage(e) {
    e.preventDefault();
    if (sendChatMessage(chatInput)) {
      setChatInput("");
    }
  }

  const statusBadge =
    status === "connected"
      ? { dot: "bg-emerald-500", bg: "bg-emerald-50 text-emerald-700", label: "Socket.IO Connected" }
      : status === "connecting"
        ? { dot: "bg-amber-500", bg: "bg-amber-50 text-amber-700", label: "Connecting..." }
        : { dot: "bg-rose-500", bg: "bg-rose-50 text-rose-700", label: "Disconnected" };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Real-Time Socket.IO
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Live Team Feed &amp; Chat
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time presence, workspace activity, and team messaging via Socket.IO rooms.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${statusBadge.bg}`}
        >
          <span className={`h-2 w-2 rounded-full ${statusBadge.dot}`} />
          {statusBadge.label}
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-800">
          Online Members ({onlineUsers.length})
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {onlineUsers.length === 0 ? (
            <span className="text-xs text-slate-400">No active members connected yet.</span>
          ) : (
            onlineUsers.map((member) => (
              <span
                key={member.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {member.name}
                <span className="text-[10px] uppercase text-slate-400">
                  {member.role}
                </span>
              </span>
            ))
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Team Chat</h2>
            <div className="mt-3 h-72 space-y-2.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              {chatMessages.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  No messages yet. Say hello to your team!
                </p>
              ) : (
                chatMessages.map((msg) => {
                  const isMine = msg.sender?.id === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`rounded-xl px-3 py-2 text-sm ${
                        isMine
                          ? "ml-6 bg-indigo-600 text-white"
                          : "mr-6 border border-slate-200 bg-white text-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] opacity-80">
                        <span className="font-semibold">
                          {msg.sender?.name || "User"} ({msg.sender?.role || "user"})
                        </span>
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </span>
                      </div>
                      <p className="mt-0.5 break-words">{msg.text}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <form onSubmit={handleSendMessage} className="mt-3 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type a message..."
              disabled={status !== "connected"}
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={status !== "connected" || !chatInput.trim()}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>

        <ActivityFeed limit={30} />
      </div>
    </div>
  );
}

export default LiveFeed;
