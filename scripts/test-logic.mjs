// Logic tests — bundle the pure modules with esbuild (so extensionless
// relative imports work in node), then assert the invariants that keep the
// app correct across rebuilds: content integrity, scoring, quiz helpers.
import { build } from 'esbuild'

await build({
  entryPoints: ['src/core/util.js', 'src/core/quiz.js', 'src/data/bank.js', 'src/data/curriculum.js'],
  bundle: true,
  format: 'esm',
  outdir: '.testbuild',
  platform: 'browser',
  logLevel: 'silent',
})

const { dayKey, daysBetween, addDaysKey, clamp, shuffle, uid, disciplineScore } = await import('../.testbuild/core/util.js')
const { isValidMcq, cleanMcqs, stripKey, grade, pickQuestions } = await import('../.testbuild/core/quiz.js')
const { QUIZ_BANK } = await import('../.testbuild/data/bank.js')
const { SUBJECTS, TOTAL_CHAPTERS, ROUTINE, ROUTINE_TITLES, EXAM_TARGET } = await import('../.testbuild/data/curriculum.js')

let failed = 0
const eq = (actual, expected, label) => {
  const ok = Object.is(actual, expected)
  if (!ok) failed += 1
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} (got ${JSON.stringify(actual)})`)
}
const truthy = (cond, label) => {
  if (!cond) failed += 1
  console.log(`${cond ? 'PASS' : 'FAIL'} ${label}`)
}

// --- content integrity ---
eq(QUIZ_BANK.length, 32, 'quiz bank holds exactly 32 MCQs')
truthy(QUIZ_BANK.every(isValidMcq), 'every bank MCQ passes the validator')
truthy(new Set(QUIZ_BANK.map((q) => q.id)).size === 32, 'bank MCQ ids are unique')
eq(SUBJECTS.length, 9, '9 subjects')
eq(TOTAL_CHAPTERS, 70, '70 chapters total')
eq(EXAM_TARGET, '2028-06-18', 'exam target date')
eq(ROUTINE.length, 8, 'routine has 8 blocks')
truthy(ROUTINE.every((r) => ROUTINE_TITLES.has(r.title)), 'routine titles derive from ROUTINE')

// --- date helpers (local-TZ, day-granular) ---
truthy(/^\d{4}-\d{2}-\d{2}$/.test(dayKey()), 'dayKey is YYYY-MM-DD')
eq(daysBetween('2028-01-01', '2028-01-05'), 4, 'daysBetween counts day gaps')
eq(daysBetween('2028-01-05', '2028-01-01'), -4, 'daysBack is negative')
eq(addDaysKey('2028-01-31', 1), '2028-02-01', 'addDaysKey rolls over months')
eq(addDaysKey('2028-03-01', -1), '2028-02-29', 'addDaysKey handles leap years')

// --- scoring: 40% tasks + 40% rules + 20% pledge, clamped to 0..100 ---
eq(disciplineScore({ taskPct: 100, rulesDone: 5, signed: true }), 100, 'perfect inputs → 100')
eq(disciplineScore({ taskPct: 0, rulesDone: 0, signed: false }), 0, 'zero inputs → 0')
eq(disciplineScore({ taskPct: 50, rulesDone: 2, signed: true }), 56, 'mid inputs → 20+16+20 = 56')
eq(disciplineScore({ taskPct: 120, rulesDone: 9, signed: true }), 100, 'clamped high')
eq(disciplineScore({ taskPct: -10, rulesDone: -3, signed: true }), 20, 'clamped lows still earn the pledge 20')

// --- misc utils ---
eq(clamp(150, 0, 100), 100, 'clamp high')
eq(clamp(-5, 0, 100), 0, 'clamp low')
truthy(shuffle([1, 2, 3, 4, 5]).length === 5, 'shuffle preserves length')
truthy(typeof uid('x') === 'string' && uid('x').startsWith('x_'), 'uid uses prefix')

// --- quiz helpers ---
eq(stripKey([{ id: 'a', q: '?', options: ['1'], answer: 0 }])[0].answer, undefined, 'stripKey removes the answer key')
eq(grade([['a', 0]], [{ id: 'a', answer: 0 }]), 1, 'grade counts correct picks')
eq(grade([['a', 1]], [{ id: 'a', answer: 0 }]), 0, 'grade counts wrong picks as 0')
eq(grade([[undefined, 1]], [{ id: 'a', answer: 0 }]), 0, 'grade tolerates junk pairs')
const picked = pickQuestions(QUIZ_BANK, 5)
eq(picked.length, 5, 'pickQuestions returns n')
truthy(picked.every((q) => QUIZ_BANK.includes(q)), 'pickQuestions draws from the pool')

// --- sanitizer keeps clean custom questions, drops corrupted ones ---
eq(cleanMcqs([QUIZ_BANK[0], { id: 'bad', q: '' }]).length, 1, 'cleanMcqs drops corrupted entries')

if (failed > 0) {
  console.error(`\n${failed} test(s) FAILED`)
  process.exit(1)
}
console.log('\nAll logic tests passed ✅')
