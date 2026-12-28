export const sum = rows => rows.reduce((total, t) => total + (t.pnl ?? 0), 0)
export const rate = (amount, base) => base > 0 ? 100 * amount / base : null

export function ledger(state) {
  const trades = Object.entries(state.trades).map(([id, t]) => ({...t, id}))
    .sort((a,b) => (a.date+a.opened).localeCompare(b.date+b.opened))
  const days = new Map(Object.keys(state.days).map(key => [key, []]))
  for (const trade of trades) {
    if (!days.has(trade.date)) days.set(trade.date, [])
    days.get(trade.date).push(trade)
  }
  const keys = [...days.keys()].sort()
  function start(date, includeToday = true) {
    let balance = state.account.capital
    for (const key of keys) {
      if (key >= date) break
      balance = state.days[key]?.start ?? balance
      if (balance !== null) balance += sum(days.get(key))
    }
    return includeToday ? state.days[date]?.start ?? balance : balance
  }
  function stats(rows, base) {
    const closed = rows.filter(t => t.status !== 'Open')
    const wins = closed.filter(t => t.pnl > 0).length
    const pnl = sum(closed)
    return {rows, closed, wins, pnl, base, percent: rate(pnl,base), winRate: rate(wins,closed.length),
      open: rows.length - closed.length}
  }
  return {
    start, trades,
    current: start('9999-99-99'),
    all: stats(trades, state.account.capital),
    month: key => stats(trades.filter(t => t.date.startsWith(key)), start(key+'-01')),
    day: key => stats(days.get(key) ?? [], start(key))
  }
}
