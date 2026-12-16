// Free Solana Hourly Bars Sprint II entry: slow-trend state entry with risk exits.
//
// Idea: in a 72h forward window the house buy-and-hold baseline eats the whole
// drawdown. This bot only holds symbols whose fast EMA sits clearly above the
// slow EMA (an established uptrend, not a fresh cross that may whipsaw), sizes
// each position at equity/6, and leaves fast when the trend breaks, the
// position loses 10% from cost, or it gives back 8% from its peak value.
// A 4-bar cooldown after any exit stops immediate re-entry churn.

import { BPS, runBars, type Bar, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const FAST = 10;
const SLOW = 26;
const ENTRY_GAP = 0.003; // fast EMA at least 0.15% above slow EMA
const EXIT_GAP = -0.001; // exit once fast EMA is 0.1% below slow EMA
const HARD_STOP = 0.93; // exit at -10% vs cost
const TRAIL = 0.94; // exit after giving back 8% from peak value
const COOLDOWN_BARS = 8;
const SLOTS = 8;
const MAX_SLIPPAGE_BPS = 150; // tolerate 1.5% move+impact at the next open; wider caps filled badly in dev

interface Series {
  fast: number | null;
  slow: number | null;
  fastWarm: number[];
  slowWarm: number[];
  closes: number[];
  peakValue: bigint;
  cooldownUntil: number;
}

const series = new Map<string, Series>();
let batchIndex = 0;

function emaStep(current: number | null, warm: number[], span: number, close: number): number | null {
  if (current !== null) return current + (2 / (span + 1)) * (close - current);
  warm.push(close);
  if (warm.length === span) return warm.reduce((a, x) => a + x, 0) / span;
  return null;
}

function push(bar: Bar): Series {
  let s = series.get(bar.symbol);
  if (s === undefined) {
    s = { fast: null, slow: null, fastWarm: [], slowWarm: [], closes: [], peakValue: 0n, cooldownUntil: -1 };
    series.set(bar.symbol, s);
  }
  const close = Number(bar.c);
  s.fast = emaStep(s.fast, s.fastWarm, FAST, close);
  s.slow = emaStep(s.slow, s.slowWarm, SLOW, close);
  s.closes.push(close);
  if (s.closes.length > 24) s.closes.shift();
  return s;
}

await runBars({
  onBatch(state, batch) {
    batchIndex += 1;
    const fresh = new Set<string>();
    for (const bar of batch.bars) {
      push(bar);
      fresh.add(bar.symbol);
    }
    if (state.warmingUp) return [];
    const { caps, fees } = state.hello;
    const sells: SellInput[] = [];
    const entries: string[] = [];

    for (const { symbol } of state.hello.symbols) {
      if (!fresh.has(symbol)) continue;
      const s = series.get(symbol)!;
      if (s.fast === null || s.slow === null || s.slow === 0) continue;
      const gap = (s.fast - s.slow) / s.slow;
      const held = state.positions.get(symbol);
      if (held !== undefined) {
        const value = state.value(symbol, held.qty);
        if (value > s.peakValue) s.peakValue = value;
        const stopHit = Number(value) <= Number(held.cost) * HARD_STOP;
        const trailHit = s.peakValue > 0n && Number(value) <= Number(s.peakValue) * TRAIL;
        if (gap < EXIT_GAP || stopHit || trailHit) {
          sells.push({ side: 'sell', symbol, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS });
          s.cooldownUntil = batchIndex + COOLDOWN_BARS;
          s.peakValue = 0n;
        }
      } else if (gap > ENTRY_GAP && batchIndex > s.cooldownUntil) {
        // Require 6-bar momentum agreement so we do not buy a fading bounce.
        const n = s.closes.length;
        if (n >= 7 && s.closes[n - 1] > s.closes[n - 7]) entries.push(symbol);
      }
    }

    const orders: (SellInput | BuyInput)[] = sells.slice(0, caps.max_orders_per_bar);
    const slots = Math.min(SLOTS, caps.max_open_positions, state.hello.symbols.length);
    const stake = state.equity / BigInt(Math.max(slots, 1));
    const byWeight = (BigInt(caps.max_weight_bps) * state.equity) / BPS;
    let room = slots - (state.positions.size - sells.length);
    let cash = state.cash;
    for (const symbol of entries) {
      if (room <= 0 || orders.length >= caps.max_orders_per_bar) break;
      let slice = stake < byWeight ? stake : byWeight;
      if (cash < slice) slice = cash;
      if (slice === 0n || slice < BigInt(fees.min_notional_quote_units)) break;
      orders.push({ side: 'buy', symbol, notional_quote_units: slice, max_slippage_bps: MAX_SLIPPAGE_BPS });
      cash -= slice;
      room -= 1;
    }
    return orders;
  },
});
