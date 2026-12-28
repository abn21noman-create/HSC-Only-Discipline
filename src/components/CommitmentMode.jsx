import { ShieldCheck, CheckSquare, Square, Sparkles } from 'lucide-react'
import { DEFAULT_DISCIPLINE_RULES } from '../data/syllabus'

export default function CommitmentMode({
  checkedRules,
  onToggleRule,
  pledgeSigned,
  onSignPledge,
  reflection,
  onChangeReflection,
}) {
  const followedCount = checkedRules.length
  const totalCount = DEFAULT_DISCIPLINE_RULES.length
  const score = Math.round((followedCount / totalCount) * 100)

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3 space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-bold font-bn text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                ডেইলি ডিসিপ্লিন রুলস ও কমিটমেন্ট মোড
              </h2>
              <p className="text-sm text-slate-400 font-bn">
                আজকের প্রতিটি নিয়ম মেনে চলার পর টিক চিহ্ন দাও।
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-center">
              <p className="text-[10px] uppercase tracking-wider text-emerald-300">Discipline</p>
              <p className="text-lg font-extrabold text-emerald-400">{score}%</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {DEFAULT_DISCIPLINE_RULES.map((rule) => {
              const checked = checkedRules.includes(rule.id)
              return (
                <button
                  key={rule.id}
                  onClick={() => onToggleRule(rule.id)}
                  className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    checked
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100'
                      : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <span className={`text-sm font-bn ${checked ? 'line-through opacity-80' : ''}`}>
                    {rule.text}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h3 className="text-base font-bold font-bn text-white mb-2">আজকের রিফ্লেকশন / নোটস</h3>
          <p className="text-xs text-slate-400 font-bn mb-3">
            আজ কোন টপিকটা ভালো বুঝেছো, আর কোথায় ভুল হয়েছে? লিখে রাখো।
          </p>
          <textarea
            value={reflection}
            onChange={(e) => onChangeReflection(e.target.value)}
            rows={4}
            placeholder="যেমন: আজ ফিজিক্স ভেক্টরের ম্যাথ ভালো হয়েছে, তবে কালকে কেমিস্ট্রি কোয়ান্টাম সংখ্যা আবার রিভিশন দিতে হবে..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none font-bn"
          />
        </div>
      </div>

      <div className="lg:col-span-2 rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-950/40 to-slate-900/80 p-6 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-300 mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            HSC 2028 Pledge
          </div>
          <h3 className="text-2xl font-bold font-bn text-white leading-snug mb-4">
            “অজুহাত নয়, আজ আমি শুধু ডিসিপ্লিন বেছে নিচ্ছি।”
          </h3>
          <p className="text-sm font-bn text-slate-300 leading-relaxed">
            আমি প্রতিজ্ঞা করছি যে HSC 2028 বিজ্ঞান বিভাগের জন্য আমার প্রতিদিনের নির্ধারিত পড়া কোনো অজুহাত ছাড়াই শেষ করবো। সোশ্যাল মিডিয়ার চেয়ে আমার ভবিষ্যৎ, বাবা-মায়ের স্বপ্ন ও নিজের লক্ষ্য আমার কাছে বেশি গুরুত্বপূর্ণ।
          </p>
        </div>

        <button
          onClick={onSignPledge}
          className={`mt-8 w-full rounded-xl py-3.5 text-sm font-bold font-bn transition ${
            pledgeSigned
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
              : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20'
          }`}
        >
          {pledgeSigned ? '✓ আজকের শপথ স্বাক্ষরিত হয়েছে' : 'আজকের শপথে স্বাক্ষর করো'}
        </button>
      </div>
    </div>
  )
}
