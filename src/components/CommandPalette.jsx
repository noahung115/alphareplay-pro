import { useEffect } from 'react';
import { Command } from 'cmdk';
import {
  Search,
  CandlestickChart,
  BookOpen,
  Target,
  Home,
  ShieldAlert,
  EyeOff,
  Columns2,
  ArrowLeftRight,
  Zap,
} from 'lucide-react';
import { INSTRUMENTS, SCENARIOS } from '../data/marketEngine';

export default function CommandPalette({
  open,
  onOpenChange,
  onNavigate,
  onLaunchTrade,
  onToggleColorMode,
  onOpenSettings,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  if (!open) return null;

  const run = (fn) => {
    onOpenChange(false);
    fn();
  };

  return (
    <div className="cmdk-backdrop" onClick={() => onOpenChange(false)}>
      <div className="cmdk-shell" onClick={(e) => e.stopPropagation()}>
        <Command label="AlphaReplay 指令面板" loop>
          <div className="cmdk-input-wrap">
            <Search size={16} className="cmdk-search-icon" />
            <Command.Input
              autoFocus
              placeholder="輸入品種（MES / MNQ）、市場劇本、課程或操作指令..."
              className="cmdk-input"
            />
            <kbd className="cmdk-kbd">ESC</kbd>
          </div>

          <Command.List className="cmdk-list">
            <Command.Empty className="cmdk-empty">找不到相關指令或品種。</Command.Empty>

            <Command.Group heading="快速切換分頁">
              <Command.Item className="cmdk-item" onSelect={() => run(() => onNavigate('home'))}>
                <Home size={14} /> <span>主選單大廳</span>
                <span className="cmdk-meta">Home</span>
              </Command.Item>
              <Command.Item className="cmdk-item" onSelect={() => run(() => onNavigate('drill'))}>
                <Zap size={14} className="c-orange" /> <span>30 秒 AI 盤感快刷（逐根 K 線形態題）</span>
                <span className="cmdk-meta">Flash Drill</span>
              </Command.Item>
              <Command.Item className="cmdk-item" onSelect={() => run(() => onNavigate('trade'))}>
                <CandlestickChart size={14} /> <span>模擬交易終端（Focus ⇄ Pro）</span>
                <span className="cmdk-meta">Terminal</span>
              </Command.Item>
              <Command.Item className="cmdk-item" onSelect={() => run(() => onNavigate('academy'))}>
                <BookOpen size={14} /> <span>教學區（價格行為 × 流動性課程）</span>
                <span className="cmdk-meta">Academy</span>
              </Command.Item>
              <Command.Item className="cmdk-item" onSelect={() => run(() => onNavigate('strategies'))}>
                <Target size={14} /> <span>我的策略（Playbook &amp; AI 驗證）</span>
                <span className="cmdk-meta">Strategies</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="一鍵開局品種">
              {INSTRUMENTS.map((inst) => (
                <Command.Item
                  key={inst.symbol}
                  value={`${inst.symbol} ${inst.name} ${inst.code}`}
                  className="cmdk-item"
                  onSelect={() =>
                    run(() => onLaunchTrade({ symbol: inst.symbol, scenarioId: 'mixed', durationMinutes: 10 }))
                  }
                >
                  <Zap size={14} className="c-orange" />
                  <span>
                    <strong className="mono">{inst.symbol}</strong> · {inst.name}
                  </span>
                  <span className="cmdk-meta mono">
                    {inst.type === 'futures' ? `$${inst.pointValue}/pt` : inst.exchange}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="專業訓練模式">
              <Command.Item
                className="cmdk-item"
                onSelect={() =>
                  run(() =>
                    onLaunchTrade({
                      symbol: 'MES',
                      scenarioId: 'mixed',
                      durationMinutes: 30,
                      propFirmMode: true,
                    })
                  )
                }
              >
                <ShieldAlert size={14} className="c-orange" />
                <span>啟動 Prop Firm 50K 模擬考核（日虧鎖 -$1,000 / 回撤 -$2,000）</span>
                <span className="cmdk-meta">Exam</span>
              </Command.Item>
              <Command.Item
                className="cmdk-item"
                onSelect={() =>
                  run(() =>
                    onLaunchTrade({
                      symbol: 'MES',
                      scenarioId: 'mixed',
                      durationMinutes: 10,
                      blindMode: true,
                    })
                  )
                }
              >
                <EyeOff size={14} />
                <span>啟動「純裸 K 盲測模式」（關閉所有指標拐杖）</span>
                <span className="cmdk-meta">Naked Chart</span>
              </Command.Item>
              <Command.Item
                className="cmdk-item"
                onSelect={() =>
                  run(() =>
                    onLaunchTrade({
                      symbol: 'MES',
                      scenarioId: 'ict_silver_bullet',
                      durationMinutes: 30,
                      mtfSplit: true,
                    })
                  )
                }
              >
                <Columns2 size={14} />
                <span>開啟雙週期 MTF 實戰（5m 大局 + 1m 進場）</span>
                <span className="cmdk-meta">5m + 1m</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="精選市場結構劇本">
              {SCENARIOS.filter((s) => s.category === 'archetype').map((sc) => (
                <Command.Item
                  key={sc.id}
                  value={`${sc.label} ${sc.shortDesc}`}
                  className="cmdk-item"
                  onSelect={() =>
                    run(() => onLaunchTrade({ symbol: 'MES', scenarioId: sc.id, durationMinutes: 10 }))
                  }
                >
                  <CandlestickChart size={14} />
                  <span>{sc.label}</span>
                  <span className="cmdk-meta">MES 10m</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="介面設定">
              <Command.Item className="cmdk-item" onSelect={() => run(onToggleColorMode)}>
                <ArrowLeftRight size={14} />
                <span>切換漲跌配色（美股綠升紅跌 ↔ 港股紅升綠跌）</span>
              </Command.Item>
              <Command.Item className="cmdk-item" onSelect={() => run(onOpenSettings)}>
                <ShieldAlert size={14} />
                <span>開啟模擬交易風控、滑價與帳戶設定</span>
              </Command.Item>
            </Command.Group>
          </Command.List>

          <div className="cmdk-foot">
            <span>↑↓ 選擇</span>
            <span>↵ 執行</span>
            <span>⌘K / Ctrl+K 隨時開啟</span>
          </div>
        </Command>
      </div>
    </div>
  );
}
