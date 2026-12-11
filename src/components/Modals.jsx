import React, { useState } from 'react';
import { PRINCES } from '../data/princes';
import { ENDINGS } from '../data/endings';
import { DECREE_DECK_TEMPLATES } from '../data/decrees';
import { STAT_META } from '../engine/gameState';
import { loadAiConfig, saveAiConfig } from '../engine/judge';

// OpenAI / DeepSeek 兼容裁判接口配置弹窗
export function AiConfigModal({ onClose }) {
  const [cfg, setCfg] = useState(loadAiConfig);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    saveAiConfig(cfg);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 650);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="section-label">夜宴自由输入裁判 · 接口配置</div>
        <h3 className="card-title" style={{ fontSize: 17 }}>
          OpenAI / DeepSeek 兼容裁判
        </h3>
        <p className="card-desc" style={{ fontSize: 12.5, marginBottom: 12 }}>
          不填写也能使用内置本地规则裁判完整通关。开启后，夜宴自由输入将由兼容接口判断意图并生成即兴对白；所有数值变动仍由本地规则引擎严格锁限，AI 无法改规则或新增结局。
        </p>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={cfg.enabled}
              onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })}
            />
            启用外部 AI 裁判（接口失败时自动回退本地）
          </label>

          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
              Base URL（如 https://api.deepseek.com/v1 或 https://api.openai.com/v1）
            </div>
            <input
              className="text-input"
              style={{ width: '100%' }}
              value={cfg.baseUrl}
              onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value })}
              placeholder="https://api.deepseek.com/v1"
            />
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>API Key（仅存于本机浏览器 localStorage）</div>
            <input
              type="password"
              className="text-input"
              style={{ width: '100%' }}
              value={cfg.apiKey}
              onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })}
              placeholder="sk-..."
            />
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Model 名称</div>
            <input
              className="text-input"
              style={{ width: '100%' }}
              value={cfg.model}
              onChange={(e) => setCfg({ ...cfg, model: e.target.value })}
              placeholder="deepseek-chat / gpt-4o-mini"
            />
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <button type="submit" className="btn btn-primary">
              {saved ? '已保存' : '保存配置'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              关闭
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// 开发者调试面板：跳转任意一夜、修改四维与皇子数值、触发结局、解锁全部图鉴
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
                  draft.night = targetNight;
                  draft.phase = targetPhase;
                  draft.actionsLeft = 2;
                  draft.banquet = null;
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
            <span>太后失望：{state.disappointments} / 3</span>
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
                  draft.disappointments = Math.min(3, draft.disappointments + 1);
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
