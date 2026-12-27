import assert from 'node:assert/strict'

// Multivariate Newton updates for logistic regression on the mean recall per trace.
// Input rows contain [intercept, log1p(correct), log1p(wrong), log1p(days), target].
export function fit(train, withTime = true) {
  const n = withTime ? 4 : 3
  const weights = Array(n).fill(0)
  for (let epoch = 0; epoch < 30; epoch++) {
    const system = Array.from({ length: n }, () => Array(n + 1).fill(0))
    for (const row of train) {
      let z = 0
      for (let i = 0; i < n; i++) z += weights[i] * row[i]
      const p = 1 / (1 + Math.exp(-z))
      for (let i = 0; i < n; i++) {
        const v = row[i] * p * (1 - p)
        for (let j = 0; j < n; j++) system[i][j] += v * row[j]
        system[i][n] += (row[4] - p) * row[i]
      }
    }
    // The Hessian is positive definite on this full-rank design.
    for (let i = 0; i < n; i++) {
      const pivot = system[i][i]
      assert.ok(pivot > 1e-10)
      for (let j = i; j <= n; j++) system[i][j] /= pivot
      for (let j = 0; j < n; j++) {
        if (j === i) continue
        const ratio = system[j][i]
        for (let k = i; k <= n; k++) system[j][k] -= ratio * system[i][k]
      }
    }
    for (let i = 0; i < n; i++) weights[i] += system[i][n]
    if (system.every(row => Math.abs(row[n]) < 1e-10)) return weights.map(v => +v.toFixed(8))
  }
  throw new Error('Logistic regression did not converge')
}
