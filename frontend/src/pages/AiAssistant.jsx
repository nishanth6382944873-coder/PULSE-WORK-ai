import { useState } from "react";
import { aiApi } from "../services/api";

const SAMPLE_PROMPTS = [
  "Explain how JWT authentication works in simple terms.",
  "Write a short project status update for completing user login and Cloudinary file uploads.",
  "Give me 5 test cases for a REST API endpoint that creates and updates users."
];

function AiAssistant() {
  const [prompt, setPrompt] = useState("");
  const [summary, setSummary] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError("Please enter a prompt to ask AI.");
      return;
    }

    setLoading(true);
    setError("");
    setCopied(false);

    try {
      const res = await aiApi.generate(trimmed);
      const text = res.data?.response || "";
      setSummary(text);
      if (text) {
        setHistory((prev) => [
          {
            id: Date.now(),
            prompt: trimmed,
            response: text,
            createdAt: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit"
            })
          },
          ...prev.slice(0, 7)
        ]);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not get a response. Make sure the backend is running and GEMINI_API_KEY is valid."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy to clipboard.");
    }
  }

  function handleClear() {
    setPrompt("");
    setSummary("");
    setError("");
    setCopied(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Gemini AI
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            AI Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ask anything—questions, summaries, ideas, or code help—powered by Gemini.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-3"
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor="ai-prompt"
              className="text-sm font-semibold text-slate-800"
            >
              Ask AI
            </label>
            <span className="text-xs text-slate-400">
              {prompt.length} characters
            </span>
          </div>

          <textarea
            id="ai-prompt"
            rows={7}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask anything..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">Quick examples:</p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROMPTS.map((sample, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setPrompt(sample);
                    setError("");
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                >
                  Example {index + 1}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Thinking...
                </>
              ) : (
                "Ask AI"
              )}
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </form>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">
                AI Response
              </h2>
              {summary && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 cursor-pointer"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              )}
            </div>

            {loading ? (
              <div className="space-y-2.5 py-6">
                <div className="h-3.5 w-full animate-pulse rounded bg-slate-200" />
                <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-200" />
                <div className="h-3.5 w-4/6 animate-pulse rounded bg-slate-200" />
              </div>
            ) : summary ? (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                {summary}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-400">
                The AI response will appear here.
              </div>
            )}
          </div>

          <p className="mt-4 text-[11px] text-slate-400">
            Endpoint: POST /api/ai/generate
          </p>
        </div>
      </div>

      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-800">
            Recent Responses (This Session)
          </h2>
          <div className="mt-3 divide-y divide-slate-100">
            {history.map((item) => (
              <div key={item.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-medium text-slate-500">
                    {item.prompt}
                  </p>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {item.createdAt}
                  </span>
                </div>
                <p className="text-sm text-slate-800">{item.response}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AiAssistant;
