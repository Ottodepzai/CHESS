import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  PackageCheck,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { BOOK_STYLE_LABELS } from '../data/openings';
import { ENGINE_METADATA } from '../engine/engineManager';
import {
  type BoardTheme,
  DEFAULT_STUDIO_CONFIG,
  type EngineId,
  type OpeningBookId,
  type StudioConfig,
} from '../types/chess';
import { isRunningAsExtension, normalizeConfig } from '../utils/configStorage';

export type HubSection = 'guide' | 'settings' | 'load' | 'export';

interface SettingsHubViewProps {
  config: StudioConfig;
  onChangeConfig: (next: StudioConfig) => void;
  onBackToBoard?: () => void;
  initialSection?: HubSection;
}

export function SettingsHubView({
  config,
  onChangeConfig,
  onBackToBoard,
  initialSection = 'guide',
}: SettingsHubViewProps) {
  const [section, setSection] = useState<HubSection>(initialSection);
  const [loadDraft, setLoadDraft] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const inExtension = isRunningAsExtension();

  const update = (patch: Partial<StudioConfig>) => {
    onChangeConfig({ ...config, ...patch });
  };

  const exportedJson = JSON.stringify(config, null, 2);

  const openStudioTab = () => {
    if (onBackToBoard) {
      onBackToBoard();
      return;
    }
    window.location.href = './index.html';
  };

  return (
    <div className="hub-canvas">
      <div className="hub-top-bar">
        <nav className="hub-pill-tabs" aria-label="Các mục tùy chỉnh">
          <button
            id="hub-tab-guide"
            type="button"
            className={`hub-pill-tab ${section === 'guide' ? 'active' : ''}`}
            onClick={() => setSection('guide')}
          >
            GUIDE
          </button>
          <button
            id="hub-tab-settings"
            type="button"
            className={`hub-pill-tab ${section === 'settings' ? 'active' : ''}`}
            onClick={() => setSection('settings')}
          >
            SETTINGS
          </button>
          <button
            id="hub-tab-load"
            type="button"
            className={`hub-pill-tab ${section === 'load' ? 'active' : ''}`}
            onClick={() => setSection('load')}
          >
            LOAD
          </button>
          <button
            id="hub-tab-export"
            type="button"
            className={`hub-pill-tab ${section === 'export' ? 'active' : ''}`}
            onClick={() => setSection('export')}
          >
            EXPORT
          </button>
        </nav>

        <button
          id="hub-open-studio-btn"
          type="button"
          className="hub-btn-outline"
          onClick={openStudioTab}
        >
          {onBackToBoard ? <ArrowLeft size={15} /> : <ExternalLink size={15} />}
          <span>{onBackToBoard ? 'Quay lại Bàn cờ' : 'Mở Bàn Phân Tích'}</span>
        </button>
      </div>

      <section className="hub-card">
        {feedback && (
          <div className="hub-note-box" role="status">
            <strong>✓</strong> {feedback}
          </div>
        )}

        {section === 'guide' && (
          <>
            <h2 className="hub-heading">✦ GUIDE</h2>
            <p className="hub-subheading">
              Hướng dẫn gắn Extension vào Microsoft Edge &amp; đồng bộ ván đấu Chess.com hợp lệ
            </p>

            {!inExtension && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  padding: '1rem 1.15rem',
                  borderRadius: '10px',
                  background: '#eef4e8',
                  border: '1px solid #c5d9b2',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#213812' }}>
                    Gói Microsoft Edge Extension (Manifest V3) đã sẵn sàng
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#455b36' }}>
                    Bao gồm Popup thanh công cụ, Side Panel, trang Settings Hub và Stockfish 19 WASM.
                  </div>
                </div>
                <a
                  id="download-edge-zip-btn"
                  href="./chesshv3-edge-extension.zip"
                  download="chesshv3-edge-extension.zip"
                  className="hub-btn-olive"
                >
                  <PackageCheck size={16} />
                  <span>Tải gói Edge Extension (.zip)</span>
                </a>
              </div>
            )}

            <div className="hub-section-divider">
              <span>Cách gắn vào Microsoft Edge (30 giây)</span>
            </div>

            <ol className="hub-step-list">
              <li>
                Tải file <strong>chesshv3-edge-extension.zip</strong> ở nút phía trên (hoặc chạy{' '}
                <code>npm run build:extension</code> để lấy thư mục <code>dist/</code>), sau đó giải
                nén ra một thư mục trên máy tính.
              </li>
              <li>
                Mở trình duyệt <strong>Microsoft Edge</strong>, nhập{' '}
                <code>edge://extensions</code> vào thanh địa chỉ và bật công tắc{' '}
                <strong>Developer mode (Chế độ nhà phát triển)</strong> ở góc trái.
              </li>
              <li>
                Nhấn nút <strong>Load unpacked (Tải tiện ích đã giải nén)</strong> và chọn thư mục
                vừa giải nén.
              </li>
              <li>
                Ghim biểu tượng <strong>ChessHv3 Studio</strong> lên thanh công cụ Edge để nhấn mở{' '}
                <strong>Popup tùy chỉnh nhanh</strong>, <strong>Thanh bên (Side Panel)</strong> hoặc{' '}
                <strong>Bảng Settings Hub</strong> bất cứ lúc nào!
              </li>
            </ol>

            <div className="hub-note-box">
              <strong>Lưu ý Fair-Play &amp; An toàn tài khoản:</strong> Tiện ích hoạt động độc lập
              với chế độ <em>Post-Game Analysis</em> — kết nối trực tiếp tới API lịch sử ván đấu đã
              kết thúc của <strong>Chess.com</strong> &amp; <strong>Lichess</strong> theo username
              bạn lưu, <strong>không</strong> chèn mũi tên hay tự đi quân vào các ván đấu trực tuyến
              đang diễn ra nên bảo vệ an toàn tuyệt đối cho tài khoản của bạn.
            </div>
          </>
        )}

        {section === 'settings' && (
          <>
            <h2 className="hub-heading">✦ SETTINGS</h2>
            <p className="hub-subheading">
              Mọi thay đổi được lưu tự động và đồng bộ tức thì giữa Popup, Side Panel &amp; Bàn cờ
            </p>

            <div className="hub-section-divider">
              <span>Tài khoản Chess.com / Lichess (Tải ván sau trận)</span>
            </div>

            <div className="settings-grid">
              <div className="hub-field">
                <label className="hub-label" htmlFor="hub-platform-select">
                  <span>Nền tảng mặc định</span>
                </label>
                <select
                  id="hub-platform-select"
                  className="hub-select"
                  value={config.defaultPlatform}
                  onChange={(e) =>
                    update({ defaultPlatform: e.target.value as 'chess.com' | 'lichess' })
                  }
                >
                  <option value="chess.com">Chess.com (Public Archive API)</option>
                  <option value="lichess">Lichess.org (Public Games API)</option>
                </select>
              </div>

              <div className="hub-field">
                <label className="hub-label" htmlFor="hub-username-input">
                  <span>Username mặc định</span>
                </label>
                <input
                  id="hub-username-input"
                  type="text"
                  className="hub-input"
                  value={config.defaultUsername}
                  placeholder="Nhập username Chess.com của bạn"
                  onChange={(e) => update({ defaultUsername: e.target.value })}
                />
              </div>
            </div>

            <div className="hub-section-divider">
              <span>Engine &amp; Sách khai cuộc</span>
            </div>

            <div className="settings-grid">
              <div className="hub-field">
                <label className="hub-label" htmlFor="hub-engine-select">
                  <span>Chess Engine</span>
                </label>
                <select
                  id="hub-engine-select"
                  className="hub-select"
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

              <div className="hub-field">
                <label className="hub-label" htmlFor="hub-book-select">
                  <span>Sách khai cuộc (Book File Style)</span>
                </label>
                <select
                  id="hub-book-select"
                  className="hub-select"
                  value={config.bookStyle}
                  onChange={(e) => update({ bookStyle: e.target.value as OpeningBookId })}
                >
                  {(Object.keys(BOOK_STYLE_LABELS) as OpeningBookId[]).map((b) => (
                    <option key={b} value={b}>
                      {BOOK_STYLE_LABELS[b]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="settings-grid">
              <div className="hub-field">
                <label className="hub-label" htmlFor="hub-depth-range">
                  <span>Analysis Depth</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{config.depth}</span>
                </label>
                <input
                  id="hub-depth-range"
                  type="range"
                  min={6}
                  max={20}
                  className="range-slider"
                  value={config.depth}
                  onChange={(e) => update({ depth: Number(e.target.value) })}
                />
              </div>

              <div className="hub-field">
                <label className="hub-label" htmlFor="hub-lines-range">
                  <span>Số dòng mũi tên (Multi-PV Lines)</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{config.multiPv}</span>
                </label>
                <input
                  id="hub-lines-range"
                  type="range"
                  min={1}
                  max={5}
                  className="range-slider"
                  value={config.multiPv}
                  onChange={(e) => update({ multiPv: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="hub-section-divider">
              <span>Màu mũi tên &amp; Hiển thị</span>
            </div>

            <div className="hub-field">
              <span className="hub-label">Arrow Colors (PV 1 → PV 5)</span>
              <div className="color-swatches-row">
                {config.arrowColors.map((hex, idx) => (
                  <label
                    key={idx}
                    className="arrow-color-picker"
                    style={{
                      background: '#f7f5ef',
                      borderColor: '#d5d1c5',
                      color: '#242a25',
                    }}
                  >
                    <span>#{idx + 1}</span>
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) => {
                        const copy = [...config.arrowColors] as [
                          string,
                          string,
                          string,
                          string,
                          string,
                        ];
                        copy[idx] = e.target.value;
                        update({ arrowColors: copy });
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="hub-field">
              <label className="hub-label" htmlFor="hub-theme-select">
                <span>Màu bàn cờ (Board Style)</span>
              </label>
              <select
                id="hub-theme-select"
                className="hub-select"
                value={config.boardTheme}
                onChange={(e) => update({ boardTheme: e.target.value as BoardTheme })}
              >
                <option value="classic">Classic Chess.com Green</option>
                <option value="walnut">Grandmaster Walnut Wood</option>
                <option value="slate">Nordic Marble / Slate</option>
                <option value="tournament">FIDE Forest &amp; Ivory</option>
              </select>
            </div>

            <div className="settings-grid">
              <label className="hub-switch-row">
                <span>Hiển thị mũi tên gợi ý (Show Arrows)</span>
                <input
                  type="checkbox"
                  checked={config.showArrows}
                  onChange={(e) => update({ showArrows: e.target.checked })}
                />
              </label>

              <label className="hub-switch-row">
                <span>Hiển thị thanh Eval Bar</span>
                <input
                  type="checkbox"
                  checked={config.showEvalBar}
                  onChange={(e) => update({ showEvalBar: e.target.checked })}
                />
              </label>

              <label className="hub-switch-row">
                <span>Huy hiệu phân loại nước đi (Move Classification)</span>
                <input
                  type="checkbox"
                  checked={config.showBadges}
                  onChange={(e) => update({ showBadges: e.target.checked })}
                />
              </label>

              <label className="hub-switch-row">
                <span>Âm thanh quân cờ</span>
                <input
                  type="checkbox"
                  checked={config.soundEnabled}
                  onChange={(e) => update({ soundEnabled: e.target.checked })}
                />
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                id="hub-reset-btn"
                type="button"
                className="hub-btn-outline"
                onClick={() => {
                  onChangeConfig(DEFAULT_STUDIO_CONFIG);
                  setFeedback('Đã khôi phục toàn bộ cài đặt mặc định.');
                }}
              >
                <RotateCcw size={15} />
                <span>Reset your setting</span>
              </button>

              <button
                id="hub-goto-review-btn"
                type="button"
                className="hub-btn-olive"
                onClick={openStudioTab}
              >
                <Check size={16} />
                <span>Lưu &amp; Mở Game Review</span>
              </button>
            </div>
          </>
        )}

        {section === 'load' && (
          <>
            <h2 className="hub-heading">✦ LOAD CONFIG</h2>
            <p className="hub-subheading">
              Dán chuỗi JSON cấu hình đã lưu của bạn để áp dụng ngay lập tức
            </p>

            <textarea
              id="hub-load-textarea"
              className="hub-textarea"
              placeholder='{\n  "engine": "stockfish-wasm",\n  "depth": 14,\n  "multiPv": 3\n}'
              value={loadDraft}
              onChange={(e) => setLoadDraft(e.target.value)}
            />

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button
                id="hub-load-apply-btn"
                type="button"
                className="hub-btn-olive"
                onClick={() => {
                  try {
                    const parsed = JSON.parse(loadDraft) as Partial<StudioConfig>;
                    onChangeConfig(normalizeConfig({ ...config, ...parsed }));
                    setFeedback('Đã nạp cấu hình JSON thành công!');
                  } catch {
                    setFeedback('Lỗi: Chuỗi JSON không đúng định dạng.');
                  }
                }}
              >
                <Upload size={15} />
                <span>Load Config</span>
              </button>
            </div>
          </>
        )}

        {section === 'export' && (
          <>
            <h2 className="hub-heading">✦ EXPORT CONFIG</h2>
            <p className="hub-subheading">
              Sao chép hoặc tải file JSON cấu hình hiện tại để chia sẻ và sao lưu
            </p>

            <textarea
              id="hub-export-textarea"
              className="hub-textarea"
              readOnly
              value={exportedJson}
            />

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button
                id="hub-copy-json-btn"
                type="button"
                className="hub-btn-olive"
                onClick={() => {
                  void navigator.clipboard?.writeText(exportedJson);
                  setFeedback('Đã sao chép cấu hình JSON vào Clipboard!');
                }}
              >
                <Copy size={15} />
                <span>Copy to Clipboard</span>
              </button>

              <button
                id="hub-download-json-btn"
                type="button"
                className="hub-btn-outline"
                onClick={() => {
                  const blob = new Blob([exportedJson], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'chesshv3-config.json';
                  a.click();
                  URL.revokeObjectURL(url);
                  setFeedback('Đã tải xuống file chesshv3-config.json.');
                }}
              >
                <Download size={15} />
                <span>Export Config (.json)</span>
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
