// V2 learning rules. The log stays append-only; progress is always rebuilt from it.
export const HOUR = 3600000
export const DAY = 86400000

export const outcomes = {
  independent_correct: '自己答对',
  correct_with_hint: '看提示后答对',
  guessed_correct: '有点蒙对',
  incorrect: '答错',
  revealed: '看了答案',
  corrected_after_feedback: '订正后答对',
  guided_correct: '先看解析后答对',
  skipped: '跳过',
}

export const statuses = {
  retry: '需巩固',
  review: '待复习',
  stable: '已稳定',
}

// streak 1 -> review after one day. After each due independent success the interval grows.
export const intervals = [DAY, 3 * DAY, 7 * DAY, 14 * DAY, 30 * DAY]
export const HINT_RETRY = 6 * HOUR
export const MISS_RETRY = DAY

export function normalizeAttempt(e) {
  if (!e || typeof e !== 'object' || !e.id) return e
  if (Object.hasOwn(outcomes, e.outcome)) {
    return { ...e, hintUsed: !!e.hintUsed, hit: !!e.hit }
  }
  // V1 logs: only hit + pick + hint. Immediate retry correctness is not mastery evidence.
  if (e.pick === -1) return { ...e, outcome: 'revealed', hintUsed: !!e.hint, hit: false }
  if (e.mode === 'retry' || e.mode === 'redo') {
    return { ...e, outcome: e.hit ? 'corrected_after_feedback' : 'incorrect', hintUsed: !!e.hint, hit: !!e.hit }
  }
  if (e.hit && e.hint) return { ...e, outcome: 'correct_with_hint', hintUsed: true, hit: true }
  return { ...e, outcome: e.hit ? 'independent_correct' : 'incorrect', hintUsed: !!e.hint, hit: !!e.hit }
}

export function applyAttempt(progress, raw, now = raw.time) {
  const e = normalizeAttempt(raw)
  if (!e?.id || !Object.hasOwn(outcomes, e.outcome)) return progress
  if (e.outcome === 'skipped' || e.outcome === 'corrected_after_feedback') return progress
  const prev = progress[e.id]
  const base = {
    id: e.id,
    status: prev?.status || 'retry',
    streak: prev?.streak || 0,
    dueAt: prev?.dueAt ?? now,
    lastIndependentAt: prev?.lastIndependentAt ?? null,
    exposures: (prev?.exposures || 0) + 1,
    lapses: prev?.lapses || 0,
    hintUses: prev?.hintUses || 0,
    lastAt: now,
    lastOutcome: e.outcome,
  }
  if (e.outcome === 'independent_correct') {
    // Seeing a result again before its scheduled time is not spaced retrieval.
    if (prev && now < prev.dueAt) {
      return { ...progress, [e.id]: { ...prev, exposures: base.exposures, lastAt: now, lastOutcome: e.outcome } }
    }
    if (!prev || prev.streak === 0 || !prev.lastIndependentAt) {
      return { ...progress, [e.id]: { ...base, status: 'review', streak: 1, dueAt: now + intervals[0], lastIndependentAt: now } }
    }
    // Only a success on/after the scheduled due time grows mastery. Early repeats never do.
    const streak = Math.min(prev.streak + 1, intervals.length)
    return { ...progress, [e.id]: { ...base, status: streak >= 2 ? 'stable' : 'review', streak, dueAt: now + intervals[streak - 1], lastIndependentAt: now } }
  }
  if (e.outcome === 'correct_with_hint' || e.outcome === 'guessed_correct') {
    // Guessing or using a hint is "fuzzy": it comes back soon, not after a full day.
    return { ...progress, [e.id]: { ...base, status: 'retry', streak: 0, dueAt: now + HINT_RETRY, lastIndependentAt: null, hintUses: base.hintUses + (e.outcome === 'correct_with_hint' ? 1 : 0), lapses: base.lapses + (prev?.streak > 0 ? 1 : 0) } }
  }
  if (e.outcome === 'guided_correct') {
    // The explanation was seen before this attempt: it is practice after guidance, not mastery evidence.
    return { ...progress, [e.id]: { ...base, status: 'retry', streak: 0, dueAt: now + MISS_RETRY, lastIndependentAt: null, lapses: base.lapses + (prev?.streak > 0 ? 1 : 0) } }
  }
  // incorrect / revealed
  return { ...progress, [e.id]: { ...base, status: 'retry', streak: 0, dueAt: now + MISS_RETRY, lastIndependentAt: null, lapses: base.lapses + (prev?.streak > 0 ? 1 : 0) } }
}

export function rebuildProgress(log = []) {
  return [...log].filter(e => Number.isFinite(e.time)).sort((a, b) => a.time - b.time)
    .reduce((progress, e) => applyAttempt(progress, e, e.time), {})
}

export function isDue(entry, now) {
  return !!entry && entry.dueAt <= now
}

/**
 * Today's session = due reviews first, then unseen items, never early reviews.
 * freshOrder is the preferred ordering of new items (usually the old plan() result).
 */
export function dailyPlan({ candidates = [], progress = {}, size = 5, now = Date.now(), freshOrder = candidates }) {
  const ids = new Set(candidates.map(q => q.id))
  const due = candidates.filter(q => isDue(progress[q.id], now))
    .sort((a, b) => progress[a.id].dueAt - progress[b.id].dueAt || (progress[a.id].status === 'retry' ? -1 : 1))
  const seenFresh = new Set()
  const fresh = freshOrder.filter(q => {
    if (!ids.has(q.id) || progress[q.id] || seenFresh.has(q.id)) return false
    seenFresh.add(q.id)
    return true
  })
  const dueTake = due.slice(0, Math.max(0, size))
  const freshTake = fresh.slice(0, Math.max(0, size - dueTake.length))
  return {
    items: [...dueTake, ...freshTake],
    dueCount: dueTake.length,
    newCount: freshTake.length,
    dueTotal: due.length,
    newTotal: fresh.length,
    capacity: Math.min(size, due.length + fresh.length),
  }
}

/**
 * A small paper with one question kind throughout. Reviews win inside the kind;
 * if there are not enough items of that kind, the paper is shorter rather than mixing formats.
 */
export function coherentPlan({ candidates = [], progress = {}, size = 5, now = Date.now(), freshOrder = candidates, kindOrder = [] }) {
 const seen = new Set(), byKind = new Map()
 for (const q of candidates) {
  const g = byKind.get(q.kind) || { due: [], fresh: [] }
  if (isDue(progress[q.id], now)) g.due.push(q)
  byKind.set(q.kind, g)
 }
 for (const q of freshOrder) {
  if (seen.has(q.id) || progress[q.id] || !byKind.has(q.kind)) continue
  seen.add(q.id); byKind.get(q.kind).fresh.push(q)
 }
 for (const g of byKind.values()) g.due.sort((a, b) => progress[a.id].dueAt - progress[b.id].dueAt)
 const rank = k => { const i = kindOrder.indexOf(k); return i < 0 ? kindOrder.length : i }
 const kinds = [...byKind.keys()].filter(k => byKind.get(k).due.length || byKind.get(k).fresh.length)
  .sort((a, b) => {
   const A = byKind.get(a), B = byKind.get(b)
   if (!!A.due.length !== !!B.due.length) return A.due.length ? -1 : 1
   if (A.due.length) return progress[A.due[0].id].dueAt - progress[B.due[0].id].dueAt || rank(a) - rank(b)
   return rank(a) - rank(b)
  })
 const kind = kinds[0]
 if (!kind) return { items: [], dueCount: 0, newCount: 0, dueTotal: 0, newTotal: 0, capacity: 0, kind: null }
 const g = byKind.get(kind), dueTake = g.due.slice(0, size), freshTake = g.fresh.slice(0, size - dueTake.length)
 return { items: [...dueTake, ...freshTake], dueCount: dueTake.length, newCount: freshTake.length, dueTotal: g.due.length, newTotal: g.fresh.length, capacity: Math.min(size, dueTake.length + freshTake.length), kind }
}

export function dueCount(candidates, progress, now) {
  return candidates.filter(q => isDue(progress[q.id], now)).length
}

export function nextSize(preferred, capacity) {
  const cap = Math.max(0, capacity)
  if (cap === 0) return 0
  const ceiling = Math.min(preferred, cap)
  const choices = [...new Set([3, 5, 10, cap].filter(n => n > 0 && n <= cap))]
  return choices.includes(ceiling) ? ceiling : Math.max(...choices.filter(n => n <= ceiling), Math.min(...choices))
}

export function availableSizes(capacity) {
  const cap = Math.max(0, capacity)
  if (!cap) return []
  if (cap > 10) return [3, 5, 10]
  return [...new Set([3, 5, 10, cap].filter(n => n > 0 && n <= cap))].sort((a, b) => a - b)
}

export function outcomeStats(log = [], progress = null, now = Date.now()) {
  const normalized = log.map(normalizeAttempt).filter(e => e && Object.hasOwn(outcomes, e.outcome))
  const graded = normalized.filter(e => e.outcome !== 'skipped')
  const counts = Object.fromEntries(Object.keys(outcomes).map(k => [k, 0]))
  for (const e of normalized) counts[e.outcome]++
  const first = graded.filter(e => e.outcome !== 'corrected_after_feedback' && e.outcome !== 'guided_correct')
  const firstAttempts = first.length
  const independentCorrect = counts.independent_correct
  const independentRate = firstAttempts ? Math.round(independentCorrect * 100 / firstAttempts) : null
  const p = progress || rebuildProgress(log)
  const states = Object.values(p)
  const due = states.filter(x => isDue(x, now)).length
  return {
    ...counts,
    graded: graded.length,
    unique: new Set(graded.map(e => e.id)).size,
    firstAttempts,
    independentRate,
    due,
    retry: states.filter(x => x.status === 'retry').length,
    review: states.filter(x => x.status === 'review').length,
    stable: states.filter(x => x.status === 'stable').length,
  }
}

export function localDay(t) {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function nextDueText(entry, now) {
  if (!entry) return ''
  const ms = entry.dueAt - now
  if (ms <= 0) return '现在就可以复习'
  if (ms < HOUR) return Math.max(1, Math.round(ms / 60000)) + ' 分钟后'
  if (ms < DAY) return Math.round(ms / HOUR) + ' 小时后'
  return Math.max(1, Math.round(ms / DAY)) + ' 天后'
}
