import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import papers from '../bank/papers.mjs'
import {
  DAY, HOUR, HINT_RETRY, MISS_RETRY, normalizeAttempt, applyAttempt, rebuildProgress, isDue,
  dailyPlan, coherentPlan, dueCount, outcomeStats, nextDueText, nextSize, availableSizes,
} from '../engine/learning.mjs'

const T = Date.UTC(2026, 11, 21, 2, 0, 0)
const attempt = (over = {}) => ({
  id: 'k-2019_2', pick: 2, hit: true, outcome: 'independent_correct', hintUsed: false,
  time: T, mode: 'daily', exam: 'k', skill: 'word', ...over,
})
const after = (t, d = 0) => applyAttempt(t, attempt({ time: d }), d)

test('legacy v2 attempts map to explicit learning outcomes', () => {
  assert.equal(normalizeAttempt({ id: 'x', hit: true, pick: 0, time: 1, mode: 'practice' }).outcome, 'independent_correct')
  assert.equal(normalizeAttempt({ id: 'x', hit: true, pick: 0, hint: true, time: 1, mode: 'practice' }).outcome, 'correct_with_hint')
  assert.equal(normalizeAttempt({ id: 'x', hit: false, pick: 0, time: 1, mode: 'practice' }).outcome, 'incorrect')
  assert.equal(normalizeAttempt({ id: 'x', hit: false, pick: -1, time: 1, mode: 'practice' }).outcome, 'revealed')
  assert.equal(normalizeAttempt({ id: 'x', hit: true, pick: 0, time: 1, mode: 'retry' }).outcome, 'corrected_after_feedback')
})

test('first independent correct is only review, not mastery', () => {
  const p = after({}, T)
  assert.deepEqual({ status: p['k-2019_2'].status, streak: p['k-2019_2'].streak, dueAt: p['k-2019_2'].dueAt }, { status: 'review', streak: 1, dueAt: T + DAY })
  assert.equal(isDue(p['k-2019_2'], T + DAY - 1), false)
  assert.equal(isDue(p['k-2019_2'], T + DAY), true)
})

test('a guessed-correct self-report is fuzzy: back in 6 hours, no mastery streak or hint count', () => {
  const p = applyAttempt({}, attempt({ outcome: 'guessed_correct' }), T)
  assert.deepEqual({ status: p['k-2019_2'].status, streak: p['k-2019_2'].streak, dueAt: p['k-2019_2'].dueAt, lastIndependentAt: p['k-2019_2'].lastIndependentAt, hintUses: p['k-2019_2'].hintUses }, { status: 'retry', streak: 0, dueAt: T + HINT_RETRY, lastIndependentAt: null, hintUses: 0 })
  assert.equal(outcomeStats([attempt({ outcome: 'guessed_correct' })], p, T).guessed_correct, 1)
})

test('a due independent recall grows interval and only then reaches stable', () => {
  const p1 = after({}, T)
  const p2 = after(p1, T + DAY)
  assert.equal(p2['k-2019_2'].status, 'stable')
  assert.equal(p2['k-2019_2'].streak, 2)
  assert.equal(p2['k-2019_2'].dueAt, T + DAY + 3 * DAY)
  const p3 = after(p2, T + DAY + 3 * DAY)
  assert.equal(p3['k-2019_2'].streak, 3)
  assert.equal(p3['k-2019_2'].dueAt, T + DAY + 3 * DAY + 7 * DAY)
})

test('early repeated correct answers never inflate mastery or push the due date', () => {
  const p1 = after({}, T)
  const p2 = after(p1, T + 1000)
  assert.equal(p2['k-2019_2'].status, 'review')
  assert.equal(p2['k-2019_2'].streak, 1)
  assert.equal(p2['k-2019_2'].dueAt, T + DAY)
  assert.equal(p2['k-2019_2'].exposures, 2)
})

test('wrong and revealed answers become retry after one day; later correct success is needed twice', () => {
  for (const outcome of ['incorrect', 'revealed']) {
    const p1 = after({}, T)
    const p2 = after(p1, T + DAY * 3)
    const afterWrong = applyAttempt(p2, attempt({ outcome, hit: false, pick: outcome === 'revealed' ? -1 : 0, time: T + DAY * 3 + 1000 }), T + DAY * 3 + 1000)
    assert.equal(afterWrong['k-2019_2'].status, 'retry')
    assert.equal(afterWrong['k-2019_2'].streak, 0)
    assert.equal(afterWrong['k-2019_2'].dueAt, T + DAY * 4 + 1000)
    const t = T + DAY * 4 + 1000
    const recovered1 = after(afterWrong, t)
    assert.equal(recovered1['k-2019_2'].status, 'review')
    assert.equal(recovered1['k-2019_2'].streak, 1)
    assert.equal(recovered1['k-2019_2'].dueAt, t + DAY)
    const recovered2 = after(recovered1, t + DAY)
    assert.equal(recovered2['k-2019_2'].status, 'stable')
  }
})

test('hint-assisted correct stays retry, records hint use and is not independent mastery', () => {
  const p = applyAttempt({}, attempt({ outcome: 'correct_with_hint', hintUsed: true }), T)
  const v = p['k-2019_2']
  assert.deepEqual({ status: v.status, streak: v.streak, dueAt: v.dueAt, hintUses: v.hintUses }, { status: 'retry', streak: 0, dueAt: T + HINT_RETRY, hintUses: 1 })
  assert.equal(HINT_RETRY, 6 * HOUR)
  assert.equal(MISS_RETRY, DAY)
})

test('feedback-corrected and skipped attempts do not alter progress', () => {
  const p1 = applyAttempt({}, attempt({ outcome: 'incorrect', hit: false, pick: 0 }), T)
  const before = p1['k-2019_2']
  const p2 = applyAttempt(p1, attempt({ outcome: 'corrected_after_feedback', mode: 'retry', time: T + 2000 }), T + 2000)
  assert.deepEqual(p2, p1)
  const p3 = applyAttempt(p2, { id: 'k-2022_1', outcome: 'skipped', time: T + 3000 }, T + 3000)
  assert.equal(p3['k-2022_1'], undefined)
  assert.equal(p2['k-2019_2'].dueAt, T + MISS_RETRY)
  assert.equal(before.streak, 0)
})

test('answering after seeing an explanation is guided practice, not independent mastery', () => {
  const p = applyAttempt({}, attempt({ outcome: 'guided_correct', time: T }), T)
  assert.equal(p['k-2019_2'].status, 'retry')
  assert.equal(p['k-2019_2'].streak, 0)
  assert.equal(p['k-2019_2'].dueAt, T + MISS_RETRY)
  const s = outcomeStats([attempt({ outcome: 'guided_correct', time: T })], p, T + 1)
  assert.equal(s.guided_correct, 1)
  assert.equal(s.firstAttempts, 0)
  assert.equal(s.independentRate, null)
})

test('progress rebuild is chronological, append-only and ignores out-of-order export order', () => {
  const log = [
    attempt({ time: T + DAY, outcome: 'independent_correct' }),
    attempt({ time: T, outcome: 'independent_correct' }),
    attempt({ time: T + 10, outcome: 'corrected_after_feedback', mode: 'retry' }),
  ]
  const p = rebuildProgress(log)
  assert.equal(p['k-2019_2'].streak, 2)
  assert.equal(p['k-2019_2'].status, 'stable')
})

test('daily plan takes due reviews first, then unseen items; never early reviews', () => {
  const cand = papers.slice(0, 12)
  let p = {}
  p = applyAttempt(p, { id: cand[0].id, outcome: 'incorrect', hit: false, time: T - DAY - 500 }, T - DAY - 500)
  p = applyAttempt(p, { id: cand[1].id, outcome: 'independent_correct', time: T - 1000 }, T - 1000)
  p = applyAttempt(p, { id: cand[2].id, outcome: 'independent_correct', time: T - DAY - 100 }, T - DAY - 100)
  const freshOrder = [cand[5], cand[4], cand[3], cand[0], ...cand]
  const plan = dailyPlan({ candidates: cand, progress: p, size: 5, now: T, freshOrder })
  assert.deepEqual(plan.items.map(q => q.id), [cand[0].id, cand[2].id, cand[5].id, cand[4].id, cand[3].id])
  assert.equal(plan.dueCount, 2)
  assert.equal(plan.newCount, 3)
  assert.equal(plan.dueTotal, 2)
  assert.equal(plan.newTotal, 9)
  assert.equal(dueCount(cand, p, T), 2)
  assert.ok(!plan.items.some(q => q.id === cand[1].id))
  assert.equal(dailyPlan({ candidates: cand, progress: p, size: 1, now: T, freshOrder }).items[0].id, cand[0].id)
})

test('supply helpers expose real capacity instead of fake 10-question choices', () => {
  assert.deepEqual(availableSizes(0), [])
  assert.deepEqual(availableSizes(2), [2])
  assert.deepEqual(availableSizes(4), [3, 4])
  assert.deepEqual(availableSizes(6), [3, 5, 6])
  assert.deepEqual(availableSizes(24), [3, 5, 10])
  assert.equal(nextSize(5, 2), 2)
  assert.equal(nextSize(10, 6), 6)
  assert.equal(nextSize(10, 24), 10)
  assert.equal(nextDueText({ dueAt: T }, T), '现在就可以复习')
  assert.equal(nextDueText({ dueAt: T + 2 * HOUR }, T), '2 小时后')
})

test('outcome stats separate independent success from hints, reveals and corrections', () => {
  const log = [
    attempt({ time: T, outcome: 'independent_correct' }),
    attempt({ id: 'k-2017_3', time: T + 1, outcome: 'correct_with_hint', hintUsed: true }),
    attempt({ id: 'k-2013_13', time: T + 2, outcome: 'revealed', hit: false, pick: -1 }),
    attempt({ id: 'k-2022_1', time: T + 3, outcome: 'skipped', hit: false }),
    attempt({ time: T + 4, outcome: 'corrected_after_feedback', mode: 'retry' }),
    attempt({ time: T + 5, outcome: 'independent_correct' }),
  ]
  const p = rebuildProgress(log)
  const s = outcomeStats(log, p, T + 10)
  assert.equal(s.independent_correct, 2)
  assert.equal(s.correct_with_hint, 1)
  assert.equal(s.revealed, 1)
  assert.equal(s.skipped, 1)
  assert.equal(s.corrected_after_feedback, 1)
  assert.equal(s.firstAttempts, 4)
  assert.equal(s.independentRate, 50)
  assert.equal(s.unique, 3)
  assert.equal(s.stable, 0)
  assert.equal(s.review, 1)
})

test('an item that was stable re-enters retry after a lapse and must rebuild evidence', () => {
  let p = after({}, T)
  p = after(p, T + DAY)
  assert.equal(p['k-2019_2'].status, 'stable')
  const t = p['k-2019_2'].dueAt
  p = applyAttempt(p, attempt({ outcome: 'incorrect', hit: false, pick: 0, time: t }), t)
  assert.equal(p['k-2019_2'].status, 'retry')
  assert.equal(p['k-2019_2'].streak, 0)
  assert.equal(p['k-2019_2'].lapses, 1)
  p = after(p, t + DAY)
  assert.equal(p['k-2019_2'].status, 'review')
})

test('archived V3.4 standalone contains V2 flow and learning markers', () => {
  const html = readFileSync('v34/语境岛.html', 'utf8')
  for (const text of ['isle-v3', '确认答案', '给你一点提示', '今天要复习', '保存学习记录', '从文件恢复', '先看解析后答对']) {
    assert.ok(html.includes(text), `bundle missing ${text}`)
  }
  assert.ok(!html.includes('guideOpen=a||run.hint||!!q.stem'))
})

test('a small paper stays in one question kind: four easy context questions, never a forced mix', () => {
  const order = ['sense','writing','trans','paraphrase','fill','cloze','read']
  const p = coherentPlan({ candidates: papers, progress: {}, size: 5, now: 10, freshOrder: papers, kindOrder: order })
  assert.equal(p.kind, 'sense')
  assert.equal(p.items.length, 4)
  assert.ok(p.items.every(q => q.kind === 'sense'))
  assert.ok(p.items.every((q,i,a) => i === 0 || a[i-1].stage <= q.stage))
  const t = coherentPlan({ candidates: papers.filter(q => q.kind === 'trans'), progress: {}, size: 5, now: 10, freshOrder: papers.filter(q => q.kind === 'trans'), kindOrder: order })
  assert.equal(t.kind, 'trans'); assert.equal(t.items.length, 5)
  assert.ok(t.items.every(q => q.kind === 'trans'))
})
