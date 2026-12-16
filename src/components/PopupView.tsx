import {
  ExternalLink,
  PanelRightOpen,
  Play,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ENGINE_METADATA } from '../engine/engineManager';
import type { EngineId, StudioConfig } from '../types/chess';
import {
  getChromeApi,
  loadSavedConfigSync,
  saveStudioConfig,
  subscribeStudioConfig,
} from '../utils/configStorage';

export function PopupView() {
  const [config, setConfig] = useState<StudioConfig>(loadSavedConfigSync);
  const [sidePanelNote, setSidePanelNote] = useState<string | null>(null);

  useEffect(() => {
    return subscribeStudioConfig((next) => setConfig(next));
  }, []);

  const update = (patch: Partial<StudioConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    saveStudioConfig(next);
  };

  const openUrl = (relUrl: string) => {
    const api = getChromeApi();
    const resolved = api?.runtime?.getURL ? api.runtime.getURL(relUrl) : `./${relUrl}`;
    if (api?.tabs?.create) {
      api.tabs.create({ url: resolved });
    } else {
      window.open(resolved, '_blank', 'noopener');
    }
  };

  const openOptionsHub = () => {
    const api = getChromeApi();
    if (api?.runtime?.openOptionsPage) {
      api.runtime.openOptionsPage();
    } else {
      openUrl('options.html');
    }
  };

  const openEdgeSidePanel = () => {
    const api = getChromeApi();
    if (api?.windows?.getCurrent && api?.sidePanel?.open) {
      api.windows.getCurrent((win) => {
        if (win.id !== undefined && api.sidePanel?.open) {
          void api.sidePanel.open({ windowId: win.id });
          window.close();
        }
      });
    } else {
      setSidePanelNote('Thanh bên chỉ khả dụng khi đã gắn Extension vào Microsoft Edge.');
    }
  };

  return (
    <div className="edge-popup-shell">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="brand-group">
          <div className="brand-mark">
            <Sparkles size={16} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>ChessHv3 Studio</div>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              Tùy chỉnh nhanh &amp; Phân tích sau ván đấu
            </div>
          </div>
        </div>

        <button
          id="popup-open-hub-icon-btn"
          type="button"
          className="icon-btn"
          onClick={openOptionsHub}
          title="Mở toàn bộ trang Tùy chỉnh (Settings Hub)"
        >
          <Settings2 size={15} />
        </button>
      </div>

      {sidePanelNote && <div className="notice-banner">{sidePanelNote}</div>}

      <div className="field-group">
        <label className="field-label" htmlFor="popup-engine-select">
          <span>Engine phân tích</span>
        </label>
        <select
          id="popup-engine-select"
          className="select-input"
          value={config.engine}
          onChange={(e) => update({ engine: e.target.value as EngineId })}
        >
          {(Object.keys(ENGINE_METADATA) as EngineId[]).map((id) => (
            <option key={id} value={id}>
              {ENGINE_METADATA[id].name}
            </option>
          ))}
        </select>
      </div>

      <div className="settings-grid">
        <div className="field-group">
          <label className="field-label" htmlFor="popup-depth-range">
            <span>Depth</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>{config.depth}</span>
          </label>
          <input
            id="popup-depth-range"
            type="range"
            min={6}
            max={20}
            className="range-slider"
            value={config.depth}
            onChange={(e) => update({ depth: Number(e.target.value) })}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="popup-multipv-range">
            <span>Mũi tên PV</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>{config.multiPv}</span>
          </label>
          <input
            id="popup-multipv-range"
            type="range"
            min={1}
            max={5}
            className="range-slider"
            value={config.multiPv}
            onChange={(e) => update({ multiPv: Number(e.target.value) })}
          />
        </div>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="popup-username-input">
          <span>Username ({config.defaultPlatform})</span>
        </label>
        <div className="inline-input-row">
          <select
            id="popup-platform-select"
            className="select-input"
            style={{ width: '115px', flexShrink: 0 }}
            value={config.defaultPlatform}
            onChange={(e) =>
              update({ defaultPlatform: e.target.value as 'chess.com' | 'lichess' })
            }
          >
            <option value="chess.com">Chess.com</option>
            <option value="lichess">Lichess</option>
          </select>
          <input
            id="popup-username-input"
            type="text"
            className="text-input"
            value={config.defaultUsername}
            onChange={(e) => update({ defaultUsername: e.target.value })}
            placeholder="Username"
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.48rem', marginTop: 'auto' }}>
        <button
          id="popup-review-latest-btn"
          type="button"
          className="btn-primary"
          onClick={() => openUrl('index.html?autoload=1')}
        >
          <Play size={15} />
          <span>Phân tích ván {config.defaultPlatform} vừa xong</span>
        </button>

        <div style={{ display: 'flex', gap: '0.45rem' }}>
          <button
            id="popup-open-sidepanel-btn"
            type="button"
            className="btn-secondary"
            style={{ flex: 1 }}
            onClick={openEdgeSidePanel}
          >
            <PanelRightOpen size={14} />
            <span>Side Panel</span>
          </button>

          <button
            id="popup-open-studio-btn"
            type="button"
            className="btn-secondary"
            style={{ flex: 1 }}
            onClick={() => openUrl('index.html')}
          >
            <ExternalLink size={14} />
            <span>Bàn cờ lớn</span>
          </button>
        </div>

        <button
          id="popup-open-settings-btn"
          type="button"
          className="btn-secondary"
          onClick={openOptionsHub}
        >
          <Settings2 size={14} />
          <span>Bảng Tùy Chỉnh (Guide / Settings / JSON)</span>
        </button>
      </div>
    </div>
  );
}
