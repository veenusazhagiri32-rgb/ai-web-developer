import { CheckCircle2, Download, FileCode2, KeyRound, ShieldCheck, Terminal } from 'lucide-react';

interface HowItWorksAndSetupProps {
  aiConfigured: boolean | null;
}

export function HowItWorksAndSetup({ aiConfigured }: HowItWorksAndSetupProps) {
  const steps = [
    {
      num: '01.',
      title: 'Describe your website in everyday words',
      body: 'Choose Business, Portfolio, Education, E-commerce, or Blog, then write one or two sentences about what you offer. No technical terms needed.',
    },
    {
      num: '02.',
      title: 'Click inside the live preview to edit anything',
      body: 'Toggle "Click Text to Edit" to rewrite headlines or prices right on the page, switch colors and fonts in the sidebar, or click Regenerate for a fresh variation.',
    },
    {
      num: '03.',
      title: 'Test on mobile view & download your site',
      body: 'Check how your website looks on Desktop, Tablet, and Phone sizes, then click "Export HTML" to get a clean single-file website ready to open or host.',
    },
  ];

  const testChecklist = [
    'Pick a category (for example, E-commerce or Education) and click one of the starter idea buttons.',
    'Click "Instant Prototype" to test the built-in generator immediately, or "Generate Website" to run live Gemini AI generation.',
    'Turn on "Click Text to Edit" in the preview toolbar and click the main headline to type your own brand message.',
    'Switch to "Mobile" in the preview toolbar and test interactive elements inside the preview (like adding items to the bag or submitting the contact form).',
    'Click "Export HTML" and double-click the downloaded file on your computer to see your finished site open in your browser.',
  ];

  return (
    <section id="setup-guide" className="bg-slate-50 py-16 sm:py-20 dark:bg-[#060B19]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* How It Works */}
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">
            Beginner Walkthrough
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            How BuildSmart AI works in three simple steps
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0B1228]"
            >
              <div className="font-display text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {step.num}
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {step.body}
              </p>
            </div>
          ))}
        </div>

        {/* Security & Real AI Setup Guide */}
        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-slate-800 dark:bg-[#0B1228]">
            <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span className="text-sm font-semibold">Security &amp; Real AI Setup Guide</span>
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white">
              How real AI generation stays safe and private
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              In BuildSmart AI, your Gemini API key is never placed inside browser/frontend code.
              Instead, the browser sends your prompt to private backend routes (such as{' '}
              <code className="font-code text-indigo-700 dark:text-indigo-200">
                POST /api/generate-website
              </code>
              ), and the server safely calls Gemini using{' '}
              <code className="font-code text-indigo-700 dark:text-indigo-200">
                process.env.GEMINI_API_KEY
              </code>
              .
            </p>

            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#070C1D]">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <KeyRound className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>Option A: Running inside Google AI Studio</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  AI Studio automatically connects your secret key at runtime. Current server status:{' '}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {aiConfigured === true
                      ? 'Live Gemini AI is active and ready.'
                      : aiConfigured === false
                        ? 'Waiting for GEMINI_API_KEY in Settings > Secrets (Built-in Prototype is active right now).'
                        : 'Checking server connection...'}
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#070C1D]">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Terminal className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>Option B: Running on your own computer</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Create a <code className="font-code text-slate-800 dark:text-slate-200">.env</code> file in the
                  project root (never commit it to Git) with{' '}
                  <code className="font-code text-slate-800 dark:text-slate-200">
                    GEMINI_API_KEY=&quot;your_key_here&quot;
                  </code>
                  , then run <code className="font-code text-slate-800 dark:text-slate-200">npm run dev</code> and open{' '}
                  <code className="font-code text-slate-800 dark:text-slate-200">http://localhost:3000</code>.
                </p>
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-500/30 dark:bg-[#0A132F]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <FileCode2 className="h-4 w-4 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
                    <span>Option C: Open via a single HTML file (No setup)</span>
                  </div>
                  <a
                    href="/buildsmart-ai.html"
                    download="buildsmart-ai.html"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download Standalone HTML
                  </a>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  Want to use BuildSmart AI directly by double-clicking an{' '}
                  <code className="font-code text-slate-900 dark:text-slate-200">.html</code> file with zero Node.js or
                  terminal commands? Download the standalone HTML edition above and open it in any
                  browser.
                </p>
              </div>
            </div>
          </div>

          {/* Beginner How-To-Test Checklist */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5 dark:border-slate-800 dark:bg-[#0B1228]">
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              How to test BuildSmart AI right now
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Follow these 5 quick checks to try every feature:
            </p>
            <ol className="mt-5 space-y-3.5">
              {testChecklist.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Quiet Footer */}
      <footer className="mx-auto mt-16 max-w-7xl border-t border-slate-200 px-4 pt-8 sm:px-6 lg:px-8 dark:border-slate-800/80">
        <div className="flex flex-col items-center justify-between gap-4 text-xs text-slate-500 sm:flex-row dark:text-slate-400">
          <span className="font-display font-semibold text-slate-900 dark:text-slate-200">
            BuildSmart AI
          </span>
          <span>Founded by Veenus · Beginner-friendly AI website &amp; creative platform</span>
        </div>
      </footer>
    </section>
  );
}
