import { AuthLogo } from './AuthLogo.jsx';

const FEATURES = [
  {
    title: 'Insights',
    desc: 'Sentiment, call score, keywords & talk-time split',
    icon: IconBarChart,
  },
  {
    title: 'Coaching',
    desc: 'AI coaching notes and follow-up action items',
    icon: IconChat,
  },
  {
    title: 'Performance',
    desc: 'Clarity, politeness, product knowledge & listening scores',
    icon: IconCheck,
  },
  {
    title: 'Dashboard',
    desc: 'Trends, sentiment mix, and recent calls — all private',
    icon: IconGrid,
  },
];

export function AuthMarketingPanel({ className = '' }) {
  return (
    <aside
      className={`relative flex min-h-screen flex-col overflow-hidden border-slate-800/80 bg-[#05070b] lg:border-r ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_85%_55%_at_15%_0%,rgba(34,211,238,0.16),transparent_50%)]"
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_90%_100%,rgba(34,211,238,0.06),transparent_45%)]" aria-hidden />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col px-8 py-10 sm:px-10 lg:px-12 lg:py-14 xl:px-16">
        {/* Intro — fixed block */}
        <div className="shrink-0">
          <div className="mb-8">
            <AuthLogo />
          </div>
          <div className="mb-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/[0.12] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(34,211,238,0.8)]" aria-hidden />
              AI-powered analysis
            </span>
          </div>

          <h2 className="max-w-xl font-display text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl xl:text-[2.65rem]">
            Turn every sales call into a{' '}
            <span className="text-accent">coaching opportunity.</span>
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-[1.05rem]">
            Upload .mp3 or .wav recordings. We transcribe, analyze, and surface exactly what your reps need to
            close more deals.
          </p>
        </div>

        {/* Feature grid — grows and centers in remaining viewport space */}
        <div className="mt-10 flex min-h-[min(420px,45vh)] flex-1 flex-col justify-center xl:mt-12">
          <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-slate-500">What you unlock</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
            {FEATURES.map(({ title, desc, icon: Icon }) => (
              <article
                key={title}
                className="group flex min-h-[148px] flex-col rounded-2xl border border-slate-700/80 bg-gradient-to-b from-surface-900/95 to-surface-900/60 p-5 shadow-xl shadow-black/30 backdrop-blur-sm transition duration-200 hover:border-accent/35 hover:shadow-accent/5 sm:min-h-[160px] sm:p-6"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/20 transition group-hover:bg-accent/20">
                  <Icon />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold tracking-tight text-white sm:text-lg">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-[0.9375rem]">{desc}</p>
              </article>
            ))}
          </div>
        </div>

        <p className="mt-10 shrink-0 text-sm text-slate-500">
          © {new Date().getFullYear()} CallCoach. All data is private to your account.
        </p>
      </div>
    </aside>
  );
}

function IconBarChart() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 19V5M4 19h16M8 15v4M12 11v8M16 7v12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function IconChat() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 10h8M8 14h4M5 19V6a2 2 0 0 1 2-2h14v11a2 2 0 0 1-2 2h-8l-4 2Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 12.5 11.5 15 16 9M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconGrid() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 4h7v7H4V4ZM13 4h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}
