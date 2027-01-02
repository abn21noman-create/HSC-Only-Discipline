import { useMemo } from 'react'
import { Check, ShieldCheck } from 'lucide-react'
import { RULES } from '../data/curriculum'
import { bn, disciplineScore } from '../core/util'
import { useApp } from '../core/store'
import { Btn, Pill, Stat } from '../ui/kit'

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
    <div className="space-y-6">
      <div>
        <p className="eyebrow">শৃঙ্খলা</p>
        <h1 className="mt-0.5 text-[22px] font-extrabold leading-tight">প্রতিজ্ঞা ও নিয়ম</h1>
        <p className="mt-1 text-[13px] text-[color:var(--muted)]">
          শৃঙ্খলা স্কোরের ৬০% এখান থেকে আসে — নিয়ম ৪০% + শপথ ২০%।
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="নিয়ম মানা" value={`${bn(state.pledge.rules.length)}/${bn(RULES.length)}`} note="আজ যেগুলো মেনেছো" />
        <Stat label="শপথ" value={state.pledge.signed ? 'সই ✅' : 'বাকি'} tone={state.pledge.signed ? 'ok' : 'warn'} note={state.pledge.signed ? 'চালু আছে' : 'নিচে সাইন করো'} />
        <Stat label="স্কোর অবদান" value={`${bn(Math.round((state.pledge.rules.length / RULES.length) * 40 + (state.pledge.signed ? 20 : 0)))}`} note="সর্বোচ্চ ৬০" tone="ok" />
        <Stat label="সম্ভাব্য স্কোর" value={`${bn(score)}`} note="কাজ ১০০% হলে" />
      </div>

      <section className="card p-5">
        <h2 className="text-[15px] font-extrabold">আজকের ৫ নিয়ম</h2>
        <div className="mt-3 space-y-2">
          {RULES.map((r) => {
            const on = state.pledge.rules.includes(r.id)
            return (
              <button
                key={r.id}
                onClick={() => commands.toggleRule(r.id)}
                className="row-item flex w-full items-center gap-3 px-4 py-3 text-left"
                style={on ? { borderColor: 'color-mix(in srgb, var(--ok) 35%, var(--border))', background: 'var(--ok-soft)' } : {}}
              >
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                    on ? 'border-[color:var(--ok)] bg-[color:var(--ok)] text-white' : 'border-[color:var(--border-strong)] text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className={`text-sm font-bold ${on ? 'text-[color:var(--ok)]' : 'text-[color:var(--text-2)]'}`}>{r.text}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-[15px] font-extrabold">শিক্ষার্থীর প্রতিজ্ঞা</h2>
        <blockquote
          className="mt-3 rounded-xl border-l-4 p-4 text-sm font-semibold leading-relaxed text-[color:var(--text-2)]"
          style={{ borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}
        >
          “আমি অঙ্গীকার করছি — HSC 2028-এ আমার লক্ষ্য পূরণ করার জন্য আমি প্রতিদিন শৃঙ্খলার সাথে পড়বো।
          ফোন, রিলস আর অমনোযোগকে দূরে রাখবো। একদিনও থামবো না, হাল ছাড়বো না। ইনশাআল্লাহ, আমি পারবো।”
        </blockquote>

        {state.pledge.signed ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Pill tone="green">✅ শপথ সই হয়েছে</Pill>
            <p className="text-xs text-[color:var(--muted)]">প্রতিদিন নিয়মগুলো টিক দিতে ভুলো না।</p>
          </div>
        ) : (
          <Btn className="mt-4" onClick={() => commands.signPledge()}>
            <ShieldCheck className="h-4 w-4" /> আমি প্রতিজ্ঞা করছি
          </Btn>
        )}

        <textarea
          value={state.pledge.note}
          onChange={(e) => commands.setNote(e.target.value)}
          placeholder="আজকের রিফ্লেকশন — কোনটা ভালো হলো, কাল কী ঠিক করবো?"
          rows={3}
          className="input mt-4"
        />
      </section>
    </div>
  )
}
