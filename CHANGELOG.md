# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Added

- Order blocks (`orderBlocks`, and `order-blocks` in the catalogue): the last opposite candle before a close beyond a
  swing high or low, with a minimum move in average true ranges. Blocks are fresh, tested or broken and never repaint.
- Zones: a `'zone'` indicator output drawn by the widget as shaded boxes, and `createZones(series, zones)` in the extras.
- Widget: `mainSeries()` for markers and price lines of your own, and `setData(rows, { keepView: true })`. Undoing an
  interval change with a feed loads that interval's bars again (the key changed back, the bars did not).

- The terminal build loads the extras on first use: the bell, the axis "+", a saved workspace with alerts for the symbol
  shown, a tooltip mode, the watermark, session breaks or Replay fetch `chartist-lite-extras.iife.min.js` from the
  terminal file's own folder, once for every widget on the page (`data-extras="url"` or `"off"` on the script tag,
  `data-extras-integrity`, `ChartistLiteTerminal.setAssetBase(url)`, or `load.extras` per widget; the tag's `nonce` is
  copied). A failure shows a quiet tip and the next use retries. The terminal file grows by under 1 KB gzip (the loader).
- Price alerts: chips never overlap. Close ones are stacked edge to edge with a thin leader to their line; more than five
  together become one "N alerts" chip that opens a list (price, state, remove) on hover, focus or tap, keyboard
  reachable, 44 px targets on touch. A dragged alert stays on its line, on top. `layoutAlertChips` (pure) and the
  handle's `placements()` are exported. Axis tags: one per group.

- Widget: price alerts are saved with the workspace (`save()`, `load(json)`, `persist`), per symbol for every interval,
  in an optional `alerts: { version: 1, bySymbol }` field (older saves load unchanged). A triggered alert is saved and
  restored as triggered, with its direction, price and bar time, and never fires again; alerts watch only while the
  page is open (no firing from history on load). Switching symbol shows that symbol's alerts and keeps the others. New
  API: `alerts()`, `addAlert(price)`, `removeAlert(id)`, `clearAlerts()`, an `'alert'` event; `'change'` fires for
  alert changes and undo / redo covers adding and removing them. Alerts fire on the true last price on Renko and the
  other brick types and survive chart type switches. Limits 100 per symbol, 1000 in all; bad saved alerts are left
  out. The extras load at start only for saved alerts of the current symbol; if they fail, a tip, and the alerts stay
  saved.
- Extras, price alerts: a triggered alert keeps `direction`, `value` and `time` (also in `exportJSON`); options
  `watch: false` with `lastPrice` (the host feeds prices with `check` and calls the new `rebase()`), `maxAlerts`.

- Brick time axis (ordinal mode) for Renko, line break, Kagi, point and figure and range bars. A series whose
  definition carries `ordinal` (set by `applyChartType` for these types, or `ordinalSeries(def)` from the transforms
  entry) puts the chart's time axis in ordinal mode: one slot per row, every brick on the TRUE date of the bar that made
  it (times may repeat), labels only on bricks with the host's rule (a year label names the month unless its brick is
  in January, `Aug 2020`; a month label names the day past the month's first 7 days, `17 Mar`; `brickTickText`), the
  crosshair tag, legend, inspect mode and tooltips on the brick's true date. Other series share the brick rows (row i
  on brick i; a mismatching row throws). New API: `series.update(row, { append: true })`, `series.pop(count)`,
  `timeScale().isOrdinal()`, `SeriesDefinition.ordinal` / `OrdinalAxis` (core); `ordinalSeries`, `brickTickText`,
  `applyDelta`, `BRICK_AXIS`, `BRICK_MONTH_OPEN_DAYS`, `TransformDelta.removed`, `ChartTypeOptions.calendarTime`
  (transforms). Example `examples/renko-live.html` (ticks through `createRenko` + `applyDelta`) and
  `examples/renko-axis.html`; bench scenario `renko` (10k bricks).

- Drawing tools: 38 more tools (53 in all), each one declarative `ToolDefinition` (`src/drawings/contract.ts`): info
  line, trend angle, horizontal segment, cross line; regression trend, flat top or bottom channel, disjoint channel,
  Andrews, Schiff, modified Schiff and inside pitchforks; Fibonacci extension, channel, fan, speed resistance fan, arcs,
  time zones, Gann fan and box (editable `levels` on the Fibonacci tools); rotated rectangle, ellipse, triangle, path,
  arc, curve; price range, date range, date and price range, anchored VWAP (optional bands), fixed range volume profile;
  pinned text, callout, price label, price note, arrow marks up and down, flag, highlighter. `createDrawingTools(chart,
  series, { tools })` takes `BASIC_TOOLS` (default, the first fifteen) or `ALL_TOOLS` or any subset, so a bundle carries
  only what it uses (gzip about 20 KB with the basic set, 31 KB with all). JSON format version 2 (version 1 loads;
  `migrate`). `toolbar: { container, variant, styleContainer }` mounts the rail and the style bar in a host's own chrome.
  `volumeSeries` option for the VWAP and the profile.
- Live: `info()` (provider, pair and quote really in use), `retry()`, `LIVE_LIMITS`, a `guard` option for the bad-print
  guard, `alive()` on provider stream handlers, `LiveError` with `status` and `permanent`.

- Widget entry (`lite-charts/widget`, `chartist-lite-widget.iife.min.js`): `createWidget(el, options)`, a complete
  chart workspace in one call: symbol search, interval keys and menu, chart-type menu, a searchable indicators dialog
  grouped by category (settings per indicator: inputs, colour, width, visibility, own pane or on price), compare, price
  alert, drawing tools on demand, undo / redo, screenshot with the legend painted in, full screen, appearance,
  settings; range keys 1D to All, go to date, a clock with a zone picker, % / Log / Auto, a "latest" key when scrolled
  back; legend rows with hide / settings / remove and pane move / maximise / close; loading, empty and error states;
  live status. Data from rows, a feed of your own (`getBars`, `subscribeBars`, `searchSymbols`) or live crypto
  (`live: true`, BTC-USD and seven more pairs, demo data if no exchange answers). Opt-in, versioned `persist`;
  `save()` / `load()`; events; `destroy()` leaves no node or listener. Every word through `strings`. Responsive to
  320 px (priority collapse into More, bottom sheets on phones), light and dark, full keyboard access.
- Widget drawing bar: the drawing rail now lives in the widget's own chrome, a flat left bar in the tone of the top and
  bottom bars with the plot card inset beside it (`toolbar.container`, variant 'rail'); on phone widths (the sheet
  breakpoint) a horizontally scrolling row above the bottom bar (variant 'bar'), the plot shortened to make room. The
  pencil opens and closes it with a short fade (no width animation); the open state is saved with the workspace
  (`drawingsOpen`, optional; older saves open it when they hold drawings). Flyouts open over the chart beside the bar
  (upwards from the phone row); the selected drawing's style bar sits in the top bar's free area (`styleContainer`).
  The widget offers all 53 tools by default; `drawings: { tools: 'basic' | 'all' | ToolDefinition[], open, saved }`
  chooses (`<chartist-terminal drawings="basic">`). Drawing code still loads only when drawing is first turned on.
  The indicator legend rows no longer make room for a floating rail. Crossing the breakpoint remakes the rail for the
  other place (drawings kept, selection cleared).
- Widget: closing the drawing rail keeps the drawings. They stay painted and can be selected, moved, restyled from
  the top bar and deleted; no tool can be armed and the letter keys go back to the widget (symbol search) until the
  rail opens again. A workspace with drawings (`persist`, `load(json)`, `drawings` JSON) shows them at start with the
  rail closed, loading the drawing module for them only; a failed load shows a short tip. The eye (hide all drawings)
  is saved in the workspace (`drawingsHidden`). Undo and redo of drawing actions work with the rail closed, in order
  with widget changes (one history entry per drawing action, also for delete all).
- Drawings: `shortcuts` option and `setShortcuts(on)` / `shortcuts()` (the single-letter tool keys and Shift + H);
  `setToolbarVisible(on)` / `toolbarVisible()` (hide the rail without destroying the tools); a `'hidden'` event when
  hide all changes; `setHidden(true)` now emits `'selected'` (null) when it clears a selection. Defaults unchanged.
- `<chartist-terminal>` and `<chartist-chart widget>`: the whole widget with no JavaScript, from the one-tag terminal
  build (`chartist-lite.terminal.iife.min.js`, live data and drawings bundled).
- Core (additive): `timeScale().setVisibleSpan(span)`, `isAtRealTime()`, `subscribeRealTimeChange()`;
  `chart.onRemove(fn)`; `ChartPointerHandler.longPress`; `series.subscribeDataChanged()`; `lastValueColor` gets the
  previous row. The extras' range switcher, go-to-realtime button, tooltip and price alerts use them.
- Build: entries `./widget`, `./transforms`, `./extras` (exports, IIFE globals `ChartistLiteWidget`,
  `ChartistLiteTransforms`, `ChartistLiteExtras`); a licence banner on every built file; declarations that resolve
  under `moduleResolution: nodenext`; `npm run pack:check`; `scripts/rename-package.mjs`.
- Bench scenario `widget` (10k bars, three indicators): crosshair, pan, zoom, tick (script cost only, rasterisation not
  included).

- The CI browsers job runs a phone-layout smoke (`scripts/smoke-phone.cjs`, `npm run smoke:phone`) in Chromium, Firefox
  and WebKit on the iPhone SE and iPhone 14 profiles with touch taps only.

### Changed

- Widget legend: with a crosshair held (a touch leaves it where the finger lifted), adding, removing or moving an
  indicator, or a chart type change, blanked every legend value until the next crosshair move (the held crosshair kept
  the replaced series). Values are now read by the bar's time from the computed rows.
- `<chartist-terminal>` element source comment said the one-tag build bundles the extras; it does not (they load on
  first use).

- `applyChartType` no longer nudges repeated brick times forward (`spreadTimes`) unless `calendarTime: true`;
  `info.shifted` is 0 on the default brick axis. `timeToLogical` / `logicalToTime` on a brick axis give each brick a
  one-to-one time (T + span * j / (j + 1)); drawings are anchored by it and survive candles <-> Renko switches (mapped
  by source time). `setVisibleRange` now covers every slot dated `to` (the last brick of a repeated time).
  `inferTimeKind` ignores zero gaps. The time-axis planner gives a lone boundary in view its label (a single bar or
  brick). Widget: indicators are computed on the bricks for the brick types, compare lines are kept but not drawn
  there. Extras: the tooltip resolves the hovered brick (not the first of its time); session breaks are off on a brick
  axis. Drawings: magnet and bar-reading tools address bricks by slot. Core entry budget 34 KB -> 34.6 KB gzip.

- The package is named `lite-charts` (still private, not published). ESM only: no CommonJS build.
- Core size budget lowered to 34 KB gzip.
- Drawing toolbar: a flyout of a rail mounted in a host's left bar opens at the chart's left edge (it opened at the
  far right); separators of a mounted rail are 16 px, the length of chrome separators.
- Widget: the top bar's collapse counts the separators' margins (at 1024 px the bar overflowed by about 25 px).

## 0.1.0 - 2026-11-21

First version (not yet published).

### Added

- Core chart: `createChart`, canvas rendering on whole device pixels at any device pixel ratio, an overlay canvas so a
  pointer move never redraws the series, light / dark / auto themes, system fonts, text never below 12 px, true minus
  sign and no grouping separators.
- Series: candlestick, line, area, OHLC bar, histogram, baseline; `setData`, `update` (replace or append), whitespace rows.
- Time: UNIX seconds or business days, an exchange-aware time axis in any IANA time zone (daylight saving and half-hour
  changes included), labels on real calendar boundaries, no gaps for non-trading time.
- Price scales: linear, log and percent; overlay scales; a left scale; autoscale with margins.
- Panes: stacked panes with a shared time axis and crosshair, a draggable, keyboard-reachable divider, `chart.panes()`.
- Full zoom-out: `fitContent` always shows the whole series, drawn with min/max decimation when bars are denser than pixels.
- Interaction: wheel, trackpad and pinch zoom, drag pan with kinetic glide, price axis stretch, double-click reset,
  keyboard pan and zoom, a keyboard inspect mode read aloud through a live region.
- Plugins: price lines, series markers, and a primitive contract for custom drawing.
- Indicators entry (`./indicators`), custom element entry (`./element`), React entry (`./react`), and script-tag files
  for the core, the indicators and the element.

- A calm default look: tuned up/down colours with text-safe variants, quiet volume, horizontal grid only, muted axis
  figures with stronger year and month labels, a built-in legend per pane (`legend: false` hides it), a "No data" text
  for empty charts, and a short crosshair fade-in (none under reduced motion).

- Drawing tools entry (`./drawings`, script-tag file `chartist-lite-drawings.iife.min.js`): trend line, ray, extended
  line, horizontal line and ray, vertical line, rectangle, parallel channel, Fibonacci retracement, measure, long and
  short position, arrow, text note, brush; magnet, keep drawing, undo / redo, versioned JSON, optional toolbar (one
  grouped rail with flyouts, single-key shortcuts T, H, V, R, F, M, L, S, A, N, B).
- Plugin input hooks: `chart.addPointerHandler`, `chart.setCursor`, `timeScale().timeToLogical` / `logicalToTime`.
- Frame-cost bench (`npm run bench`, `docs/PERFORMANCE.md`): every measured gesture within a 120 Hz and a 144 Hz frame
  (script cost only, rasterisation not included; headless Chromium, no GPU).

- Live entry (`./live`, `chartist-lite-live.iife.min.js`) and the element-live build
  (`chartist-lite.element-live.iife.min.js`): `connectLive(series, { symbol, interval, provider })` with Coinbase,
  Binance (data-api.binance.vision) and Kraken, fallback, reconnect with backfill, pause when hidden, older history at the
  left edge; `<chartist-chart live symbol="BTC-USD">`.

### Fixed (pre-release review, 2026-11-22)

- Live: no reconnect storm (the backoff resets only after a tick or 30 s open; history is not reloaded within 10 s;
  three rounds of permanent failures stop with 'error' until `retry()`; at most 30 starts an hour); every request
  times out after 10 s and the next provider is tried; a socket must open within 10 s; a quiet stream (max(60 s, 3
  intervals capped at 5 min)) reconnects; a generous bad-print guard (far-future times, non-positive prices, jumps over
  20 times the recent range) so one bad timestamp no longer freezes the chart; local bars newer than reloaded history
  are discarded; symbols are checked against a strict pattern after mapping and URL-encoded; Coinbase's `last_match`
  replay no longer counts its volume twice; `loadOlder` is aborted by `disconnect()` and cannot stay stuck; a symbol or
  interval change clears the old bars; `<chartist-chart live>` titles the series with the pair really streamed and the
  status reads "Live · Binance · USDT".
- Drawings: a selected drawing can be dragged vertically on touch; the style bar (compact under a width threshold),
  flyouts (flipped, scrolled) and the text editor stay inside small and phone-sized charts; imports and saved data are
  bounded (2000 drawings, 2000 points per freehand stroke, 4 million characters of JSON) with an `error` event; brush hit
  tests walk only the part of the stroke near the pointer; duplicate ids are reassigned; `importJSON(..., 'append')`
  counts and announces only what it added; drawings stay selectable when a pane above them is removed; saved data that
  cannot be read is never overwritten and a full storage is reported; a note is one undo step and a cancelled note
  leaves nothing; the chart's removal (`chart.onRemove`) tears everything down.

### Behaviour worth knowing

- The wheel does not trap page scrolling by default (`interaction.wheelZoom: 'auto'`).
- Works under a strict Content-Security-Policy (`style-src 'self'`), on right-to-left pages and under hostile page CSS.
- A small attribution link sits in the corner under the price axis; `attribution: false` hides it.
- Public names follow TradingView Lightweight Charts on purpose; no code or text was copied, and differences are listed
  in `docs/guide/coming-from-lightweight-charts.md`.
