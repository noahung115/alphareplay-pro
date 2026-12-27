import { useEffect, useRef, useState } from 'react';
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  ColorType,
  LineStyle,
  createSeriesMarkers,
} from 'lightweight-charts';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  MousePointer2,
  Minus,
  TrendingUp,
  Percent,
  Ruler,
  Trash2,
  Crosshair,
} from 'lucide-react';

/**
 * Custom lightweight-charts v5 Series Primitive rendering:
 * 1) Shaded Multi-FVG rectangles from origin candle to right edge + dashed 50% CE midpoint
 * 2) User interactive drawings (Horizontal Line, Trendline, ICT Fib OTE 0.62–0.79 zone, Long/Short R:R Box)
 * 3) Live preview ghost line while placing second anchor point
 */
class InstitutionalZonesPrimitive {
  constructor() {
    this._chart = null;
    this._series = null;
    this._requestUpdate = null;
    this._data = {
      fvgs: [],
      showFvg: true,
      swings: [],
      showLiquidity: true,
      position: null,
      entryTime: null,
      pointValue: 5,
      drawings: [],
      draft: null,
      decimals: 2,
      upColor: '#10B981',
      downColor: '#F43F5E',
    };
  }

  attached({ chart, series, requestUpdate }) {
    this._chart = chart;
    this._series = series;
    this._requestUpdate = requestUpdate;
  }

  detached() {
    this._chart = null;
    this._series = null;
    this._requestUpdate = null;
  }

  setData(next) {
    this._data = { ...this._data, ...next };
    this._requestUpdate?.();
  }

  paneViews() {
    return [
      {
        zOrder: () => 'normal',
        renderer: () => ({
          draw: (target) => {
            if (!this._chart || !this._series) return;
            target.useMediaCoordinateSpace((scope) => {
              const ctx = scope.context;
              const width = scope.mediaSize.width;
              const ts = this._chart.timeScale();
              const s = this._series;
              const {
                fvgs,
                showFvg,
                swings,
                showLiquidity,
                paStructure,
                showPaStructure,
                position,
                entryTime,
                pointValue,
                drawings,
                draft,
                decimals,
              } = this._data;

              ctx.save();

              // 0. Price Action Auto Swing Trendlines + HH / LH / HL / LL Structure Labels
              if (showPaStructure && paStructure) {
                const drawTrendRay = (pair, strokeStyle) => {
                  if (!pair || pair.length < 2) return;
                  const [a, b] = pair;
                  const x1 = ts.timeToCoordinate(a.time);
                  const y1 = s.priceToCoordinate(a.price);
                  const x2 = ts.timeToCoordinate(b.time);
                  const y2 = s.priceToCoordinate(b.price);
                  if (x1 == null || y1 == null || x2 == null || y2 == null || Math.abs(x2 - x1) < 6) return;
                  const slope = (y2 - y1) / (x2 - x1);
                  const xEnd = Math.min(width - 4, x2 + 120);
                  const yEnd = y2 + slope * (xEnd - x2);
                  ctx.strokeStyle = strokeStyle;
                  ctx.lineWidth = 1.4;
                  ctx.setLineDash([5, 4]);
                  ctx.beginPath();
                  ctx.moveTo(x1, y1);
                  ctx.lineTo(xEnd, yEnd);
                  ctx.stroke();
                  ctx.setLineDash([]);
                };
                drawTrendRay(paStructure.highLine, 'rgba(251, 146, 60, 0.72)');
                drawTrendRay(paStructure.lowLine, 'rgba(52, 211, 153, 0.72)');

                if (paStructure.points?.length) {
                  ctx.font = '700 9.5px "JetBrains Mono", monospace';
                  for (const pt of paStructure.points) {
                    const x = ts.timeToCoordinate(pt.time);
                    const y = s.priceToCoordinate(pt.price);
                    if (x == null || y == null) continue;
                    const isBullTag = pt.label === 'HH' || pt.label === 'HL';
                    const boxW = 22;
                    const boxH = 14;
                    const bx = x - boxW / 2;
                    const by = pt.pos === 'high' ? y - 19 : y + 5;
                    ctx.fillStyle = isBullTag ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.22)';
                    ctx.fillRect(bx, by, boxW, boxH);
                    ctx.strokeStyle = isBullTag ? 'rgba(16, 185, 129, 0.65)' : 'rgba(244, 63, 94, 0.65)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(bx, by, boxW, boxH);
                    ctx.fillStyle = isBullTag ? '#6EE7B7' : '#FDA4AF';
                    ctx.fillText(pt.label, bx + 4, by + 10.5);
                  }
                }
              }

              // 1. Subtle short rays for closest active BSL & SSL (max 1 each, starting from swing bar)
              if (showLiquidity && swings?.length) {
                const latestBSL = [...swings].reverse().find((x) => x.type === 'BSL');
                const latestSSL = [...swings].reverse().find((x) => x.type === 'SSL');
                for (const sw of [latestBSL, latestSSL].filter(Boolean)) {
                  const y = s.priceToCoordinate(sw.price);
                  if (y == null) continue;
                  const xRaw = ts.timeToCoordinate(sw.time);
                  const x1 = xRaw != null ? Math.max(0, xRaw) : width * 0.45;
                  const isBSL = sw.type === 'BSL';
                  ctx.strokeStyle = isBSL ? 'rgba(245, 158, 11, 0.52)' : 'rgba(56, 189, 248, 0.52)';
                  ctx.lineWidth = 1;
                  ctx.setLineDash([4, 4]);
                  ctx.beginPath();
                  ctx.moveTo(x1, y);
                  ctx.lineTo(width, y);
                  ctx.stroke();

                  ctx.setLineDash([]);
                  ctx.font = '600 10px "JetBrains Mono", monospace';
                  ctx.fillStyle = isBSL ? '#FBBF24' : '#7DD3FC';
                  ctx.fillText(
                    `${sw.type} ${sw.price.toFixed(decimals)}`,
                    Math.min(x1 + 4, width - 92),
                    isBSL ? y - 4 : y + 11
                  );
                }
              }

              // 2. Shaded Multi-FVG translucent boxes + 50% CE dashed line
              if (showFvg && fvgs?.length) {
                for (const f of fvgs) {
                  const yTop = s.priceToCoordinate(f.top);
                  const yBot = s.priceToCoordinate(f.bottom);
                  const yCe = s.priceToCoordinate(f.ce);
                  if (yTop == null || yBot == null) continue;
                  const xRaw = ts.timeToCoordinate(f.startTime);
                  const x1 = xRaw != null ? Math.max(0, xRaw) : 0;
                  const boxH = Math.max(4, Math.abs(yBot - yTop));
                  const boxY = Math.min(yTop, yBot);
                  const isBull = f.type === 'bull';

                  ctx.fillStyle = isBull ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.22)';
                  ctx.fillRect(x1, boxY, Math.max(14, width - x1), boxH);

                  ctx.strokeStyle = isBull ? 'rgba(52, 211, 153, 0.68)' : 'rgba(251, 113, 133, 0.68)';
                  ctx.lineWidth = 1.2;
                  ctx.setLineDash([]);
                  ctx.strokeRect(x1, boxY, Math.max(14, width - x1), boxH);

                  if (yCe != null && boxH > 8) {
                    ctx.strokeStyle = isBull ? 'rgba(52, 211, 153, 0.65)' : 'rgba(251, 113, 133, 0.65)';
                    ctx.setLineDash([4, 4]);
                    ctx.beginPath();
                    ctx.moveTo(x1, yCe);
                    ctx.lineTo(width, yCe);
                    ctx.stroke();
                  }

                  ctx.setLineDash([]);
                  ctx.font = '700 10px "JetBrains Mono", monospace';
                  ctx.fillStyle = isBull ? '#6EE7B7' : '#FDA4AF';
                  const tagText = isBull ? 'FVG+ 看漲缺口 (CE 50%)' : 'FVG- 看空缺口 (CE 50%)';
                  ctx.fillText(tagText, x1 + 6, boxH >= 16 ? boxY + 12 : boxY - 3);
                }
              }

              // 3. TradingView-style Position Box (Green translucent TP box + Red translucent SL box!)
              if (position && position.entryPrice != null) {
                const yE = s.priceToCoordinate(position.entryPrice);
                const yTP = position.tp != null ? s.priceToCoordinate(position.tp) : null;
                const ySL = position.sl != null ? s.priceToCoordinate(position.sl) : null;

                if (yE != null) {
                  const xRaw = entryTime != null ? ts.timeToCoordinate(entryTime) : null;
                  const x1 = xRaw != null ? Math.max(10, Math.min(width - 150, xRaw)) : Math.max(10, width - 210);
                  const x2 = width - 4;
                  const boxW = Math.max(90, x2 - x1);
                  const qty = position.qty || 1;
                  const pv = pointValue || 5;
                  const slDist = position.sl != null ? Math.abs(position.entryPrice - position.sl) : 0;
                  const tpDist = position.tp != null ? Math.abs(position.tp - position.entryPrice) : 0;
                  const rr = slDist > 0 ? tpDist / slDist : 0;

                  // Green Translucent Take-Profit Zone
                  if (yTP != null) {
                    const topY = Math.min(yE, yTP);
                    const h = Math.max(2, Math.abs(yTP - yE));
                    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
                    ctx.fillRect(x1, topY, boxW, h);
                    ctx.strokeStyle = 'rgba(16, 185, 129, 0.78)';
                    ctx.lineWidth = 1.2;
                    ctx.setLineDash([]);
                    ctx.strokeRect(x1, topY, boxW, h);

                    const tpUsd = tpDist * pv * qty;
                    ctx.font = '700 10.5px "JetBrains Mono", monospace';
                    ctx.fillStyle = '#6EE7B7';
                    const lbl = `止盈 TP ${position.tp.toFixed(decimals)} (+$${tpUsd.toFixed(0)}${rr > 0 ? ` · ${rr.toFixed(1)}R` : ''})`;
                    ctx.fillText(lbl, x1 + 6, h >= 18 ? topY + 13 : topY - 4);
                  }

                  // Red Translucent Stop-Loss Zone
                  if (ySL != null) {
                    const topY = Math.min(yE, ySL);
                    const h = Math.max(2, Math.abs(ySL - yE));
                    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
                    ctx.fillRect(x1, topY, boxW, h);
                    ctx.strokeStyle = 'rgba(244, 63, 94, 0.78)';
                    ctx.lineWidth = 1.2;
                    ctx.setLineDash([]);
                    ctx.strokeRect(x1, topY, boxW, h);

                    const slUsd = slDist * pv * qty;
                    ctx.font = '700 10.5px "JetBrains Mono", monospace';
                    ctx.fillStyle = '#FDA4AF';
                    const lbl = `止損 SL ${position.sl.toFixed(decimals)} (-$${slUsd.toFixed(0)})`;
                    ctx.fillText(lbl, x1 + 6, h >= 18 ? topY + h - 5 : topY + h + 11);
                  }

                  // Clean Entry Divider Line (only spans the position box, NOT full chart width!)
                  ctx.strokeStyle = '#E2E8F0';
                  ctx.lineWidth = 1.5;
                  ctx.setLineDash([]);
                  ctx.beginPath();
                  ctx.moveTo(x1, yE);
                  ctx.lineTo(x2, yE);
                  ctx.stroke();

                  // Entry Price Pill
                  const entryTag = `${position.side === 'long' ? '買多' : '賣空'} ${qty} @ ${position.entryPrice.toFixed(decimals)}`;
                  ctx.font = '700 10px "JetBrains Mono", monospace';
                  const pillW = ctx.measureText(entryTag).width + 12;
                  ctx.fillStyle = position.side === 'long' ? '#059669' : '#E11D48';
                  ctx.fillRect(x2 - pillW - 4, yE - 9, pillW, 17);
                  ctx.fillStyle = '#FFFFFF';
                  ctx.fillText(entryTag, x2 - pillW + 2, yE + 3);
                }
              }

              // Helper to render one user drawing
              const drawShape = (d, isGhost = false) => {
                ctx.save();
                if (isGhost) ctx.globalAlpha = 0.72;

                if (d.type === 'hline') {
                  const y = s.priceToCoordinate(d.p1.price);
                  if (y != null) {
                    ctx.strokeStyle = '#F59E0B';
                    ctx.lineWidth = 1.5;
                    ctx.setLineDash([6, 4]);
                    ctx.beginPath();
                    ctx.moveTo(0, y);
                    ctx.lineTo(width, y);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
                    ctx.fillRect(8, y - 16, 86, 15);
                    ctx.fillStyle = '#FBBF24';
                    ctx.font = '600 10px "JetBrains Mono", monospace';
                    ctx.fillText(`SR ${d.p1.price.toFixed(decimals)}`, 12, y - 5);
                  }
                } else if (d.type === 'trendline' && d.p1 && d.p2) {
                  const x1 = ts.timeToCoordinate(d.p1.time);
                  const y1 = s.priceToCoordinate(d.p1.price);
                  const x2 = ts.timeToCoordinate(d.p2.time);
                  const y2 = s.priceToCoordinate(d.p2.price);
                  if (x1 != null && y1 != null && x2 != null && y2 != null) {
                    ctx.strokeStyle = '#38BDF8';
                    ctx.lineWidth = 1.75;
                    ctx.setLineDash(isGhost ? [4, 4] : []);
                    ctx.beginPath();
                    ctx.moveTo(x1, y1);
                    ctx.lineTo(x2, y2);
                    ctx.stroke();

                    ctx.fillStyle = '#38BDF8';
                    for (const [px, py] of [[x1, y1], [x2, y2]]) {
                      ctx.beginPath();
                      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
                      ctx.fill();
                    }
                  }
                } else if (d.type === 'fib' && d.p1 && d.p2) {
                  const x1 = ts.timeToCoordinate(d.p1.time);
                  const x2 = ts.timeToCoordinate(d.p2.time);
                  const y1 = s.priceToCoordinate(d.p1.price);
                  const y2 = s.priceToCoordinate(d.p2.price);
                  if (x1 != null && x2 != null && y1 != null && y2 != null) {
                    const left = Math.min(x1, x2);
                    const right = Math.max(x1, x2, left + 90);
                    const diff = d.p2.price - d.p1.price;

                    // Highlight Golden ICT OTE zone (0.62 - 0.79 retracement from p2 back toward p1)
                    const p62 = d.p2.price - diff * 0.62;
                    const p79 = d.p2.price - diff * 0.79;
                    const y62 = s.priceToCoordinate(p62);
                    const y79 = s.priceToCoordinate(p79);
                    if (y62 != null && y79 != null) {
                      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
                      ctx.fillRect(left, Math.min(y62, y79), right - left, Math.abs(y79 - y62));
                    }

                    const levels = [
                      { r: 0, label: '0.0', color: '#64748B' },
                      { r: 0.5, label: '0.50 EQ', color: '#38BDF8' },
                      { r: 0.62, label: '0.62 OTE', color: '#F59E0B' },
                      { r: 0.705, label: '0.705 黃金位', color: '#FBBF24' },
                      { r: 0.79, label: '0.79 OTE', color: '#F59E0B' },
                      { r: 1, label: '1.0', color: '#64748B' },
                    ];
                    ctx.font = '600 10px "JetBrains Mono", monospace';
                    for (const lv of levels) {
                      const p = d.p2.price - diff * lv.r;
                      const y = s.priceToCoordinate(p);
                      if (y == null) continue;
                      ctx.strokeStyle = lv.color;
                      ctx.lineWidth = lv.r === 0.705 ? 1.5 : 1;
                      ctx.setLineDash(lv.r === 0 || lv.r === 1 ? [] : [4, 3]);
                      ctx.beginPath();
                      ctx.moveTo(left, y);
                      ctx.lineTo(right, y);
                      ctx.stroke();
                      ctx.fillStyle = lv.color;
                      ctx.fillText(`${lv.label} (${p.toFixed(decimals)})`, left + 4, y - 3);
                    }
                  }
                } else if (d.type === 'rr' && d.p1 && d.p2) {
                  // p1 = Entry, p2 = Stop Loss -> auto project 2R Take Profit
                  const x1 = ts.timeToCoordinate(d.p1.time);
                  const x2 = ts.timeToCoordinate(d.p2.time);
                  const entry = d.p1.price;
                  const sl = d.p2.price;
                  const risk = entry - sl;
                  if (Math.abs(risk) > 0 && x1 != null && x2 != null) {
                    const tp = entry + risk * 2;
                    const yE = s.priceToCoordinate(entry);
                    const ySL = s.priceToCoordinate(sl);
                    const yTP = s.priceToCoordinate(tp);
                    if (yE != null && ySL != null && yTP != null) {
                      const left = Math.min(x1, x2);
                      const boxW = Math.max(95, Math.abs(x2 - x1));
                      // Risk zone (red)
                      ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
                      ctx.fillRect(left, Math.min(yE, ySL), boxW, Math.abs(ySL - yE));
                      ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
                      ctx.lineWidth = 1;
                      ctx.strokeRect(left, Math.min(yE, ySL), boxW, Math.abs(ySL - yE));

                      // Reward 2R zone (green)
                      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
                      ctx.fillRect(left, Math.min(yE, yTP), boxW, Math.abs(yTP - yE));
                      ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
                      ctx.strokeRect(left, Math.min(yE, yTP), boxW, Math.abs(yTP - yE));

                      ctx.font = '700 10px "JetBrains Mono", monospace';
                      ctx.fillStyle = '#34D399';
                      ctx.fillText(`2R TP ${tp.toFixed(decimals)} (+${Math.abs(risk * 2).toFixed(decimals)})`, left + 5, Math.min(yE, yTP) + 12);
                      ctx.fillStyle = '#FB7185';
                      ctx.fillText(`SL ${sl.toFixed(decimals)} (-${Math.abs(risk).toFixed(decimals)})`, left + 5, Math.max(yE, ySL) - 4);
                    }
                  }
                }
                ctx.restore();
              };

              for (const d of drawings || []) drawShape(d, false);
              if (draft) drawShape(draft, true);

              ctx.restore();
            });
          },
        }),
      },
    ];
  }
}

const TOOLS = [
  { id: 'pointer', label: '十字游標 / 點圖填限價單', icon: MousePointer2 },
  { id: 'hline', label: '水平支撐阻力線 (單擊畫線)', icon: Minus },
  { id: 'trendline', label: '趨勢線 (點兩點連線)', icon: TrendingUp },
  { id: 'fib', label: 'ICT Fibonacci OTE 尺 (0.62–0.79)', icon: Percent },
  { id: 'rr', label: '盈虧比測距尺 (點入場 → 點止損，自動畫 2R)', icon: Ruler },
];

export default function FutuChart({
  bars,
  analysis,
  instrument,
  overlays,
  keyLevels,
  position,
  pendingOrders,
  sessionTrades,
  colorMode = 'us',
  timeframeLabel = '1m',
  enableDrawing = true,
  resetSignal = 0,
  onPriceClick,
}) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef({});
  const markersApiRef = useRef(null);
  const primitiveRef = useRef(null);
  const priceLinesRef = useRef([]);

  const [hoverInfo, setHoverInfo] = useState(null);
  const [activeTool, setActiveTool] = useState('pointer');
  const [drawings, setDrawings] = useState([]);
  const [draft, setDraft] = useState(null);
  const [autoFollow, setAutoFollow] = useState(true);

  const toolRef = useRef(activeTool);
  const draftRef = useRef(draft);
  const onPriceClickRef = useRef(onPriceClick);
  const barsRef = useRef(bars);
  const autoFollowRef = useRef(autoFollow);
  toolRef.current = activeTool;
  draftRef.current = draft;
  onPriceClickRef.current = onPriceClick;
  barsRef.current = bars;
  autoFollowRef.current = autoFollow;

  // Clear drawings and re-lock auto-follow when session resets
  useEffect(() => {
    setDrawings([]);
    setDraft(null);
    setAutoFollow(true);
    autoFollowRef.current = true;
    const ch = chartRef.current;
    if (ch) {
      ch.priceScale('right').applyOptions({ autoScale: true });
      ch.timeScale().scrollToRealTime();
    }
  }, [resetSignal]);

  const upColor = colorMode === 'hk' ? '#F43F5E' : '#10B981';
  const downColor = colorMode === 'hk' ? '#10B981' : '#F43F5E';
  const upAlpha = colorMode === 'hk' ? 'rgba(244, 63, 94, 0.25)' : 'rgba(16, 185, 129, 0.25)';
  const downAlpha = colorMode === 'hk' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(244, 63, 94, 0.25)';

  // Initialize TradingView Lightweight Charts v5 once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: '#070A0F' },
        textColor: '#8B9BB4',
        fontFamily: "'JetBrains Mono', 'Inter', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(148, 163, 184, 0.05)' },
        horzLines: { color: 'rgba(148, 163, 184, 0.06)' },
      },
      crosshair: {
        mode: 0,
        vertLine: { color: 'rgba(245, 158, 11, 0.45)', style: LineStyle.Dashed, labelBackgroundColor: '#1E293B' },
        horzLine: { color: 'rgba(245, 158, 11, 0.45)', style: LineStyle.Dashed, labelBackgroundColor: '#F59E0B' },
      },
      rightPriceScale: {
        borderColor: '#1A2333',
        scaleMargins: { top: 0.08, bottom: 0.22 },
      },
      timeScale: {
        borderColor: '#1A2333',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 7,
        barSpacing: 9,
      },
    });

    const candles = chart.addSeries(CandlestickSeries, {
      upColor,
      downColor,
      borderUpColor: upColor,
      borderDownColor: downColor,
      wickUpColor: upColor,
      wickDownColor: downColor,
    });

    const primitive = new InstitutionalZonesPrimitive();
    candles.attachPrimitive(primitive);
    primitiveRef.current = primitive;

    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
      priceLineVisible: false,
      lastValueVisible: false,
    });
    volume.priceScale().applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });

    const ema9 = chart.addSeries(LineSeries, {
      color: '#22D3EE',
      lineWidth: 1.5,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const ema20 = chart.addSeries(LineSeries, {
      color: '#F59E0B',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const ema21 = chart.addSeries(LineSeries, {
      color: '#FB923C',
      lineWidth: 1.5,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const vwap = chart.addSeries(LineSeries, {
      color: '#38BDF8',
      lineWidth: 1.6,
      lineStyle: LineStyle.Dotted,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    markersApiRef.current = createSeriesMarkers(candles, []);
    chartRef.current = chart;
    seriesRef.current = { candles, volume, ema9, ema20, ema21, vwap };

    const handleCrosshair = (param) => {
      if (!param || !param.point) {
        setHoverInfo(null);
        return;
      }
      if (param.time) {
        const cVal = param.seriesData.get(candles);
        const vVal = param.seriesData.get(volume);
        const e9Val = param.seriesData.get(ema9);
        const eVal = param.seriesData.get(ema20);
        const e21Val = param.seriesData.get(ema21);
        const vwVal = param.seriesData.get(vwap);
        if (cVal) {
          setHoverInfo({
            open: cVal.open,
            high: cVal.high,
            low: cVal.low,
            close: cVal.close,
            volume: vVal?.value,
            ema9: e9Val?.value,
            ema20: eVal?.value,
            ema21: e21Val?.value,
            vwap: vwVal?.value,
          });
        }
      }
      // Update ghost preview for 2-point drawing
      if (draftRef.current && param.point) {
        const price = candles.coordinateToPrice(param.point.y);
        const fallbackTime = barsRef.current?.[barsRef.current.length - 1]?.time;
        const time = param.time || fallbackTime;
        if (Number.isFinite(price) && time != null) {
          setDraft((prev) => (prev ? { ...prev, p2: { time, price } } : null));
        }
      }
    };

    const handleClick = (param) => {
      if (!param?.point) return;
      const price = candles.coordinateToPrice(param.point.y);
      if (!Number.isFinite(price)) return;
      const fallbackTime = barsRef.current?.[barsRef.current.length - 1]?.time;
      const time = param.time || fallbackTime;
      const tool = toolRef.current;

      if (!enableDrawing || tool === 'pointer') {
        onPriceClickRef.current?.(price);
        return;
      }

      if (tool === 'hline') {
        setDrawings((prev) => [...prev, { id: `d-${Date.now()}`, type: 'hline', p1: { time, price } }]);
        setActiveTool('pointer');
        return;
      }

      // 2-point tools: trendline, fib, rr
      if (!draftRef.current) {
        setDraft({ id: `d-${Date.now()}`, type: tool, p1: { time, price }, p2: { time, price } });
      } else {
        const finished = { ...draftRef.current, p2: { time, price } };
        setDrawings((prev) => [...prev, finished]);
        setDraft(null);
        setActiveTool('pointer');
      }
    };

    // Detect manual drag or wheel zoom so chart stops auto-following once user moves it by hand
    let dragStart = null;
    const onPointerDown = (e) => {
      dragStart = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e) => {
      if (!dragStart) return;
      if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 4) {
        dragStart = null;
        if (autoFollowRef.current) {
          autoFollowRef.current = false;
          setAutoFollow(false);
        }
      }
    };
    const onPointerUp = () => { dragStart = null; };
    const onWheel = () => {
      if (autoFollowRef.current) {
        autoFollowRef.current = false;
        setAutoFollow(false);
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: true });

    chart.subscribeCrosshairMove(handleCrosshair);
    chart.subscribeClick(handleClick);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('wheel', onWheel);
      chart.unsubscribeCrosshairMove(handleCrosshair);
      chart.unsubscribeClick(handleClick);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = {};
      markersApiRef.current = null;
      primitiveRef.current = null;
      priceLinesRef.current = [];
    };
  }, [enableDrawing]);

  // Update palette on colorMode switch
  useEffect(() => {
    const { candles } = seriesRef.current;
    if (!candles) return;
    candles.applyOptions({
      upColor,
      downColor,
      borderUpColor: upColor,
      borderDownColor: downColor,
      wickUpColor: upColor,
      wickDownColor: downColor,
    });
  }, [upColor, downColor]);

  // Sync custom primitive (Multi-FVG shaded boxes, TV-style TP/SL Position Box, short BSL/SSL rays & drawings)
  useEffect(() => {
    const entryBarTime =
      position?.entryBarIdx != null && bars?.[position.entryBarIdx]
        ? bars[position.entryBarIdx].time
        : bars?.[Math.max(0, (bars?.length || 1) - 8)]?.time ?? null;

    primitiveRef.current?.setData({
      fvgs: analysis?.activeFVGs || [],
      showFvg: !!overlays.fvg,
      swings: analysis?.activeSwings || [],
      showLiquidity: !!overlays.liquidity,
      paStructure: analysis?.paStructure || null,
      showPaStructure: !!overlays.paStructure,
      position,
      entryTime: entryBarTime,
      pointValue: instrument.pointValue || 5,
      drawings,
      draft,
      decimals: instrument.decimals,
      upColor,
      downColor,
    });
  }, [analysis, bars, overlays.fvg, overlays.liquidity, overlays.paStructure, position, drawings, draft, instrument.decimals, instrument.pointValue, upColor, downColor]);

  // Sync candles, volume, indicators, markers, and price lines
  useEffect(() => {
    const { candles, volume, ema9, ema20, ema21, vwap } = seriesRef.current;
    if (!candles || !bars || bars.length === 0) return;

    candles.applyOptions({
      priceFormat: {
        type: 'price',
        precision: instrument.decimals,
        minMove: instrument.tickSize,
      },
    });

    candles.setData(
      bars.map((b) => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }))
    );

    if (autoFollowRef.current && chartRef.current) {
      chartRef.current.priceScale('right').applyOptions({ autoScale: true });
      chartRef.current.timeScale().scrollToRealTime();
    }

    if (overlays.volume) {
      volume.setData(
        bars.map((b) => ({
          time: b.time,
          value: b.volume,
          color: b.close >= b.open ? upAlpha : downAlpha,
        }))
      );
    } else {
      volume.setData([]);
    }

    if (overlays.ema9 && analysis?.ema9) {
      ema9.setData(
        bars.map((b, i) => ({ time: b.time, value: analysis.ema9[i] })).filter((x) => x.value != null)
      );
    } else {
      ema9.setData([]);
    }

    if (overlays.ema20 && analysis?.ema20) {
      ema20.setData(
        bars.map((b, i) => ({ time: b.time, value: analysis.ema20[i] })).filter((x) => x.value != null)
      );
    } else {
      ema20.setData([]);
    }

    if (overlays.ema21 && analysis?.ema21) {
      ema21.setData(
        bars.map((b, i) => ({ time: b.time, value: analysis.ema21[i] })).filter((x) => x.value != null)
      );
    } else {
      ema21.setData([]);
    }

    if (overlays.vwap && analysis?.vwap) {
      vwap.setData(
        bars.map((b, i) => ({ time: b.time, value: analysis.vwap[i] })).filter((x) => x.value != null)
      );
    } else {
      vwap.setData([]);
    }

    const markers = [];
    if (overlays.barCount && analysis?.counts) {
      for (const c of analysis.counts.slice(-16)) {
        markers.push({
          time: c.time,
          position: c.dir === 'long' ? 'belowBar' : 'aboveBar',
          color: c.label.endsWith('2') ? (c.dir === 'long' ? '#10B981' : '#F43F5E') : '#94A3B8',
          shape: 'circle',
          text: c.label,
        });
      }
    }
    if (overlays.paSignals && analysis?.paSignals) {
      for (const sig of analysis.paSignals) {
        markers.push({
          time: sig.time,
          position: sig.dir === 'short' ? 'aboveBar' : 'belowBar',
          color: sig.dir === 'long' ? '#34D399' : sig.dir === 'short' ? '#FB7185' : '#94A3B8',
          shape: sig.dir === 'long' ? 'arrowUp' : sig.dir === 'short' ? 'arrowDown' : 'square',
          text: sig.label,
        });
      }
    }
    if (overlays.liquidity && analysis?.recentMSS?.length) {
      for (const m of analysis.recentMSS.slice(-3)) {
        markers.push({
          time: m.time,
          position: m.type === 'bull_mss' ? 'belowBar' : 'aboveBar',
          color: m.type === 'bull_mss' ? '#38BDF8' : '#F59E0B',
          shape: m.type === 'bull_mss' ? 'arrowUp' : 'arrowDown',
          text: m.type === 'bull_mss' ? 'MSS↑' : 'MSS↓',
        });
      }
    }
    if (overlays.markers && sessionTrades?.length) {
      for (const t of sessionTrades) {
        const entryBar = bars[t.entryBarIdx];
        const exitBar = bars[t.exitBarIdx];
        if (entryBar) {
          markers.push({
            time: entryBar.time,
            position: t.side === 'long' ? 'belowBar' : 'aboveBar',
            color: t.side === 'long' ? upColor : downColor,
            shape: t.side === 'long' ? 'arrowUp' : 'arrowDown',
            text: `${t.side === 'long' ? '買' : '賣'}${t.qty}`,
          });
        }
        if (exitBar) {
          markers.push({
            time: exitBar.time,
            position: t.side === 'long' ? 'aboveBar' : 'belowBar',
            color: t.netPnl >= 0 ? '#10B981' : '#F43F5E',
            shape: 'circle',
            text: `${t.netPnl >= 0 ? '+' : ''}$${t.netPnl.toFixed(0)}`,
          });
        }
      }
    }
    markers.sort((a, b) => a.time - b.time);
    markersApiRef.current?.setMarkers(markers);

    for (const pl of priceLinesRef.current) {
      try { candles.removePriceLine(pl); } catch { /* ignore */ }
    }
    priceLinesRef.current = [];
    const addPL = (opts) => { priceLinesRef.current.push(candles.createPriceLine(opts)); };

    // Key Institutional Levels (optional — off by default to keep chart clean)
    if (overlays.keyLevels && keyLevels) {
      const levelDefs = [
        { p: keyLevels.onh, title: 'ONH', color: 'rgba(148, 163, 184, 0.42)' },
        { p: keyLevels.onl, title: 'ONL', color: 'rgba(148, 163, 184, 0.42)' },
        { p: keyLevels.nyOpen, title: 'NY Open', color: 'rgba(245, 158, 11, 0.45)' },
      ];
      for (const lv of levelDefs) {
        if (Number.isFinite(lv.p)) {
          addPL({
            price: lv.p,
            color: lv.color,
            lineWidth: 1,
            lineStyle: LineStyle.SparseDotted,
            axisLabelVisible: true,
            title: lv.title,
          });
        }
      }
    }

    if (pendingOrders?.length) {
      for (const ord of pendingOrders) {
        addPL({
          price: ord.price,
          color: '#FBBF24',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `掛單 ${ord.orderType === 'limit' ? '限價' : '條件'} ${ord.side === 'long' ? '買' : '賣'} ${ord.qty}`,
        });
      }
    }
  }, [bars, analysis, instrument, overlays, keyLevels, position, pendingOrders, sessionTrades, upColor, downColor, upAlpha, downAlpha]);

  const lastBar = bars?.[bars.length - 1];
  const lastIdx = (bars?.length || 1) - 1;
  const shown = hoverInfo || (lastBar ? {
    open: lastBar.open,
    high: lastBar.high,
    low: lastBar.low,
    close: lastBar.close,
    volume: lastBar.volume,
    ema9: analysis?.ema9?.[lastIdx],
    ema20: analysis?.ema20?.[lastIdx],
    ema21: analysis?.ema21?.[lastIdx],
    vwap: analysis?.vwap?.[lastIdx],
  } : null);
  const d = instrument.decimals;

  return (
    <div className="futu-chart-wrapper">
      {/* TradingView-style Floating Vertical Drawing Toolbar (with Radix Tooltips) */}
      {enableDrawing && (
        <Tooltip.Provider delayDuration={180}>
          <div className="chart-draw-rail" aria-label="圖表畫線工具">
            {TOOLS.map((t) => {
              const Icon = t.icon;
              const isAct = activeTool === t.id;
              return (
                <Tooltip.Root key={t.id}>
                  <Tooltip.Trigger asChild>
                    <button
                      type="button"
                      className={`draw-tool-btn ${isAct ? 'active' : ''}`}
                      onClick={() => { setActiveTool(t.id); setDraft(null); }}
                      aria-label={t.label}
                    >
                      <Icon size={14} />
                    </button>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content side="right" sideOffset={8} className="radix-tooltip">
                      {t.label}
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              );
            })}

            {drawings.length > 0 && (
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <button
                    type="button"
                    className="draw-tool-btn draw-tool-clear"
                    onClick={() => { setDrawings([]); setDraft(null); }}
                    aria-label="清除全部畫線"
                  >
                    <Trash2 size={14} />
                  </button>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content side="right" sideOffset={8} className="radix-tooltip">
                    清除全部畫線 ({drawings.length})
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>
            )}
          </div>
        </Tooltip.Provider>
      )}

      {shown && (
        <div className={`chart-ohlc-hud mono ${enableDrawing ? 'with-rail' : ''}`}>
          <span className="hud-tf-tag">{timeframeLabel}</span>
          <span className="hud-sym">{instrument.code}</span>
          <span>開 <b>{shown.open.toFixed(d)}</b></span>
          <span>高 <b>{shown.high.toFixed(d)}</b></span>
          <span>低 <b>{shown.low.toFixed(d)}</b></span>
          <span className={shown.close >= shown.open ? 'c-up' : 'c-down'}>
            收 <b>{shown.close.toFixed(d)}</b>
          </span>
          {overlays.ema9 && shown.ema9 != null && (
            <span className="hud-ema9">EMA9 {shown.ema9.toFixed(d)}</span>
          )}
          {overlays.ema20 && shown.ema20 != null && (
            <span className="hud-ema">EMA20 {shown.ema20.toFixed(d)}</span>
          )}
          {overlays.ema21 && shown.ema21 != null && (
            <span className="hud-ema21">EMA21 {shown.ema21.toFixed(d)}</span>
          )}
          {overlays.vwap && shown.vwap != null && (
            <span className="hud-vwap">VWAP {shown.vwap.toFixed(d)}</span>
          )}
          {analysis?.latestAtr > 0 && (
            <span className="hud-atr">ATR {analysis.latestAtr.toFixed(d)}</span>
          )}
          {activeTool !== 'pointer' && (
            <span className="hud-draw-hint">
              {draft ? '請點擊第 2 點完成畫線' : activeTool === 'hline' ? '點擊圖表放置水平線' : '點擊圖表決定第 1 個錨點'}
            </span>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        className={`chart-canvas-host ${activeTool !== 'pointer' ? 'crosshair-draw' : ''}`}
      />

      {!autoFollow && (
        <button
          type="button"
          className="chart-relock-btn"
          onClick={() => {
            autoFollowRef.current = true;
            setAutoFollow(true);
            chartRef.current?.priceScale('right').applyOptions({ autoScale: true });
            chartRef.current?.timeScale().scrollToRealTime();
          }}
        >
          <Crosshair size={13} /> 鎖定最新 K 線
        </button>
      )}
    </div>
  );
}
