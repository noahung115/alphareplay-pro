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

export default function FutuChart({
  bars,
  analysis,
  instrument,
  overlays,
  position,
  pendingOrders,
  sessionTrades,
  colorMode = 'us',
  onPriceClick,
}) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef({});
  const markersApiRef = useRef(null);
  const priceLinesRef = useRef([]);
  const [hoverInfo, setHoverInfo] = useState(null);

  const upColor = colorMode === 'hk' ? '#F6465D' : '#00C076';
  const downColor = colorMode === 'hk' ? '#00C076' : '#F6465D';
  const upAlpha = colorMode === 'hk' ? 'rgba(246, 70, 93, 0.25)' : 'rgba(0, 192, 118, 0.25)';
  const downAlpha = colorMode === 'hk' ? 'rgba(0, 192, 118, 0.25)' : 'rgba(246, 70, 93, 0.25)';

  // Initialize TradingView Lightweight Charts v5 once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: '#0B0F17' },
        textColor: '#8B9BB4',
        fontFamily: "'JetBrains Mono', 'Inter', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(139, 155, 180, 0.06)' },
        horzLines: { color: 'rgba(139, 155, 180, 0.08)' },
      },
      crosshair: {
        mode: 0,
        vertLine: { color: 'rgba(255, 122, 26, 0.45)', style: LineStyle.Dashed, labelBackgroundColor: '#1E2A3F' },
        horzLine: { color: 'rgba(255, 122, 26, 0.45)', style: LineStyle.Dashed, labelBackgroundColor: '#FF7A1A' },
      },
      rightPriceScale: {
        borderColor: '#1E293B',
        scaleMargins: { top: 0.08, bottom: 0.22 },
      },
      timeScale: {
        borderColor: '#1E293B',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 6,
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

    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
      priceLineVisible: false,
      lastValueVisible: false,
    });
    volume.priceScale().applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });

    const ema20 = chart.addSeries(LineSeries, {
      color: '#FF7A1A',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const vwap = chart.addSeries(LineSeries, {
      color: '#2997FF',
      lineWidth: 1.5,
      lineStyle: LineStyle.Dotted,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    markersApiRef.current = createSeriesMarkers(candles, []);

    chartRef.current = chart;
    seriesRef.current = { candles, volume, ema20, vwap };

    const handleCrosshair = (param) => {
      if (!param || !param.time) {
        setHoverInfo(null);
        return;
      }
      const cVal = param.seriesData.get(candles);
      const vVal = param.seriesData.get(volume);
      const eVal = param.seriesData.get(ema20);
      const vwVal = param.seriesData.get(vwap);
      if (cVal) {
        setHoverInfo({
          open: cVal.open,
          high: cVal.high,
          low: cVal.low,
          close: cVal.close,
          volume: vVal?.value,
          ema20: eVal?.value,
          vwap: vwVal?.value,
        });
      }
    };

    const handleClick = (param) => {
      if (!param?.point || !onPriceClick) return;
      const p = candles.coordinateToPrice(param.point.y);
      if (Number.isFinite(p)) onPriceClick(p);
    };

    chart.subscribeCrosshairMove(handleCrosshair);
    chart.subscribeClick(handleClick);

    return () => {
      chart.unsubscribeCrosshairMove(handleCrosshair);
      chart.unsubscribeClick(handleClick);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = {};
      markersApiRef.current = null;
      priceLinesRef.current = [];
    };
  }, []);

  // Update Up/Down palette whenever user toggles US (green up) / HK (red up)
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

  // Update precision & data on bar updates
  useEffect(() => {
    const { candles, volume, ema20, vwap } = seriesRef.current;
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

    if (overlays.ema20 && analysis?.ema20) {
      ema20.setData(
        bars.map((b, i) => ({ time: b.time, value: analysis.ema20[i] })).filter((x) => x.value != null)
      );
    } else {
      ema20.setData([]);
    }

    if (overlays.vwap && analysis?.vwap) {
      vwap.setData(
        bars.map((b, i) => ({ time: b.time, value: analysis.vwap[i] })).filter((x) => x.value != null)
      );
    } else {
      vwap.setData([]);
    }

    // Build markers: Trade fills + Al Brooks H1/H2/L1/L2
    const markers = [];
    if (overlays.barCount && analysis?.counts) {
      for (const c of analysis.counts.slice(-18)) {
        markers.push({
          time: c.time,
          position: c.dir === 'long' ? 'belowBar' : 'aboveBar',
          color: c.label.endsWith('2') ? (c.dir === 'long' ? '#00C076' : '#F6465D') : '#8B9BB4',
          shape: 'circle',
          text: c.label,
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
            color: t.netPnl >= 0 ? '#00C076' : '#F6465D',
            shape: 'circle',
            text: `${t.netPnl >= 0 ? '+' : ''}$${t.netPnl.toFixed(0)}`,
          });
        }
      }
    }
    // Sort markers chronologically by time as required by lightweight-charts
    markers.sort((a, b) => a.time - b.time);
    markersApiRef.current?.setMarkers(markers);

    // Clear and re-add price lines (Position Entry/SL/TP, Pending Orders, Active BSL/SSL, Latest FVG)
    for (const pl of priceLinesRef.current) {
      try { candles.removePriceLine(pl); } catch { /* ignore */ }
    }
    priceLinesRef.current = [];

    const addPL = (opts) => {
      priceLinesRef.current.push(candles.createPriceLine(opts));
    };

    if (overlays.liquidity && analysis?.activeSwings) {
      for (const s of analysis.activeSwings.slice(-3)) {
        addPL({
          price: s.price,
          color: s.type === 'BSL' ? 'rgba(255, 122, 26, 0.7)' : 'rgba(41, 151, 255, 0.7)',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `${s.type} 流動性`,
        });
      }
    }

    if (overlays.fvg && analysis?.activeFVGs?.length) {
      const latestFVG = analysis.activeFVGs[analysis.activeFVGs.length - 1];
      const fvgColor = latestFVG.type === 'bull' ? 'rgba(0, 192, 118, 0.65)' : 'rgba(246, 70, 93, 0.65)';
      addPL({
        price: latestFVG.top,
        color: fvgColor,
        lineWidth: 1,
        lineStyle: LineStyle.SparseDotted,
        axisLabelVisible: false,
        title: latestFVG.type === 'bull' ? 'FVG+ 上緣' : 'FVG- 上緣',
      });
      addPL({
        price: latestFVG.bottom,
        color: fvgColor,
        lineWidth: 1,
        lineStyle: LineStyle.SparseDotted,
        axisLabelVisible: false,
        title: latestFVG.type === 'bull' ? 'FVG+ 下緣' : 'FVG- 下緣',
      });
    }

    if (pendingOrders?.length) {
      for (const ord of pendingOrders) {
        addPL({
          price: ord.price,
          color: '#FFB800',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `掛單 ${ord.orderType === 'limit' ? '限價' : '條件'} ${ord.side === 'long' ? '買' : '賣'} ${ord.qty}`,
        });
      }
    }

    if (position) {
      addPL({
        price: position.entryPrice,
        color: '#2997FF',
        lineWidth: 2,
        lineStyle: LineStyle.Solid,
        axisLabelVisible: true,
        title: `持倉 ${position.side === 'long' ? '多' : '空'} ${position.qty}`,
      });
      if (position.sl != null) {
        addPL({
          price: position.sl,
          color: '#F6465D',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: '止損 SL',
        });
      }
      if (position.tp != null) {
        addPL({
          price: position.tp,
          color: '#00C076',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: '止盈 TP',
        });
      }
    }
  }, [bars, analysis, instrument, overlays, position, pendingOrders, sessionTrades, upColor, downColor, upAlpha, downAlpha]);

  const lastBar = bars?.[bars.length - 1];
  const lastIdx = (bars?.length || 1) - 1;
  const shown = hoverInfo || (lastBar ? {
    open: lastBar.open,
    high: lastBar.high,
    low: lastBar.low,
    close: lastBar.close,
    volume: lastBar.volume,
    ema20: analysis?.ema20?.[lastIdx],
    vwap: analysis?.vwap?.[lastIdx],
  } : null);
  const d = instrument.decimals;

  return (
    <div className="futu-chart-wrapper">
      {shown && (
        <div className="chart-ohlc-hud mono">
          <span className="hud-sym">{instrument.code}</span>
          <span>開 <b>{shown.open.toFixed(d)}</b></span>
          <span>高 <b>{shown.high.toFixed(d)}</b></span>
          <span>低 <b>{shown.low.toFixed(d)}</b></span>
          <span className={shown.close >= shown.open ? 'c-up' : 'c-down'}>
            收 <b>{shown.close.toFixed(d)}</b>
          </span>
          {shown.volume != null && <span>量 <b>{Math.round(shown.volume)}</b></span>}
          {overlays.ema20 && shown.ema20 != null && (
            <span className="hud-ema">EMA20 {shown.ema20.toFixed(d)}</span>
          )}
          {overlays.vwap && shown.vwap != null && (
            <span className="hud-vwap">VWAP {shown.vwap.toFixed(d)}</span>
          )}
          {analysis?.barTypes?.[lastIdx] && (
            <span className="hud-type">{analysis.barTypes[lastIdx].label}</span>
          )}
        </div>
      )}
      <div ref={containerRef} className="chart-canvas-host" />
    </div>
  );
}
