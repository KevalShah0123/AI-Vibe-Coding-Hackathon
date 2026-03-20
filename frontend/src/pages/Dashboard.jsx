import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  Legend,
} from "recharts";
import { api } from "../config/api.js";

/** Vertical + grid gap between major dashboard sections (keep in sync everywhere below). */
const SECTION_GAP = "gap-4";

/** Fixed pixel height so ResponsiveContainer always measures correctly inside flex layouts. */
const SENTIMENT_CHART_HEIGHT = 400;

function formatDuration(sec) {
  if (!sec || sec < 0) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}m ${s}s`;
}

const SENTIMENT_COLORS = {
  positive: "#4ade80",
  neutral: "#94a3b8",
  negative: "#f87171",
};

export function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const { data: dashRes } = await api.get("/dashboard");
        if (!cancelled) setData(dashRes);
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message || "Failed to load dashboard");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const pieData = useMemo(() => {
    if (!data?.sentimentSplit) return [];
    const { positive, neutral, negative } = data.sentimentSplit;
    return [
      { name: "Positive", value: positive },
      { name: "Neutral", value: neutral },
      { name: "Negative", value: negative },
    ].filter((d) => d.value > 0);
  }, [data]);

  const hasCompletedCalls = (data?.totalCallsProcessed ?? 0) > 0;
  const emptyPortfolioMessage =
    "No completed calls yet — upload and analyze a recording.";
  const emptySentimentMessage = hasCompletedCalls
    ? "Sentiment will appear once calls are analyzed with a verdict."
    : emptyPortfolioMessage;
  const emptyKeywordsMessage = hasCompletedCalls
    ? "No keywords yet — recurring terms will show up after analysis."
    : emptyPortfolioMessage;

  if (loading) {
    return <p className="text-slate-400">Loading dashboard…</p>;
  }
  if (error) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-red-300">
        {error}
      </div>
    );
  }

  return (
    <div
      className={`flex h-full min-h-0 flex-col overflow-hidden ${SECTION_GAP}`}
    >
      <header className="flex w-full shrink-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm leading-snug text-slate-400">
            Portfolio coverage across discovery, sentiment, and follow-ups.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
          <Link
            to="/calls"
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-surface-700"
          >
            View calls
          </Link>
          <Link
            to="/upload"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-surface-900 hover:bg-accent-dim"
          >
            Upload call
          </Link>
        </div>
      </header>

      <div className="grid shrink-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Calls processed"
          value={data.totalCallsProcessed}
          hint={`${data.totalCallsUploaded} uploaded total`}
        />
        <MetricCard
          label="Avg call score"
          value={
            hasCompletedCalls && data.averageCallScore != null
              ? `${data.averageCallScore} / 10`
              : "—"
          }
        />
        <MetricCard
          label="Avg duration"
          value={
            hasCompletedCalls
              ? formatDuration(data.averageCallDurationSeconds)
              : "—"
          }
        />
        <MetricCard label="Total action items" value={data.totalActionItems} />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-2 lg:items-stretch">
        <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-surface-800 p-4 lg:h-full">
          <div className="shrink-0 border-b border-slate-800/80 pb-3">
            <h2 className="font-display text-base font-semibold text-white sm:text-lg">
              Sentiment split
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Completed calls only
            </p>
          </div>
          <div className="mt-4 flex min-h-0 flex-1 flex-col">
            {pieData.length === 0 ? (
              <p className="flex flex-1 items-center justify-center px-2 py-6 text-center text-sm text-slate-500">
                {emptySentimentMessage}
              </p>
            ) : (
              <div className="flex w-full shrink-0 flex-col items-center px-0 sm:px-2">
                <div
                  className="w-full max-w-[520px] lg:max-w-none"
                  style={{ height: SENTIMENT_CHART_HEIGHT }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart
                      margin={{ top: 4, right: 12, bottom: 36, left: 12 }}
                    >
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="48%"
                        outerRadius={138}
                        label
                      >
                        {pieData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={
                              entry.name === "Positive"
                                ? SENTIMENT_COLORS.positive
                                : entry.name === "Neutral"
                                  ? SENTIMENT_COLORS.neutral
                                  : SENTIMENT_COLORS.negative
                            }
                          />
                        ))}
                      </Pie>
                      <ReTooltip />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        wrapperStyle={{
                          fontSize: "12px",
                          paddingTop: 8,
                          color: "#94a3b8",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-surface-800 p-4 lg:h-full">
          <div className="shrink-0 border-b border-slate-800/80 pb-3">
            <h2 className="font-display text-base font-semibold text-white sm:text-lg">
              Top keywords
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Completed calls only
            </p>
          </div>
          <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden">
            {(data.topKeywords || []).length === 0 ? (
              <p className="flex flex-1 items-center justify-center px-2 py-6 text-center text-sm text-slate-500">
                {emptyKeywordsMessage}
              </p>
            ) : (
              <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1">
                {data.topKeywords.map((k) => (
                  <li
                    key={k.keyword}
                    className="flex items-center justify-between rounded-lg bg-surface-900/80 px-3 py-2 text-sm"
                  >
                    <span className="text-slate-200 capitalize">
                      {k.keyword}
                    </span>
                    <span className="tabular-nums text-slate-500">
                      {k.count}×
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function MetricCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-surface-800 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}
