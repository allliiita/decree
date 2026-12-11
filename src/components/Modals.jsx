import React, { useState } from 'react';
import { PRINCES } from '../data/princes';
import { ENDINGS } from '../data/endings';
import { DECREE_DECK_TEMPLATES } from '../data/decrees';
import { STAT_META } from '../engine/gameState';
import { loadAiConfig, saveAiConfig } from '../engine/judge';
import { palaceAudio } from '../engine/audio';

// 综合设置弹窗（画面/文字模式切换、听书/掌印难度、声效与落笔声、OpenAI/DeepSeek 裁判）
export function SettingsModal({
  viewMode,
  onChangeViewMode,
  difficulty,
  onChangeDifficulty,
  muted,
  onToggleMute,
  onClose,
}) {
  const [typeSfx, setTypeSfx] = useState(() => palaceAudio.isTypeSfxEnabled());
  const [aiCfg, setAiCfg] = useState(loadAiConfig);
  const [showAi, setShowAi] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSaveAi = (e) => {
    e.preventDefault();
    saveAiConfig(aiCfg);
    setSaved(true);
    setTimeout(() => setSaved(false), 1200);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div className="section-label" style={{ marginBottom: 0 }}>宫闱设置</div>
          <button className="icon-btn" onClick={onClose}>关闭</button>
        </div>

        {/* 1. 画面 / 文字模式 */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13.5, color: 'var(--text-silk)', marginBottom: 6 }}>呈现方式</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              className={`btn ${viewMode === 'visual' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onChangeViewMode('visual')}
            >
              画面模式（默认）
            </button>
            <button
              className={`btn ${viewMode === 'text' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onChangeViewMode('text')}
            >
              文字模式
            </button>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            画面模式按节拍打字机呈现、配场景插画与立绘；文字模式整段快速阅读。
          </div>
        </div>

        {/* 2. 难度切换：听书 / 掌印 */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13.5, color: 'var(--text-silk)', marginBottom: 6 }}>游玩难度</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              className={`btn ${difficulty === 'story' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onChangeDifficulty('story')}
            >
              听书（轻松）
            </button>
            <button
              className={`btn ${difficulty === 'seal' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onChangeDifficulty('seal')}
            >
              掌印（完整）
            </button>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            {difficulty === 'story'
              ? '听书：首次触及 0/100 给予挽回机会，失望上限 4 道，附极淡倾向提示。'
              : '掌印：严守完整规则，无提示，可触发隐藏秘结局《深宫女相》。'}
          </div>
        </div>

        {/* 3. 声效与落笔声 */}
        <div style={{ marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14 }}>
            <span>环境音与宫廷音效</span>
            <button className="icon-btn" onClick={onToggleMute}>
              {muted ? '已静音（点此开启）' : '已开启'}
            </button>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14 }}>
            <span>打字机极轻落笔声（默认关闭）</span>
            <input
              type="checkbox"
              checked={typeSfx}
              onChange={(e) => {
                setTypeSfx(e.target.checked);
                palaceAudio.setTypeSfxEnabled(e.target.checked);
              }}
            />
          </label>
        </div>

        <div className="divider-line" />

        {/* 4. 外部 AI 裁判配置折叠区 */}
        <div>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ justifyContent: 'space-between', fontSize: 13.5 }}
            onClick={() => setShowAi((v) => !v)}
          >
            <span>OpenAI / DeepSeek 兼容裁判配置</span>
            <span>{showAi ? '收起 ▲' : '展开 ▼'}</span>
          </button>

          {showAi && (
            <form onSubmit={handleSaveAi} style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                <input
                  type="checkbox"
                  checked={aiCfg.enabled}
                  onChange={(e) => setAiCfg({ ...aiCfg, enabled: e.target.checked })}
                />
                启用外部 AI 裁判（接口失败自动回退本地）
              </label>
              <input
                className="text-input"
                value={aiCfg.baseUrl}
                onChange={(e) => setAiCfg({ ...aiCfg, baseUrl: e.target.value })}
                placeholder="Base URL (如 https://api.deepseek.com/v1)"
              />
              <input
                type="password"
                className="text-input"
                value={aiCfg.apiKey}
                onChange={(e) => setAiCfg({ ...aiCfg, apiKey: e.target.value })}
                placeholder="API Key (仅存本地浏览器)"
              />
              <input
                className="text-input"
                value={aiCfg.model}
                onChange={(e) => setAiCfg({ ...aiCfg, model: e.target.value })}
                placeholder="Model (如 deepseek-chat)"
              />
              <button type="submit" className="btn btn-amber btn-sm">
                {saved ? '已保存配置' : '保存裁判配置'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// 开发者调试面板（保持原有完整能力不变）
export function DevPanelModal({ state, onPatchState, onUnlockAllEndings, onTriggerEnding, onClose }) {
  const [targetNight, setTargetNight] = useState(state.night);
  const [targetPhase, setTargetPhase] = useState(state.phase === 'ending' ? 'day' : state.phase);
  const [selectedEndingId, setSelectedEndingId] = useState(ENDINGS[0].id);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="section-label" style={{ marginBottom: 0 }}>开发者调试面板</div>
          <button className="icon-btn" onClick={onClose}>关闭</button>
        </div>

        <div className="divider-line" />

        {/* 1. 跳转夜数与阶段 */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12.5, color: 'var(--amber)', marginBottom: 6 }}>跳转夜数与阶段</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <select
              className="text-input"
              value={targetNight}
              onChange={(e) => setTargetNight(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>第 {n} 夜</option>
              ))}
            </select>
            <select
              className="text-input"
              value={targetPhase}
              onChange={(e) => setTargetPhase(e.target.value)}
            >
              <option value="dusk">黄昏（拆懿旨）</option>
              <option value="day">白昼（行动）</option>
              <option value="banquet">夜宴（对峙）</option>
            </select>
            <button
              className="btn btn-amber btn-sm"
              onClick={() => {
                onPatchState((draft) => {
                  draft.prologueDone = true;
                  draft.night = targetNight;
                  draft.phase = targetPhase;
                  draft.actionsLeft = 2;
                  draft.banquet = null;
                  draft.dawnSummary = null;
                  draft.ending = null;
                  if (targetNight === 3) draft.crisisResolved = false;
                  if (targetPhase === 'dusk' && !draft.pendingDecree) {
                    const tpl = DECREE_DECK_TEMPLATES[0];
                    draft.pendingDecree = {
                      ...tpl,
                      uid: `dev_${Date.now()}`,
                      issuedNight: targetNight,
                      dueNight: Math.min(7, targetNight + 1),
                    };
                    draft.duskUnsealed = false;
                  }
                });
                onClose();
              }}
            >
              跳转
            </button>
          </div>
        </div>

        {/* 2. 四维数值与失望 */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12.5, color: 'var(--amber)', marginBottom: 6 }}>修改玩家四维与太后失望</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {STAT_META.map((s) => (
              <label key={s.key} style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span>{s.label}: {state.stats[s.key]}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.stats[s.key]}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    onPatchState((draft) => {
                      draft.stats[s.key] = v;
                    });
                  }}
                />
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 12 }}>
            <span>太后失望：{state.disappointments}</span>
            <button
              className="icon-btn"
              onClick={() =>
                onPatchState((draft) => {
                  draft.disappointments = Math.max(0, draft.disappointments - 1);
                })
              }
            >
              -1
            </button>
            <button
              className="icon-btn"
              onClick={() =>
                onPatchState((draft) => {
                  draft.disappointments = Math.min(4, draft.disappointments + 1);
                })
              }
            >
              +1
            </button>
            <button
              className="icon-btn"
              onClick={() =>
                onPatchState((draft) => {
                  draft.actionsLeft = 5;
                })
              }
            >
              行动补至5
            </button>
          </div>
        </div>

        {/* 3. 五皇子数值与软肋 */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12.5, color: 'var(--amber)', marginBottom: 6 }}>五皇子好感 / 储望 / 软肋</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {PRINCES.map((p) => {
              const ps = state.princes[p.id];
              return (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                    fontSize: 12,
                    padding: '4px 6px',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: 3,
                  }}
                >
                  <span style={{ width: 64 }}>{p.name}</span>
                  <span>好感</span>
                  <input
                    type="number"
                    className="text-input"
                    style={{ width: 52, padding: '2px 4px', fontSize: 12 }}
                    value={ps.favor}
                    onChange={(e) => {
                      const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                      onPatchState((draft) => {
                        draft.princes[p.id].favor = v;
                      });
                    }}
                  />
                  <span>储望</span>
                  <input
                    type="number"
                    className="text-input"
                    style={{ width: 52, padding: '2px 4px', fontSize: 12 }}
                    value={ps.ambition}
                    onChange={(e) => {
                      const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                      onPatchState((draft) => {
                        draft.princes[p.id].ambition = v;
                      });
                    }}
                  />
                  <button
                    className="icon-btn"
                    onClick={() =>
                      onPatchState((draft) => {
                        draft.princes[p.id].softSpotKnown = !draft.princes[p.id].softSpotKnown;
                      })
                    }
                  >
                    {ps.softSpotKnown ? '软肋✓' : '知软肋'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. 直接测试结局与图鉴 */}
        <div>
          <div style={{ fontSize: 12.5, color: 'var(--amber)', marginBottom: 6 }}>结局与图鉴测试</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <select
              className="text-input"
              value={selectedEndingId}
              onChange={(e) => setSelectedEndingId(e.target.value)}
            >
              {ENDINGS.map((e) => (
                <option key={e.id} value={e.id}>{e.title} ({e.category})</option>
              ))}
            </select>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                onTriggerEnding(selectedEndingId);
                onClose();
              }}
            >
              触发结局
            </button>
          </div>
          <button
            className="btn btn-ghost"
            style={{ marginTop: 8, fontSize: 12 }}
            onClick={() => {
              onUnlockAllEndings();
              onClose();
            }}
          >
            一键解锁全部 10 个结局与前世记忆
          </button>
        </div>
      </div>
    </div>
  );
}
