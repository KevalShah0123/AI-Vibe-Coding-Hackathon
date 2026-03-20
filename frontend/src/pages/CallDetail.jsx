import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../config/api.js';
import { SALES_QUESTIONNAIRE } from '@shared/salesQuestionnaire.js';

const AGENT_LABELS = [
  { key: 'communicationClarity', label: 'Communication clarity' },
  { key: 'politeness', label: 'Politeness' },
  { key: 'businessKnowledge', label: 'Business knowledge' },
  { key: 'problemHandling', label: 'Problem handling' },
  { key: 'listeningAbility', label: 'Listening ability' },
];

function formatDuration(sec) {
  if (sec == null || sec < 0) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}m ${s}s`;
}

export function CallDetail() {
  const { id } = useParams();
  const [call, setCall] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reanalyzeBusy, setReanalyzeBusy] = useState(false);
  const audioBlobRef = useRef('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      setAudioUrl('');
      try {
        const { data } = await api.get(`/calls/${id}`);
        if (cancelled) return;
        setCall(data);

        try {
          const audioRes = await api.get(`/calls/${id}/audio`, { responseType: 'blob' });
          if (cancelled) return;
          if (audioBlobRef.current) URL.revokeObjectURL(audioBlobRef.current);
          audioBlobRef.current = URL.createObjectURL(audioRes.data);
          setAudioUrl(audioBlobRef.current);
        } catch {
          /* recording may be missing — UI still works for transcript-only */
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Call not found');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
      if (audioBlobRef.current) {
        URL.revokeObjectURL(audioBlobRef.current);
        audioBlobRef.current = '';
      }
    };
  }, [id]);

  /** Re-run transcription if missing/stuck, then LLM analysis */
  async function reanalyze() {
    if (!call) return;
    setReanalyzeBusy(true);
    setError('');
    try {
      const needsTranscribe =
        !call.transcript?.trim() || call.status === 'transcribing';
      if (needsTranscribe) {
        await api.post('/transcribe', { callId: call._id, force: true });
      }
      await api.post('/analyze', { callId: call._id, force: true });
      const { data } = await api.get(`/calls/${id}`);
      setCall(data);
      if (audioBlobRef.current) URL.revokeObjectURL(audioBlobRef.current);
      const audioRes = await api.get(`/calls/${id}/audio`, { responseType: 'blob' });
      audioBlobRef.current = URL.createObjectURL(audioRes.data);
      setAudioUrl(audioBlobRef.current);
    } catch (err) {
      setError(err.response?.data?.message || 'Re-analysis failed');
    } finally {
      setReanalyzeBusy(false);
    }
  }

  if (loading) return <p className="text-slate-400">Loading call…</p>;
  if (error || !call) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-red-300">
          {error || 'Not found'}
        </div>
        <Link to="/dashboard" className="text-accent hover:underline">
          ← Dashboard
        </Link>
      </div>
    );
  }

  const agentChartData = AGENT_LABELS.map(({ key, label }) => ({
    name: label,
    score: call.agentScores?.[key] ?? 0,
  }));

  const questionnaireTotal = SALES_QUESTIONNAIRE.length;
  const questionnaireCoverage = SALES_QUESTIONNAIRE.reduce(
    (n, { key }) => n + (call.questionnaireResults?.[key] ? 1 : 0),
    0,
  );

  const sentimentColor =
    call.sentiment === 'positive'
      ? 'text-emerald-300'
      : call.sentiment === 'negative'
        ? 'text-red-300'
        : 'text-slate-300';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/dashboard" className="text-sm text-accent hover:underline">
            ← Dashboard
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">
            {call.originalFilename || 'Call recording'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {call.createdAt ? new Date(call.createdAt).toLocaleString() : ''} · Duration{' '}
            {formatDuration(call.duration)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {call.status === 'completed' ? (
            <button
              type="button"
              onClick={reanalyze}
              disabled={reanalyzeBusy}
              className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-surface-700 disabled:opacity-50"
            >
              {reanalyzeBusy ? 'Re-running…' : 'Re-analyze'}
            </button>
          ) : null}
          {['pending', 'transcribing', 'transcribed', 'analyzing', 'failed'].includes(call.status) ? (
            <button
              type="button"
              onClick={reanalyze}
              disabled={reanalyzeBusy}
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
            >
              {reanalyzeBusy ? 'Running…' : call.status === 'transcribed' ? 'Run analysis' : 'Retry analysis'}
            </button>
          ) : null}
          <Link
            to="/upload"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-surface-900 hover:bg-accent-dim"
          >
            New upload
          </Link>
        </div>
      </div>

      {call.status !== 'completed' ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-100">
          Status: <strong>{call.status}</strong>
          {call.errorMessage ? ` — ${call.errorMessage}` : ''}. Use <strong>Retry analysis</strong> if this stays
          stuck.
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-surface-800 p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold text-white">Summary</h2>
          <p className="mt-3 text-slate-300 leading-relaxed">{call.summary || '—'}</p>
          <div className="mt-6 flex flex-wrap gap-6">
            <div>
              <p className="text-xs uppercase text-slate-500">Sentiment</p>
              <p className={`mt-1 text-lg font-semibold capitalize ${sentimentColor}`}>{call.sentiment}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Call score</p>
              <p className="mt-1 text-lg font-semibold text-white">
                {call.score ?? '—'}
                <span className="text-slate-500"> / 10</span>
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-surface-800 p-5">
          <h2 className="font-display text-lg font-semibold text-white">Talk-time split</h2>
          <div className="mt-6 space-y-4">
            <RatioBar label="Agent" pct={call.talkTimeAgent} color="bg-accent" />
            <RatioBar label="Customer" pct={call.talkTimeCustomer} color="bg-indigo-400" />
          </div>
          <p className="mt-4 text-xs text-slate-500">Estimated from transcript structure (LLM or heuristics).</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-surface-800 p-5">
        <h2 className="font-display text-lg font-semibold text-white">Audio & transcript</h2>
        {audioUrl ? (
          <audio controls className="mt-4 w-full" src={audioUrl}>
            <track kind="captions" />
          </audio>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No playable audio (file missing or still processing).</p>
        )}
        <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-surface-900 p-4 text-sm text-slate-300">
          {call.transcript || 'No transcript yet.'}
        </pre>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-surface-800 p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-slate-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Discovery questionnaire</h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Client sales question library. Each item is <strong className="font-medium text-slate-400">Yes</strong> if the
              rep asked it or the customer clearly covered that topic in the call.
            </p>
          </div>
          <div className="flex shrink-0 items-baseline gap-1.5 rounded-xl bg-surface-900/80 px-4 py-2">
            <span className="font-display text-2xl font-bold tabular-nums text-accent">{questionnaireCoverage}</span>
            <span className="text-sm text-slate-500">/ {questionnaireTotal} covered</span>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-1 lg:grid-cols-2">
          {SALES_QUESTIONNAIRE.map(({ key, text }) => {
            const ok = call.questionnaireResults?.[key];
            const qLabel = `Q${key.slice(1)}`;
            return (
              <div
                key={key}
                className="flex gap-3 rounded-xl border border-slate-700/50 bg-surface-900/35 p-4 transition-colors hover:border-slate-600/60"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800/90 font-mono text-xs font-semibold text-accent"
                  aria-hidden
                >
                  {qLabel}
                </span>
                <p className="min-w-0 flex-1 text-sm leading-snug text-slate-200">{text}</p>
                <span
                  className={
                    ok
                      ? 'shrink-0 self-center rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-400'
                      : 'shrink-0 self-center rounded-full bg-slate-700/40 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-400'
                  }
                >
                  {ok ? 'Yes' : 'No'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-surface-800 p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-white">Agent dimension scores (1–10)</h2>
        <p className="mt-1 text-sm text-slate-500">Quality rubric per dimension from transcript review.</p>
        <div className="mt-6 h-72 min-h-[18rem] w-full md:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={agentChartData} layout="vertical" margin={{ left: 12, right: 24, top: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis type="number" domain={[0, 10]} stroke="#64748b" />
              <YAxis type="category" dataKey="name" width={148} stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1a2230', border: '1px solid #334155', borderRadius: 8 }}
              />
              <Bar dataKey="score" fill="#22d3ee" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-surface-800 p-5">
        <h2 className="font-display text-lg font-semibold text-white">Keywords & topics</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(call.keywords || []).length === 0 ? (
            <span className="text-sm text-slate-500">—</span>
          ) : (
            call.keywords.map((k) => (
              <span
                key={k}
                className="rounded-full bg-surface-900 px-3 py-1 text-xs font-medium text-accent"
              >
                {k}
              </span>
            ))
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-surface-800 p-5">
        <h2 className="font-display text-lg font-semibold text-white">Follow-up &amp; AI notes</h2>
        <p className="text-xs text-slate-500">Action items and coaching narrative</p>
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Action items</p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-300">
              {(call.actionItems || []).length === 0 ? (
                <li className="list-none text-slate-500">—</li>
              ) : (
                call.actionItems.map((item, i) => <li key={i}>{item}</li>)
              )}
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">AI-generated notes</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {call.aiNotes?.trim() ? call.aiNotes : '—'}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-surface-800 p-5">
        <h2 className="font-display text-lg font-semibold text-white">Coaching feedback</h2>
        <p className="text-xs text-slate-500">What went well vs. what to improve</p>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase text-emerald-500/90">Positive observations</p>
            <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm text-slate-300">
              {(call.positiveObservations || []).length === 0 ? (
                <li className="list-none text-slate-500">—</li>
              ) : (
                call.positiveObservations.map((line, i) => <li key={i}>{line}</li>)
              )}
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-amber-500/90">Negative observations</p>
            <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm text-slate-300">
              {(call.negativeObservations || []).length === 0 ? (
                <li className="list-none text-slate-500">—</li>
              ) : (
                call.negativeObservations.map((line, i) => <li key={i}>{line}</li>)
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function RatioBar({ label, pct, color }) {
  const safe = Math.min(100, Math.max(0, Number(pct) || 0));
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono text-slate-200">{safe}%</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-surface-900">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${safe}%` }} />
      </div>
    </div>
  );
}
