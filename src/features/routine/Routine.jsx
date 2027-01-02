import { Clock, CalendarDays, Plus, Sparkles } from 'lucide-react'
import { FINAL_DAILY_ROUTINE } from '../../data/syllabus'
import { useCommands } from '../../store/store'
import { Card } from '../../components/ui'

export default function Routine({ onCopied }) {
  const commands = useCommands()
  const totalMin = FINAL_DAILY_ROUTINE.reduce((acc, item) => acc + item.durationMin, 0)
  const hrs = Math.floor(totalMin / 60)
  const mins = totalMin % 60

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 mb-2">
              <Clock className="h-3.5 w-3.5" />
              স্থায়ী রুটিন • প্রতিদিন ({hrs} ঘণ্টা {mins} মিনিট)
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              ডেইলি স্টাডি রুটিন (HSC + Admission)
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              এটি তোমার প্রতিদিনের ফিক্সড রুটিন। ৭০% HSC বোর্ড বেসিক/CQ + ৩০% অ্যাডমিশন MCQ।
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await commands.loadRoutine()
              onCopied?.()
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition shadow-sm"
          >
            <Plus className="h-4 w-4" />
            আজকের পড়ায় যোগ করুন
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {FINAL_DAILY_ROUTINE.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {item.title}
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold mt-1">{item.subject}</p>
              </div>
              <span className="shrink-0 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                {item.durationMin} মি.
              </span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 p-5">
          <h3 className="text-base font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2 mb-2">
            <CalendarDays className="h-5 w-5" />
            শুক্রবার স্পেশাল রুটিন (রিভিশন + এক্সাম)
          </h3>
          <ul className="space-y-1.5 text-sm text-emerald-900/90 dark:text-emerald-200">
            <li>• সকাল: সারা সপ্তাহের দাগানো বই ও ভুলের খাতা রিভিশন (২ ঘণ্টা)</li>
            <li>• বিকাল: টাইমড লাইভ এক্সাম / মডেল টেস্ট (৫০ MCQ)</li>
            <li>• সন্ধ্যা: মিস হওয়া বা দুর্বল টপিক ক্লিয়ার করা (১.৫ ঘণ্টা)</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-500/10 p-5">
          <h3 className="text-base font-bold text-blue-800 dark:text-blue-300 flex items-center gap-2 mb-2">
            <Sparkles className="h-5 w-5" />
            মাসিক পড়ার হিসাব
          </h3>
          <ul className="space-y-1.5 text-sm text-blue-900/90 dark:text-blue-200">
            <li>
              • প্রতিদিন (শনি–বৃহস্পতি): <strong>৬ ঘণ্টা ৩০ মিনিট</strong>
            </li>
            <li>
              • প্রতি সপ্তাহে (শুক্রবারসহ): <strong>৪২ ঘণ্টা ৩০ মিনিট</strong>
            </li>
            <li>
              • প্রতি মাসে: <strong>প্রায় ১৭০ ঘণ্টা</strong> (১২০h HSC + ৫০h Admission)
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
