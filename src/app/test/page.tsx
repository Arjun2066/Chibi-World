import Link from "next/link";
import { CHARACTER_INFO, SUPPORTED_CHARACTERS } from "@/lib/svg/types";

export const metadata = {
  title: "QA Test Sheet — readme-chibi",
  description: "Side-by-side visual QA for all chibi characters across GitHub light, dark, and Markdown divider strips.",
};

export default function TestQaPage() {
  return (
    <main className="min-h-screen bg-[#090d16] px-4 py-8 text-slate-100 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              readme-chibi — Visual QA Sheet
            </h1>
            <p className="text-xs text-slate-400">
              All 4 characters rendered via &lt;img src=&quot;/api/chibi?...&quot; /&gt; across Dark, Light, and Markdown &lt;hr /&gt; strips.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
          >
            Back to Playground
          </Link>
        </div>

        {/* 1. GitHub Dark (#0d1117) Strip */}
        <section className="overflow-hidden rounded-2xl border border-[#30363d] bg-[#0d1117]">
          <div className="border-b border-[#30363d] bg-[#161b22] px-4 py-2 text-xs font-semibold text-[#8b949e]">
            GitHub Dark Strip (<code className="text-[#e6edf3]">#0d1117</code>) —{" "}
            <code>theme=dark&amp;ledge=line&amp;speed=normal</code>
          </div>
          <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
            {SUPPORTED_CHARACTERS.map((id) => {
              const info = CHARACTER_INFO[id];
              const src = `/api/chibi?char=${id}&theme=dark&ledge=line&speed=normal&text=${encodeURIComponent(info.defaultText)}`;
              return (
                <div
                  key={id}
                  className="flex flex-col items-center rounded-xl border border-[#21262d] p-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    width={240}
                    height={240}
                    alt={`${info.label} dark mode`}
                    className="h-auto w-full max-w-[220px]"
                  />
                  <span className="mt-1 font-mono text-[11px] text-[#8b949e]">
                    {id}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. GitHub Light (#ffffff) Strip */}
        <section className="overflow-hidden rounded-2xl border border-[#d0d7de] bg-[#ffffff] text-[#1f2328]">
          <div className="border-b border-[#d0d7de] bg-[#f6f8fa] px-4 py-2 text-xs font-semibold text-[#656d76]">
            GitHub Light Strip (<code className="text-[#1f2328]">#ffffff</code>) —{" "}
            <code>theme=light&amp;ledge=line&amp;speed=normal</code>
          </div>
          <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
            {SUPPORTED_CHARACTERS.map((id) => {
              const info = CHARACTER_INFO[id];
              const src = `/api/chibi?char=${id}&theme=light&ledge=line&speed=normal&text=${encodeURIComponent(info.defaultText)}`;
              return (
                <div
                  key={id}
                  className="flex flex-col items-center rounded-xl border border-[#eaeef2] p-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    width={240}
                    height={240}
                    alt={`${info.label} light mode`}
                    className="h-auto w-full max-w-[220px]"
                  />
                  <span className="mt-1 font-mono text-[11px] text-[#656d76]">
                    {id}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Ledge=None above Markdown <hr /> Divider */}
        <section className="overflow-hidden rounded-2xl border border-[#30363d] bg-[#0d1117]">
          <div className="border-b border-[#30363d] bg-[#161b22] px-4 py-2 text-xs font-semibold text-[#8b949e]">
            Markdown Divider Alignment —{" "}
            <code>theme=transparent&amp;ledge=none&amp;speed=normal</code> above{" "}
            <code>&lt;hr /&gt;</code>
          </div>
          <div className="px-6 py-8">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {SUPPORTED_CHARACTERS.map((id) => {
                const info = CHARACTER_INFO[id];
                const src = `/api/chibi?char=${id}&theme=transparent&ledge=none&speed=normal`;
                return (
                  <div key={id} className="relative flex flex-col items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      width={240}
                      height={240}
                      alt={`${info.label} above hr`}
                      className="block h-auto w-full max-w-[220px]"
                    />
                    {/* Simulated Markdown <hr /> positioned at the 168/240 (70%) sitting line */}
                    <hr
                      aria-hidden="true"
                      className="pointer-events-none absolute left-2 right-2 top-[70%] m-0 border-0 border-t-[3px] border-[#30363d]"
                    />
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-center font-mono text-[11px] text-[#8b949e]">
              Markdown &lt;hr /&gt; aligned at 70% height (y=168 in 240px viewBox)
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
