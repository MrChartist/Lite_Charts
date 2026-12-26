// Order blocks: the last opposite candle before a move that breaks structure.
//
//   orderBlocks(rows, { swing = 5, strength = 1, count = 3, body = false, wickBreak = false }?) -> { bull, bear, blocks }
//
// A swing high is a bar whose high no bar within `swing` bars either side exceeds; it is known `swing` bars later. The first
// close above the latest swing high breaks structure upwards. The bullish block is then the last falling candle at or before
// the lowest bar between that swing and the break (with no falling candle there, the lowest bar itself), stretched down to that
// low. The move from the block's far edge to the breaking close must be at least `strength` average true ranges (14 bars, a
// plain mean of what there is before that). A bearish block mirrors all of this below a swing low.
//
// A block starts on its candle but exists only from the bar that broke structure (`confirmed`), so nothing is drawn before it
// could be known and later bars never move a block or remove one from the past. After that it is `fresh` until price comes back
// into it, then `tested`, and `broken` once a bar closes (with `wickBreak`: trades) beyond its far edge.
//
// `bull` / `bear` are aligned with the rows: the near edge of the closest block still standing at each bar (support below,
// resistance above) among the newest `count` a side. `blocks` is every block found, oldest first. Linear in the rows for a
// fixed `swing`. Needs candlestick rows; a bar with a bad value is skipped.

import type { Time } from '../core/time';
import { rawCol } from './cols';
import { scanPivots } from './pivot-high-low';
import { nanArray } from './series';
import { finiteOr, period, points } from './shared';
import type { IndicatorPoint, IndicatorRow } from './shared';

export interface OrderBlocksOptions {
  /** Bars each side that make a swing high or low. Default 5. */
  swing?: number;
  /** How far the move must go, in average true ranges. Default 1; 0 takes every break. */
  strength?: number;
  /** Newest standing blocks a side that `bull` and `bear` read. Default 3. */
  count?: number;
  /** The zone is the candle's body instead of its whole range. Default false. */
  body?: boolean;
  /** A wick beyond the far edge breaks a block (default false: a close). */
  wickBreak?: boolean;
}

export interface OrderBlock {
  side: 'bull' | 'bear';
  top: number;
  bottom: number;
  /** The candle the block is made of: its row and time. */
  index: number;
  time: Time;
  /** The row whose close broke structure; the block exists from there on. */
  confirmed: number;
  state: 'fresh' | 'tested' | 'broken';
  /** The row that broke the block, or null while it stands. */
  end: number | null;
}

export interface OrderBlocksResult {
  bull: IndicatorPoint[];
  bear: IndicatorPoint[];
  blocks: OrderBlock[];
}

const ATR_BARS = 14;

export function orderBlocks(rows: readonly IndicatorRow[], options: OrderBlocksOptions = {}): OrderBlocksResult {
  const n = rows.length;
  const swing = period(options.swing, 5, 500);
  const count = period(options.count, 3, 500);
  const strength = Math.max(0, finiteOr(options.strength, 1));
  const open = rawCol(rows, r => r.open as number), high = rawCol(rows, r => r.high as number);
  const low = rawCol(rows, r => r.low as number), close = rawCol(rows, r => r.close as number);
  const pivots = scanPivots(high, low, swing, swing);
  const bull = nanArray(n), bear = nanArray(n);
  const blocks: OrderBlock[] = [];
  const standing: Record<OrderBlock['side'], OrderBlock[]> = { bull: [], bear: [] };
  // The latest swing not yet broken, as a row (-1 for none).
  let swingHigh = -1, swingLow = -1;
  let atr = NaN, seen = 0, prevClose = NaN;

  const good = (i: number): boolean => Number.isFinite(open[i]) && Number.isFinite(high[i]) && Number.isFinite(low[i]) && Number.isFinite(close[i]);

  /** The block behind an upward (`up`) or downward break at row `at`, whose swing is on row `from`. */
  function find(up: boolean, from: number, at: number): void {
    let far = -1;
    for (let i = from + 1; i <= at; i++) if (good(i) && (far < 0 || (up ? low[i] <= low[far] : high[i] >= high[far]))) far = i;
    if (far < 0) return;
    let origin = far;
    for (let i = far; i > from; i--) if (good(i) && (up ? close[i] < open[i] : close[i] > open[i])) { origin = i; break; }
    let top = options.body ? Math.max(open[origin], close[origin]) : high[origin];
    let bottom = options.body ? Math.min(open[origin], close[origin]) : low[origin];
    if (!options.body) { if (up) bottom = Math.min(bottom, low[far]); else top = Math.max(top, high[far]); }
    // The break must have left the zone, and gone far enough.
    if (up ? close[at] <= top : close[at] >= bottom) return;
    if (!(top > bottom) || Math.abs(close[at] - (up ? bottom : top)) < strength * atr) return;
    const side = up ? 'bull' : 'bear';
    if (standing[side].some(b => b.index === origin)) return;
    const block: OrderBlock = { side, top, bottom, index: origin, time: rows[origin].time, confirmed: at, state: 'fresh', end: null };
    blocks.push(block);
    standing[side].push(block);
  }

  for (let i = 0; i < n; i++) {
    // A swing is known only when the bars after it have printed.
    const known = i - swing;
    if (known >= 0) {
      if (Number.isFinite(pivots.high[known])) swingHigh = known;
      if (Number.isFinite(pivots.low[known])) swingLow = known;
    }
    if (!good(i)) continue;
    const range = Number.isFinite(prevClose) ? Math.max(high[i], prevClose) - Math.min(low[i], prevClose) : high[i] - low[i];
    seen++;
    atr = seen === 1 ? range : atr + (range - atr) / Math.min(seen, ATR_BARS);
    prevClose = close[i];

    for (const side of ['bull', 'bear'] as const) {
      const up = side === 'bull';
      standing[side] = standing[side].filter(b => {
        const beyond = up ? (options.wickBreak ? low[i] : close[i]) < b.bottom : (options.wickBreak ? high[i] : close[i]) > b.top;
        if (beyond) { b.state = 'broken'; b.end = i; return false; }
        if (up ? low[i] <= b.top : high[i] >= b.bottom) b.state = 'tested';
        return true;
      });
    }
    if (swingHigh >= 0 && close[i] > high[swingHigh]) { find(true, swingHigh, i); swingHigh = -1; }
    if (swingLow >= 0 && close[i] < low[swingLow]) { find(false, swingLow, i); swingLow = -1; }

    for (const b of standing.bull.slice(-count)) if (!(bull[i] >= b.top)) bull[i] = b.top;
    for (const b of standing.bear.slice(-count)) if (!(bear[i] <= b.bottom)) bear[i] = b.bottom;
  }
  return { bull: points(rows, bull, null), bear: points(rows, bear, null), blocks };
}

/** The blocks worth drawing: the newest `count` still standing a side and, with `broken`, the newest `count` broken ones. */
export function visibleOrderBlocks(blocks: readonly OrderBlock[], count = 3, broken = false): OrderBlock[] {
  const kept = new Set<OrderBlock>();
  for (const side of ['bull', 'bear'] as const) {
    const mine = blocks.filter(b => b.side === side);
    for (const b of mine.filter(x => x.end === null).slice(-count)) kept.add(b);
    if (broken) for (const b of mine.filter(x => x.end !== null).slice(-count)) kept.add(b);
  }
  return blocks.filter(b => kept.has(b));
}
