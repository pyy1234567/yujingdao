import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { predict, coefficients } from '../../engine/memory.mjs'
import { load } from './traces.mjs'
import { fit } from './fit.mjs'

const round = n => +n.toFixed(7)
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length
const { train, test, data } = await load(process.argv.slice(2).find(s => !s.startsWith('--')))
const prior = train.reduce((s, row) => s + row[4], 0) / train.length
const fitted = fit(train)
console.log('Train-only coefficients', fitted)
assert.deepEqual(fitted, coefficients, 'Published model differs from train-only fit')
const [a, b, c] = fit(train, false)
train.length = 0

const scores = {
  global: () => prior,
  smoothed: r => (r.correct + 5 * prior) / (r.correct + r.wrong + 5),
  history: r => 1 / (1 + Math.exp(-a - b * Math.log1p(r.correct) - c * Math.log1p(r.wrong))),
  memory: predict
}

function metrics(rows, score) {
  let mse = 0, mae = 0, ce = 0, observed = 0, forecast = 0
  for (const row of rows) {
    const p = score(row), y = row.y
    mse += (p - y) ** 2
    mae += Math.abs(p - y)
    ce -= y * Math.log(p) + (1 - y) * Math.log1p(-p)
    observed += y
    forecast += p
  }
  const n = rows.length
  return { n, observed: round(observed/n), forecast: round(forecast/n), mse: round(mse/n),
    mae: round(mae/n), crossEntropy: round(ce/n) }
}

// Mean error fraction among the three riskiest items in a simultaneous lesson.
// Every candidate tied at the boundary gets equal inclusion probability.
function top3(group, score) {
  const values = group.map(score)
  const boundary = [...values].sort((x, y) => x - y)[2]
  let sum = 0, ties = 0, tiedSum = 0, taken = 0
  for (let i = 0; i < group.length; i++) {
    if (values[i] < boundary) { sum += 1 - group[i].y; taken++ }
    if (values[i] === boundary) { tiedSum += 1 - group[i].y; ties++ }
  }
  return (sum + tiedSum * (3 - taken) / ties) / 3
}

// Paired cluster bootstrap. A sampled learner contributes all their eligible sessions.
function interval(users, baseline) {
  let seed = 20261215
  const deltas = users.map(rows => [rows.length, rows.reduce((s, r) => s + r.memory - r[baseline], 0)])
  const diffs = []
  for (let rep = 0; rep < 1000; rep++) {
    let sum = 0, n = 0
    for (let j = 0; j < users.length; j++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const [count, delta] = deltas[Math.floor(seed / 2 ** 32 * users.length)]
      sum += delta
      n += count
    }
    diffs.push(sum / n)
  }
  diffs.sort((x, y) => x - y)
  return [round(diffs[24]), round(diffs[974])]
}

function ranking(rows) {
  const policies = { ...scores, longestGap: r => -r.days }
  const sessions = new Map(), users = new Map(), results = []
  for (const row of rows) {
    const key = row.user + '/' + row.ts
    if (!sessions.has(key)) sessions.set(key, [])
    sessions.get(key).push(row)
  }
  let candidates = 0
  for (const group of sessions.values()) {
    if (group.length < 6) continue
    const { user } = group[0]
    candidates += group.length
    const rec = {}
    for (const [name, score] of Object.entries(policies)) rec[name] = top3(group, score)
    if (!users.has(user)) users.set(user, [])
    users.get(user).push(rec)
    results.push(rec)
  }
  const top3ErrorFraction = {}, memoryMinusBaselineCI95 = {}
  for (const name of Object.keys(policies)) {
    top3ErrorFraction[name] = round(mean(results.map(r => r[name])))
    if (name !== 'memory') memoryMinusBaselineCI95[name] = interval([...users.values()], name)
  }
  return { users: users.size, sessions: results.length, candidates, top3ErrorFraction, memoryMinusBaselineCI95 }
}

const slices = {
  seen1to3: r => r.correct + r.wrong <= 3,
  seen4to9: r => r.correct + r.wrong >= 4 && r.correct + r.wrong < 10,
  seen10plus: r => r.correct + r.wrong >= 10,
  gapUnderDay: r => r.days < 1,
  gap1to7: r => r.days >= 1 && r.days < 7,
  gap7plus: r => r.days >= 7,
  neverWrong: r => !r.wrong,
  previousErrors: r => !!r.wrong,
  lowRecall: r => r.y < 0.5,
  predictedOver90: r => predict(r) > 0.9
}
const result = { data, prior: round(prior), historyCoefficients: [a, b, c], coefficients,
  prediction: {}, slices: {}, ranking: ranking(test) }
for (const [name, score] of Object.entries(scores)) result.prediction[name] = metrics(test, score)
for (const [name, filter] of Object.entries(slices)) result.slices[name] = metrics(test.filter(filter), predict)
const report = JSON.stringify(result, null, 2) + '\n'
console.log(report)
const output = new URL('./results.json', import.meta.url)
if (process.argv.includes('--verify')) assert.deepEqual(result, JSON.parse(await readFile(output, 'utf8')))
if (process.argv.includes('--save')) await writeFile(output, report)
