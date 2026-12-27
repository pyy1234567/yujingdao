// Held-out results and fitting procedure in eval/memory/. Use as a ranking signal.
export const coefficients = Object.freeze([2.01247706, 0.35532897, -0.68744839, -0.10948076])

export function features({ correct, wrong, days }) {
  return [1, Math.log1p(correct), Math.log1p(wrong), Math.log1p(days)]
}

export function predict({ correct = 0, wrong = 0, days = 0 } = {}) {
  if (correct + wrong <= 0) return 0.5 // Unknown, unobserved in the training data.
  const [, hit, miss, lag] = features({ correct, wrong, days: Math.max(0, days) })
  const [bias, a, b, c] = coefficients
  return 1 / (1 + Math.exp(-(bias + a * hit + b * miss + c * lag)))
}
