// Catalog entries: levels and swing tools drawn on the price pane (previous-period levels, swings).
import { define, bool, flt, int, select, line, dots, zone, ZONES } from './catalog-kit';
import type { IndicatorSpec } from './catalog-kit';
import { pivotPoints, PIVOT_KINDS } from './pivot-points';
import { cpr } from './cpr';
import { previousHighLow } from './previous-high-low';
import { weeksHighLow } from './weeks-high-low';
import { openingRange } from './opening-range';
import { pivotHighLow } from './pivot-high-low';
import { zigzag } from './zigzag';
import { orderBlocks, visibleOrderBlocks } from './order-blocks';

const PERIODS = ['auto', 'day', 'week', 'month', 'year'];
const levelInputs = () => [select('period', 'Previous period', 'auto', PERIODS), select('zone', 'Day in zone', 'UTC', ZONES)];

export const OTHER: IndicatorSpec[] = [
  define({
    id: 'pivot-points', name: 'Pivot Points', shortName: 'Pivots', category: 'other', overlay: true,
    inputs: [select('kind', 'Kind', 'classic', PIVOT_KINDS), ...levelInputs()],
    outputs: [
      line('pp', 'Pivot'), line('r1', 'R1', 'down'), line('r2', 'R2', 'down'), line('r3', 'R3', 'down'), line('r4', 'R4', 'down'),
      line('s1', 'S1', 'up'), line('s2', 'S2', 'up'), line('s3', 'S3', 'up'), line('s4', 'S4', 'up'),
    ],
    run: (rows, v) => pivotPoints(rows, { kind: v.kind, period: v.period, zone: v.zone }),
  }),
  define({
    id: 'cpr', name: 'Central Pivot Range', shortName: 'CPR', category: 'other', overlay: true,
    inputs: levelInputs(), outputs: [line('top', 'Top', 'up'), line('pivot', 'Pivot'), line('bottom', 'Bottom', 'down')],
    run: (rows, v) => cpr(rows, { period: v.period, zone: v.zone }),
  }),
  define({
    id: 'previous-high-low', name: 'Previous Period High / Low', shortName: 'Prev HL', category: 'other', overlay: true,
    inputs: levelInputs(), outputs: [line('high', 'High', 'up'), line('low', 'Low', 'down'), line('close', 'Close', 'muted')],
    run: (rows, v) => previousHighLow(rows, { period: v.period, zone: v.zone }),
  }),
  define({
    id: 'weeks-high-low', name: '52-Week High / Low', shortName: '52W', category: 'other', overlay: true,
    inputs: [int('weeks', 'Weeks', 52, 1, 260)], outputs: [line('high', 'High', 'up'), line('low', 'Low', 'down')],
    run: (rows, v) => weeksHighLow(rows, { weeks: v.weeks }),
  }),
  define({
    id: 'opening-range', name: 'Opening Range', shortName: 'ORB', category: 'other', overlay: true,
    inputs: [int('minutes', 'Range (minutes)', 15, 1, 375), int('open', 'Session open (minutes after midnight)', 555, 0, 1439), select('zone', 'Exchange zone', 'Asia/Kolkata', ZONES)],
    outputs: [line('high', 'Range high', 'up'), line('low', 'Range low', 'down')],
    run: (rows, v) => openingRange(rows, { minutes: v.minutes, open: v.open, zone: v.zone }),
  }),
  define({
    id: 'pivot-high-low', name: 'Swing Highs and Lows', shortName: 'Swings', category: 'other', overlay: true,
    inputs: [int('left', 'Bars left', 10, 0, 200), int('right', 'Bars right', 10, 0, 200)],
    outputs: [dots('high', 'Swing high', 'down'), dots('low', 'Swing low', 'up')],
    run: (rows, v) => pivotHighLow(rows, { left: v.left, right: v.right }),
  }),
  define({
    id: 'zigzag', name: 'ZigZag', shortName: 'ZigZag', category: 'other', overlay: true,
    inputs: [flt('deviation', 'Minimum move %', 5, 0.1, 50, 0.1), int('legs', 'Bars each side', 10, 1, 500)], outputs: [line('value', 'ZigZag')],
    run: (rows, v) => ({ value: zigzag(rows, { deviation: v.deviation, legs: v.legs }) }),
  }),
  define({
    id: 'order-blocks', name: 'Order Blocks', shortName: 'OB', category: 'other', overlay: true,
    inputs: [
      int('swing', 'Swing length', 5, 1, 50), flt('strength', 'Minimum move (ATR)', 1, 0, 10, 0.25), int('count', 'Blocks a side', 3, 1, 20),
      bool('body', 'Zone from the candle body', false), bool('wickBreak', 'A wick breaks a block', false), bool('broken', 'Show broken blocks', false),
    ],
    outputs: [zone('bull', 'Bullish block', 'up'), zone('bear', 'Bearish block', 'down')],
    run: (rows, v) => orderBlocks(rows, v),
    boxes: (rows, v) => visibleOrderBlocks(orderBlocks(rows, v).blocks, v.count, v.broken).map(b => ({
      output: b.side, from: b.index, to: b.end, top: b.top, bottom: b.bottom, faded: b.state === 'broken',
      text: `${b.side === 'bull' ? 'Bull' : 'Bear'} OB${b.state === 'fresh' ? '' : ` · ${b.state}`}`,
    })),
  }),
];
