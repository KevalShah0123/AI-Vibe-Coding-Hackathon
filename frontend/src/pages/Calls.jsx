import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../config/api.js";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

export function Calls() {
  const [calls, setCalls] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/calls", {
          params: { page, limit },
        });
        if (cancelled) return;
        const tp = Math.max(1, data.totalPages ?? Math.ceil(data.total / limit));
        if (page > tp) {
          setPage(tp);
          return;
        }
        setCalls(data.calls ?? []);
        setTotal(data.total ?? 0);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load calls");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setHasLoadedOnce(true);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [page, limit, reloadToken]);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeletingId(pendingDelete._id);
    setError("");
    try {
      await api.delete(`/calls/${pendingDelete._id}`);
      setPendingDelete(null);
      if (calls.length === 1 && page > 1) setPage((p) => p - 1);
      else setReloadToken((t) => t + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete call");
    } finally {
      setDeletingId(null);
    }
  }

  function closeDialog() {
    if (deletingId) return;
    setPendingDelete(null);
  }

  if (!hasLoadedOnce && loading) {
    return <p className="text-slate-400">Loading calls…</p>;
  }

  const deleteLabel = pendingDelete?.originalFilename || "this call";

  return (
    <div className="space-y-8">
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this call?"
        description={`Remove “${deleteLabel}”? The recording and analysis will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete call"
        cancelLabel="Cancel"
        variant="danger"
        busy={Boolean(deletingId)}
        onCancel={closeDialog}
        onConfirm={handleConfirmDelete}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Call analysis
          </h1>
          <p className="mt-1 text-slate-400">
            Browse AI summaries, scores, and coaching for each recording—open a row for full analysis or delete ones you no longer need.
          </p>
        </div>
        <Link
          to="/upload"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-surface-900 hover:bg-accent-dim"
        >
          Upload call
        </Link>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      ) : null}

      <div className="relative overflow-hidden rounded-xl border border-slate-800">
        {loading ? (
          <div className="absolute inset-0 z-10 flex items-start justify-center bg-surface-950/55 pt-20">
            <p className="text-sm text-slate-400">Loading calls…</p>
          </div>
        ) : null}
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-800 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">File</th>
              <th className="px-4 py-3">Score</th>
              <th className="px-4 py-3">Sentiment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {calls.map((c) => (
              <tr
                key={c._id}
                className="border-t border-slate-800 bg-surface-900/40"
              >
                <td className="px-4 py-3 text-slate-200">
                  {c.originalFilename || "Recording"}
                </td>
                <td className="px-4 py-3 text-slate-300">
                  {c.status === "completed" ? c.score : "—"}
                </td>
                <td className="px-4 py-3">
                  {c.status === "completed" ? (
                    <SentimentPill sentiment={c.sentiment} />
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusPill status={c.status} />
                </td>
                <td className="px-4 py-3 text-slate-400">
                  {c.createdAt ? new Date(c.createdAt).toLocaleString() : "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <Link
                      to={`/calls/${c._id}`}
                      className="text-accent hover:underline"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      disabled={Boolean(deletingId)}
                      onClick={() => setPendingDelete(c)}
                      className="text-sm font-medium text-red-400 hover:text-red-300 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {calls.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  No calls yet.{" "}
                  <Link to="/upload" className="text-accent hover:underline">
                    Upload a call
                  </Link>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {total > 0 ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="text-slate-300">
              {(page - 1) * limit + 1}–{Math.min(page * limit, total)}
            </span>{" "}
            of <span className="text-slate-300">{total}</span>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-500">
              Rows per page
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-slate-700 bg-surface-800 px-2 py-1.5 text-sm text-slate-200 focus:border-accent focus:outline-none"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-surface-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="min-w-[5rem] text-center text-sm text-slate-400">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() =>
                  setPage((p) => (p < totalPages ? p + 1 : p))
                }
                className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-surface-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StatusPill({ status }) {
  const colors = {
    pending: "bg-amber-500/20 text-amber-200",
    transcribing: "bg-sky-500/20 text-sky-200",
    transcribed: "bg-cyan-500/20 text-cyan-200",
    analyzing: "bg-violet-500/20 text-violet-200",
    completed: "bg-emerald-500/20 text-emerald-200",
    failed: "bg-red-500/20 text-red-200",
  };
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[status] || "bg-slate-700 text-slate-200"}`}
    >
      {status}
    </span>
  );
}

function SentimentPill({ sentiment }) {
  const colors = {
    positive: "bg-emerald-500/20 text-emerald-200",
    neutral: "bg-slate-600/40 text-slate-200",
    negative: "bg-red-500/20 text-red-200",
  };
  const label = sentiment && colors[sentiment] ? sentiment : "neutral";
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${colors[label] || colors.neutral}`}
    >
      {label}
    </span>
  );
}
