/**
 * Statistical Analysis Service
 * 
 * Provides statistical analysis methods for demographic data
 * including distributions, correlations, and hypothesis testing.
 */

export class StatisticalAnalysis {
  /**
   * Calculate mean (average)
   */
  static mean(values) {
    if (values.length === 0) return 0
    return values.reduce((sum, val) => sum + val, 0) / values.length
  }

  /**
   * Calculate median
   */
  static median(values) {
    if (values.length === 0) return 0
    const sorted = [...values].sort((a, b) => a - b)
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  }

  /**
   * Calculate mode (most frequent value)
   */
  static mode(values) {
    if (values.length === 0) return null
    const frequency = {}
    let maxFreq = 0
    let mode = null

    values.forEach(val => {
      frequency[val] = (frequency[val] || 0) + 1
      if (frequency[val] > maxFreq) {
        maxFreq = frequency[val]
        mode = val
      }
    })

    return mode
  }

  /**
   * Calculate standard deviation
   */
  static standardDeviation(values) {
    if (values.length === 0) return 0
    const avg = this.mean(values)
    const squareDiffs = values.map(val => Math.pow(val - avg, 2))
    const avgSquareDiff = squareDiffs.reduce((sum, val) => sum + val, 0) / values.length
    return Math.sqrt(avgSquareDiff)
  }

  /**
   * Calculate variance
   */
  static variance(values) {
    if (values.length === 0) return 0
    const avg = this.mean(values)
    const squareDiffs = values.map(val => Math.pow(val - avg, 2))
    return squareDiffs.reduce((sum, val) => sum + val, 0) / values.length
  }

  /**
   * Calculate quartiles
   */
  static quartiles(values) {
    if (values.length === 0) return { q1: 0, q2: 0, q3: 0 }
    const sorted = [...values].sort((a, b) => a - b)
    const q1Index = Math.floor(sorted.length * 0.25)
    const q2Index = Math.floor(sorted.length * 0.5)
    const q3Index = Math.floor(sorted.length * 0.75)

    return {
      q1: sorted[q1Index],
      q2: sorted[q2Index],
      q3: sorted[q3Index],
      iqr: sorted[q3Index] - sorted[q1Index],
    }
  }

  /**
   * Calculate percentile
   */
  static percentile(values, p) {
    if (values.length === 0) return 0
    const sorted = [...values].sort((a, b) => a - b)
    const index = (p / 100) * (sorted.length - 1)
    const lower = Math.floor(index)
    const upper = Math.ceil(index)
    const weight = index % 1

    if (lower === upper) {
      return sorted[lower]
    }

    return sorted[lower] * (1 - weight) + sorted[upper] * weight
  }

  /**
   * Calculate z-score
   */
  static zScore(value, mean, stdDev) {
    if (stdDev === 0) return 0
    return (value - mean) / stdDev
  }

  /**
   * Calculate correlation coefficient (Pearson)
   */
  static correlation(x, y) {
    if (x.length !== y.length || x.length === 0) return 0

    const meanX = this.mean(x)
    const meanY = this.mean(y)
    const stdDevX = this.standardDeviation(x)
    const stdDevY = this.standardDeviation(y)

    if (stdDevX === 0 || stdDevY === 0) return 0

    let sum = 0
    for (let i = 0; i < x.length; i++) {
      sum += ((x[i] - meanX) / stdDevX) * ((y[i] - meanY) / stdDevY)
    }

    return sum / x.length
  }

  /**
   * Calculate chi-square statistic
   */
  static chiSquare(observed, expected) {
    if (observed.length !== expected.length) return 0

    let sum = 0
    for (let i = 0; i < observed.length; i++) {
      if (expected[i] === 0) continue
      sum += Math.pow(observed[i] - expected[i], 2) / expected[i]
    }

    return sum
  }

  /**
   * Calculate t-statistic for two samples
   */
  static tStatistic(sample1, sample2) {
    const n1 = sample1.length
    const n2 = sample2.length

    if (n1 === 0 || n2 === 0) return 0

    const mean1 = this.mean(sample1)
    const mean2 = this.mean(sample2)
    const var1 = this.variance(sample1)
    const var2 = this.variance(sample2)

    const pooledVar = ((n1 - 1) * var1 + (n2 - 1) * var2) / (n1 + n2 - 2)
    const se = Math.sqrt(pooledVar * (1 / n1 + 1 / n2))

    if (se === 0) return 0
    return (mean1 - mean2) / se
  }

  /**
   * Calculate confidence interval
   */
  static confidenceInterval(values, confidence = 0.95) {
    if (values.length === 0) return { lower: 0, upper: 0 }

    const mean = this.mean(values)
    const stdDev = this.standardDeviation(values)
    const n = values.length
    const se = stdDev / Math.sqrt(n)

    // Using z-score for large samples (n > 30)
    const z = confidence === 0.95 ? 1.96 : confidence === 0.99 ? 2.576 : 1.645
    const margin = z * se

    return {
      mean,
      lower: mean - margin,
      upper: mean + margin,
      margin,
    }
  }

  /**
   * Calculate distribution statistics
   */
  static distributionStats(values) {
    if (values.length === 0) return {}

    const sorted = [...values].sort((a, b) => a - b)
    const mean = this.mean(values)
    const median = this.median(values)
    const mode = this.mode(values)
    const stdDev = this.standardDeviation(values)
    const variance = this.variance(values)
    const skewness = this.skewness(values)
    const kurtosis = this.kurtosis(values)

    return {
      count: values.length,
      mean: parseFloat(mean.toFixed(2)),
      median: parseFloat(median.toFixed(2)),
      mode,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      range: sorted[sorted.length - 1] - sorted[0],
      stdDev: parseFloat(stdDev.toFixed(2)),
      variance: parseFloat(variance.toFixed(2)),
      skewness: parseFloat(skewness.toFixed(2)),
      kurtosis: parseFloat(kurtosis.toFixed(2)),
      ...this.quartiles(values),
    }
  }

  /**
   * Calculate skewness
   */
  static skewness(values) {
    if (values.length < 3) return 0

    const mean = this.mean(values)
    const stdDev = this.standardDeviation(values)

    if (stdDev === 0) return 0

    const n = values.length
    const sum = values.reduce((acc, val) => {
      return acc + Math.pow((val - mean) / stdDev, 3)
    }, 0)

    return (n / ((n - 1) * (n - 2))) * sum
  }

  /**
   * Calculate kurtosis
   */
  static kurtosis(values) {
    if (values.length < 4) return 0

    const mean = this.mean(values)
    const stdDev = this.standardDeviation(values)

    if (stdDev === 0) return 0

    const n = values.length
    const sum = values.reduce((acc, val) => {
      return acc + Math.pow((val - mean) / stdDev, 4)
    }, 0)

    return (n * (n + 1) / ((n - 1) * (n - 2) * (n - 3))) * sum - (3 * (n - 1) * (n - 1)) / ((n - 2) * (n - 3))
  }

  /**
   * Create frequency distribution
   */
  static frequencyDistribution(values, binCount = 10) {
    if (values.length === 0) return []

    const min = Math.min(...values)
    const max = Math.max(...values)
    const binWidth = (max - min) / binCount

    const bins = Array(binCount).fill(0)
    const binLabels = []

    for (let i = 0; i < binCount; i++) {
      const binStart = min + i * binWidth
      const binEnd = binStart + binWidth
      binLabels.push(`${binStart.toFixed(1)}-${binEnd.toFixed(1)}`)
    }

    values.forEach(val => {
      let binIndex = Math.floor((val - min) / binWidth)
      if (binIndex === binCount) binIndex = binCount - 1
      bins[binIndex]++
    })

    return bins.map((count, idx) => ({
      bin: binLabels[idx],
      count,
      percentage: ((count / values.length) * 100).toFixed(1),
    }))
  }

  /**
   * Perform linear regression
   */
  static linearRegression(x, y) {
    if (x.length !== y.length || x.length < 2) {
      return { slope: 0, intercept: 0, r2: 0 }
    }

    const n = x.length
    const meanX = this.mean(x)
    const meanY = this.mean(y)

    let numerator = 0
    let denominator = 0
    let ssRes = 0
    let ssTot = 0

    for (let i = 0; i < n; i++) {
      numerator += (x[i] - meanX) * (y[i] - meanY)
      denominator += (x[i] - meanX) * (x[i] - meanX)
      ssTot += (y[i] - meanY) * (y[i] - meanY)
    }

    const slope = denominator === 0 ? 0 : numerator / denominator
    const intercept = meanY - slope * meanX

    // Calculate R-squared
    for (let i = 0; i < n; i++) {
      const predicted = slope * x[i] + intercept
      ssRes += (y[i] - predicted) * (y[i] - predicted)
    }

    const r2 = ssTot === 0 ? 0 : 1 - (ssRes / ssTot)

    return {
      slope: parseFloat(slope.toFixed(4)),
      intercept: parseFloat(intercept.toFixed(4)),
      r2: parseFloat(r2.toFixed(4)),
      equation: `y = ${slope.toFixed(4)}x + ${intercept.toFixed(4)}`,
    }
  }

  /**
   * Identify outliers using IQR method
   */
  static identifyOutliers(values) {
    if (values.length < 4) return []

    const q = this.quartiles(values)
    const lowerBound = q.q1 - 1.5 * q.iqr
    const upperBound = q.q3 + 1.5 * q.iqr

    return values
      .map((val, idx) => ({ value: val, index: idx }))
      .filter(item => item.value < lowerBound || item.value > upperBound)
  }

  /**
   * Normalize values to 0-1 range
   */
  static normalize(values) {
    if (values.length === 0) return []

    const min = Math.min(...values)
    const max = Math.max(...values)
    const range = max - min

    if (range === 0) return values.map(() => 0.5)

    return values.map(val => (val - min) / range)
  }

  /**
   * Standardize values (z-score normalization)
   */
  static standardize(values) {
    if (values.length === 0) return []

    const mean = this.mean(values)
    const stdDev = this.standardDeviation(values)

    if (stdDev === 0) return values.map(() => 0)

    return values.map(val => (val - mean) / stdDev)
  }

  /**
   * Calculate growth rate
   */
  static growthRate(values) {
    if (values.length < 2) return 0

    const rates = []
    for (let i = 1; i < values.length; i++) {
      if (values[i - 1] === 0) continue
      const rate = ((values[i] - values[i - 1]) / values[i - 1]) * 100
      rates.push(rate)
    }

    return rates.length > 0 ? this.mean(rates) : 0
  }

  /**
   * Calculate compound annual growth rate (CAGR)
   */
  static cagr(startValue, endValue, periods) {
    if (startValue === 0 || periods === 0) return 0
    return (Math.pow(endValue / startValue, 1 / periods) - 1) * 100
  }

  /**
   * Compare two distributions
   */
  static compareDistributions(dist1, dist2) {
    const stats1 = this.distributionStats(dist1)
    const stats2 = this.distributionStats(dist2)
    const tStat = this.tStatistic(dist1, dist2)

    return {
      distribution1: stats1,
      distribution2: stats2,
      tStatistic: parseFloat(tStat.toFixed(4)),
      meanDifference: parseFloat((stats1.mean - stats2.mean).toFixed(2)),
      correlation: parseFloat(this.correlation(dist1, dist2).toFixed(4)),
    }
  }
}

export default StatisticalAnalysis
