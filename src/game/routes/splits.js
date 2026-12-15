// Break cumulative checkpoint splits (hundredths of a second) into per-leg
// durations and optional deltas against a previous personal best.
export function legSplits(splits, previous, courseLegs) {
  if (!Array.isArray(splits) || !Array.isArray(courseLegs) || !courseLegs.length) return []
  const needed = courseLegs.at(-1).end + 1
  if (splits.length < needed) return []
  const hasPrev = Array.isArray(previous) && previous.length >= needed
  return courseLegs.map(({ name, end }, i) => {
    const start = i ? splits[courseLegs[i - 1].end] : 0
    const time = splits[end] - start
    const prev = hasPrev ? previous[end] - (i ? previous[courseLegs[i - 1].end] : 0) : null
    return { name, time, delta: prev === null ? null : time - prev }
  })
}
