import { describe, expect, it } from 'vitest';
import { getIndicator, legendLabel } from '../indicators/catalog';
import { orderBlocks, visibleOrderBlocks } from '../indicators/order-blocks';
import type { IndicatorRow } from '../indicators/shared';

type Ohlc = [number, number, number, number];
const rowsOf = (list: Ohlc[]): IndicatorRow[] => list.map(([open, high, low, close], i) => ({ time: 1_700_000_000 + i * 60, open, high, low, close, volume: 100 }));

/** A swing high at row 2, a dip whose last falling candle is row 5, and a close above the swing at row 7. */
const RISE: Ohlc[] = [
  [100, 101, 99, 100.5], [100.5, 102, 100, 101.5], [101.5, 104, 101, 103], [103, 103.2, 101, 101.5], [101.5, 101.8, 100, 100.4],
  [100.4, 100.6, 99, 99.4], [99.4, 102, 99.2, 101.8], [101.8, 105, 101.5, 104.8],
];
const mirror = (list: Ohlc[]): Ohlc[] => list.map(([o, h, l, c]) => [200 - o, 200 - l, 200 - h, 200 - c]);
const opts = { swing: 2, strength: 1 };

function walk(n: number, seed = 11): IndicatorRow[] {
  let s = seed;
  const rand = (): number => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out: Ohlc[] = [];
  let close = 100;
  for (let i = 0; i < n; i++) {
    const open = close;
    close = open * (1 + (rand() - 0.5) * 0.02);
    out.push([open, Math.max(open, close) * (1 + rand() * 0.005), Math.min(open, close) * (1 - rand() * 0.005), close]);
  }
  return rowsOf(out);
}

describe('order blocks', () => {
  it('finds the last falling candle before a close above the swing high', () => {
    const { blocks, bull } = orderBlocks(rowsOf(RISE), opts);
    expect(blocks).toEqual([{ side: 'bull', top: 100.6, bottom: 99, index: 5, time: 1_700_000_300, confirmed: 7, state: 'fresh', end: null }]);
    expect(bull.map(p => p.value)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined, 100.6]);
  });

  it('mirrors for a bearish block', () => {
    const [b] = orderBlocks(rowsOf(mirror(RISE)), opts).blocks;
    expect(b).toMatchObject({ side: 'bear', index: 5, confirmed: 7, state: 'fresh' });
    expect(b.bottom).toBeCloseTo(99.4);
    expect(b.top).toBeCloseTo(101);
  });

  it('a wick above the swing is not a break, and a weak move is left out', () => {
    const wick = RISE.slice(0, 7).concat([[101.8, 105, 101.5, 103.9]]);
    expect(orderBlocks(rowsOf(wick), opts).blocks).toEqual([]);
    expect(orderBlocks(rowsOf(RISE), { ...opts, strength: 10 }).blocks).toEqual([]);
  });

  it('is tested when price returns and broken by a close (or, asked for, a wick) beyond it', () => {
    const back: Ohlc = [104.8, 105, 100.2, 101], pierce: Ohlc = [101, 101.5, 98.5, 99.5], through: Ohlc = [99.5, 100, 98, 98.4];
    expect(orderBlocks(rowsOf([...RISE, back]), opts).blocks[0].state).toBe('tested');
    expect(orderBlocks(rowsOf([...RISE, back, pierce]), opts).blocks[0].state).toBe('tested');
    expect(orderBlocks(rowsOf([...RISE, back, pierce]), { ...opts, wickBreak: true }).blocks[0]).toMatchObject({ state: 'broken', end: 9 });
    const gone = orderBlocks(rowsOf([...RISE, back, pierce, through]), opts);
    expect(gone.blocks[0]).toMatchObject({ state: 'broken', end: 10 });
    expect(gone.bull[10].value).toBeUndefined();
    expect(visibleOrderBlocks(gone.blocks, 3).filter(b => b.side === 'bull')).toEqual([]);
    expect(visibleOrderBlocks(gone.blocks, 3, true).filter(b => b.side === 'bull')).toHaveLength(1);
  });

  it('takes the body when asked', () => {
    expect(orderBlocks(rowsOf(RISE), { ...opts, body: true }).blocks[0]).toMatchObject({ top: 100.4, bottom: 99.4 });
  });

  it('never repaints: what stood at a bar is the same whatever came later', () => {
    const rows = walk(400);
    const whole = orderBlocks(rows, { swing: 3 });
    expect(whole.blocks.length).toBeGreaterThan(10);
    expect(new Set(whole.blocks.map(b => b.side)).size).toBe(2);
    for (let n = 1; n <= rows.length; n += 13) {
      const part = orderBlocks(rows.slice(0, n), { swing: 3 });
      expect(part.bull).toEqual(whole.bull.slice(0, n));
      expect(part.bear).toEqual(whole.bear.slice(0, n));
      const place = (b: { side: string; index: number; confirmed: number; top: number; bottom: number }): unknown[] => [b.side, b.index, b.confirmed, b.top, b.bottom];
      expect(part.blocks.map(place)).toEqual(whole.blocks.filter(b => b.confirmed < n).map(place));
    }
  });

  it('survives bad bars', () => {
    const rows = walk(120);
    rows[40] = { time: rows[40].time };
    rows[70] = { ...rows[70], high: NaN };
    const out = orderBlocks(rows, { swing: 3 });
    expect(out.bull).toHaveLength(120);
    expect(out.blocks.every(b => b.top > b.bottom && Number.isFinite(b.top + b.bottom))).toBe(true);
  });

  it('is in the catalogue, with boxes that match', () => {
    const spec = getIndicator('order-blocks')!;
    expect(legendLabel(spec)).toBe('OB 5 1 3');
    const rows = rowsOf(RISE);
    expect(spec.compute(rows, opts).bull).toEqual(orderBlocks(rows, opts).bull);
    expect(spec.zones!(rows, opts)).toEqual([{ output: 'bull', from: 5, to: null, top: 100.6, bottom: 99, faded: false, text: 'Bull OB' }]);
    expect(spec.zones!(null as never)).toEqual([]);
  });
});
