import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../config/api.js';

export function Upload() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('');
  const [error, setError] = useState('');

  function onPickChange(e) {
    const f = e.target.files?.[0];
    setFile(f || null);
    setError('');
  }

  async function runPipeline() {
    if (!file) {
      setError('Choose an MP3 or WAV recording first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('audio', file);
      setStep('Uploading your recording…');
      const { data: up } = await api.post('/upload', form);
      const callId = up.call._id;

      setStep('Turning audio into text…');
      await api.post('/transcribe', { callId });

      setStep('Preparing your summary and coaching insights…');
      await api.post('/analyze', { callId });

      navigate(`/calls/${callId}`);
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || 'Something went wrong. Please try again.';
      setError(msg);
      setStep('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Upload a call</h1>
        <p className="mt-2 max-w-2xl text-sm font-medium text-slate-300">
          After you start, CallCoach will do three things in order:
        </p>
        <ol className="mt-3 max-w-2xl list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-400 marker:text-accent">
          <li>
            <span className="text-slate-300">First,</span> save your recording so you can open it anytime.
          </li>
          <li>
            <span className="text-slate-300">Next,</span> turn the recording into text you can read.
          </li>
          <li>
            <span className="text-slate-300">Last,</span> add a short summary, how the call came across,
            suggested follow-ups, who talked how much, and simple scores to help you coach the rep.
          </li>
        </ol>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-surface-800 p-6">
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,.wav,audio/mpeg,audio/wav"
          className="hidden"
          onChange={onPickChange}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full rounded-xl border border-dashed border-slate-600 bg-surface-900/50 px-4 py-12 text-center transition hover:border-accent hover:bg-surface-900"
        >
          {file ? (
            <span className="text-slate-200">{file.name}</span>
          ) : (
            <span className="text-slate-400">Click to choose an MP3 or WAV file</span>
          )}
        </button>

        {error ? (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        ) : null}
        {step ? <p className="mt-4 text-sm text-accent">{step}</p> : null}

        <button
          type="button"
          disabled={busy || !file}
          onClick={runPipeline}
          className="mt-6 w-full rounded-lg bg-accent py-3 text-sm font-semibold text-surface-900 hover:bg-accent-dim disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Working…' : 'Upload and get insights'}
        </button>

        <p className="mt-4 text-center text-xs text-slate-500">
          If nothing processes after you upload, your workspace may need AI features turned on—ask whoever
          manages this app to check the setup.
        </p>
      </div>

      <p className="text-sm text-slate-500">
        <Link to="/dashboard" className="text-accent hover:underline">
          ← Back to dashboard
        </Link>
      </p>
    </div>
  );
}
