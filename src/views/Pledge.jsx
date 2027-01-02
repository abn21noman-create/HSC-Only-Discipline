import { useMemo } from 'react'
import { Check } from 'lucide-react'
import { RULES } from '../data/curriculum'
import { disciplineScore } from '../core/util'
import { useApp } from '../core/store'
import { Btn, Metric, Pill } from '../ui/kit'

export default function Pledge() {
  const { state, commands } = useApp()

  const score = useMemo(
    () =>
      disciplineScore({
        taskPct: 100,
        rulesDone: state.pledge.rules.length,
        signed: state.pledge.signed,
      }),
    [state.pledge]
  )

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">প্রতিজ্ঞা ও নিয়ম</h1>
        <p className="text-xs text-slate-500 dark:text-violet-200/60">
          শৃঙ্খলা স্কোরের ৬০% এখান থেকে আসে — নিয়ম ৪০% + শপথ ২০%।
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Metric label="নিয়ম মানা" value={`${state.pledge.rules.length}/${RULES.length}`} note="আজ যেগুলো মেনেছো" accent="violet" />
        <Metric label="শপথ" value={state.pledge.signed ? 'করা হয়েছে' : 'বাকি'} note={state.pledge.signed ? '🔥 স্ট্রিক চালু আছে' : 'নিচে সাইন করো'} accent="emerald" />
      </div>

      <div className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="mb-3 text-lg font-black text-slate-900 dark:text-white">আজকের ৫ নিয়ম</h2>
        <div className="space-y-2">
          {RULES.map((r) => {
            const on = state.pledge.rules.includes(r.id)
            return (
              <button
                key={r.id}
                onClick={() => commands.toggleRule(r.id)}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                  on
                    ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-400/30 dark:bg-emerald-400/5'
                    : 'border-slate-200 hover:border-violet-300 dark:border-white/10 dark:hover:border-violet-400/40'
                }`}
              >
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                    on ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent dark:border-white/20'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className={`text-sm font-bold ${on ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-700 dark:text-violet-100'}`}>
                  {r.text}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="text-lg font-black text-slate-900 dark:text-white">শিক্ষার্থীর প্রতিজ্ঞা</h2>
        <blockquote className="mt-3 rounded-2xl border-l-4 border-violet-400 bg-violet-50/60 dark:bg-violet-400/5 p-4 text-sm font-semibold leading-relaxed text-slate-700 dark:text-violet-100">
          “আমি অঙ্গীকার করছি — HSC 2028-এ আমার লক্ষ্য পূরণ করার জন্য আমি প্রতিদিন শৃঙ্খলার সাথে পড়বো।
          ফোন, রিলস আর অমনোযোগকে দূরে রাখবো। একদিনও থামবো না, হাল ছাড়বো না। ইনশাআল্লাহ, আমি পারবো।”
        </blockquote>

        {state.pledge.signed ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Pill tone="green">✅ শপথ সই হয়েছে</Pill>
            <p className="text-xs text-slate-500 dark:text-violet-200/60">প্রতিদিন নিয়মগুলো টিক দিতে ভুলো না।</p>
          </div>
        ) : (
          <Btn className="mt-4" onClick={() => commands.signPledge()}>
            ✍️ আমি প্রতিজ্ঞা করছি
          </Btn>
        )}

        <textarea
          value={state.pledge.note}
          onChange={(e) => commands.setNote(e.target.value)}
          placeholder="আজকের রিফ্লেকশন — কোনটা ভালো হলো, কাল কী ঠিক করবো?"
          rows={3}
          className="mt-4 w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-violet-400"
        />
      </div>

      <div className="glass rounded-3xl p-5 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-violet-200/50">শৃঙ্খলা স্কোর (নিয়ম+শপথ অংশ)</p>
        <p className="mt-1 text-4xl font-black text-violet-600 dark:text-violet-300">{score}</p>
      </div>
    </div>
  )
}
