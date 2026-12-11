import React, { useState } from 'react';
import { PRINCES } from '../data/princes';
import { PrincePortrait } from './Emblems';
import { palaceAudio } from '../engine/audio';

export function PrincesPanel({ state, viewMode = 'visual' }) {
  const [selectedId, setSelectedId] = useState(null);

  const renderDossierContent = (p) => {
    const ps = state.princes[p.id];
    const redCausality = state.memories.filter((m) => m.rumorTo === p.id && m.rumorText);
    const directMemories = state.memories.filter((m) => m.targetId === p.id);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14.5, color: 'var(--text-warm)' }}>
        <div><strong style={{ color: 'var(--text-silk)' }}>身份：</strong>{p.identity}</div>
        <div><strong style={{ color: 'var(--text-silk)' }}>物件细节：</strong>{p.objectDetail}</div>
        <div><strong style={{ color: 'var(--text-silk)' }}>态度：</strong>{p.attitude}</div>
        <div><strong style={{ color: 'var(--text-silk)' }}>野心：</strong>{p.ambition}</div>
        <div><strong style={{ color: 'var(--text-silk)' }}>利益冲突：</strong>{p.alliesHint}</div>
        <div>
          <strong style={{ color: '#f2a79c' }}>软肋：</strong>
          {ps.softSpotKnown ? p.softSpot : '尚未探明（可通过白昼事件、宠旨或夜宴套话解锁）'}
        </div>
        <div>
          <strong style={{ color: 'var(--text-silk)' }}>秘密：</strong>
          {ps.softSpotKnown ? p.secret : '尚未探明'}
        </div>

        {redCausality.length > 0 && (
          <div className="causality-red">
            {redCausality.slice(-3).map((m) => (
              <div key={m.id}>▸ 第{m.night}夜风声：{m.rumorText}</div>
            ))}
          </div>
        )}

        {directMemories.length > 0 && (
          <div style={{ marginTop: 4 }}>
            <strong style={{ color: 'var(--text-silk)' }}>与你过往：</strong>
            {directMemories.map((m) => (
              <div key={m.id} style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                · 第{m.night}夜：{m.summary}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // 画面模式：立绘卡片墙，点开再看文字档案
  if (viewMode === 'visual') {
    const selectedPrince = PRINCES.find((p) => p.id === selectedId) || null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="palace-card" style={{ padding: '10px 12px' }}>
          <div className="section-label" style={{ marginBottom: 2 }}>大胤五皇子 · 立绘名册</div>
          <div style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            轻点任意皇子立绘，翻阅其暗档与风声因果。
          </div>
        </div>

        <div className="prince-wall-grid">
          {PRINCES.map((p) => {
            const ps = state.princes[p.id];
            const isAway = ps.awayUntilNight > state.night;
            const hasRumor = state.memories.some((m) => m.rumorTo === p.id && m.rumorText);

            return (
              <button
                key={p.id}
                className="prince-wall-card"
                onClick={() => {
                  palaceAudio.playClick();
                  setSelectedId(p.id);
                }}
              >
                <PrincePortrait prince={p} size="card" />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <span style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--text-silk)' }}>
                    {p.name}
                  </span>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.rank}</span>
                </div>
                <div className="prince-bars" style={{ marginTop: 0, width: '100%' }}>
                  <div>
                    <div className="mini-bar-label">
                      <span>好感</span>
                      <span>{ps.favor}</span>
                    </div>
                    <div className="mini-bar-track">
                      <div className="mini-bar-fill favor" style={{ width: `${ps.favor}%`, height: '100%' }} />
                    </div>
                  </div>
                  <div>
                    <div className="mini-bar-label">
                      <span>储望</span>
                      <span>{ps.ambition}</span>
                    </div>
                    <div className="mini-bar-track">
                      <div className="mini-bar-fill ambition" style={{ width: `${ps.ambition}%`, height: '100%' }} />
                    </div>
                  </div>
                </div>
                {hasRumor && (
                  <div style={{ fontSize: 11.5, color: '#f2a79c' }}>● 有风声传入</div>
                )}
                {isAway && (
                  <div style={{ fontSize: 11.5, color: '#a8bdd0' }}>离京至第{ps.awayUntilNight}夜</div>
                )}
              </button>
            );
          })}
        </div>

        {selectedPrince && (
          <div className="modal-backdrop" onClick={() => setSelectedId(null)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div>
                  <div className="section-label" style={{ marginBottom: 2 }}>{selectedPrince.title}</div>
                  <div style={{ fontSize: 19, fontWeight: 600 }}>
                    {selectedPrince.rank} · {selectedPrince.name}
                  </div>
                </div>
                <button className="icon-btn" onClick={() => setSelectedId(null)}>关闭</button>
              </div>
              {renderDossierContent(selectedPrince)}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 文字模式：整页档案列表
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="palace-card" style={{ padding: '10px 12px' }}>
        <div className="section-label" style={{ marginBottom: 2 }}>大胤五皇子 · 储位暗涌</div>
        <p className="card-desc" style={{ fontSize: 13.5 }}>
          第七夜钟响时，储望最高者登基。帮一位皇子，往往会得罪他的政敌；红字为他们已听说的风声因果。
        </p>
      </div>

      {PRINCES.map((p) => {
        const ps = state.princes[p.id];
        const isAway = ps.awayUntilNight > state.night;
        const isOpen = selectedId === p.id;
        const redCausality = state.memories.filter((m) => m.rumorTo === p.id && m.rumorText);

        return (
          <div key={p.id} className="palace-card">
            <div className="prince-card">
              <PrincePortrait prince={p} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <div>
                    <span style={{ fontSize: 16.5, fontWeight: 600 }}>
                      {p.rank} · {p.name}
                    </span>
                    <span className="grade-tag grade-gold" style={{ marginLeft: 6 }}>
                      金品
                    </span>
                  </div>
                  {isAway && (
                    <span style={{ fontSize: 11.5, color: '#b8c8d8' }}>
                      离京至第{ps.awayUntilNight}夜
                    </span>
                  )}
                </div>

                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>{p.title}</div>
                <div className="prince-bars">
                  <div>
                    <div className="mini-bar-label">
                      <span>好感</span>
                      <span>{ps.favor}</span>
                    </div>
                    <div className="mini-bar-track">
                      <div className="mini-bar-fill favor" style={{ width: `${ps.favor}%`, height: '100%' }} />
                    </div>
                  </div>
                  <div>
                    <div className="mini-bar-label">
                      <span>储望</span>
                      <span>{ps.ambition}</span>
                    </div>
                    <div className="mini-bar-track">
                      <div className="mini-bar-fill ambition" style={{ width: `${ps.ambition}%`, height: '100%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {redCausality.length > 0 && (
              <div className="causality-red">
                {redCausality.slice(-2).map((m) => (
                  <div key={m.id}>▸ 第{m.night}夜因果：{m.rumorText}</div>
                ))}
              </div>
            )}

            <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, color: ps.softSpotKnown ? '#f2a79c' : 'var(--text-muted)' }}>
                {ps.softSpotKnown ? `● 已握软肋：${p.softSpotShort}` : '○ 软肋与秘密尚未探明'}
              </span>
              <button className="icon-btn" onClick={() => setSelectedId(isOpen ? null : p.id)}>
                {isOpen ? '收起密档' : '展开密档'}
              </button>
            </div>

            {isOpen && (
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-hairline)' }}>
                {renderDossierContent(p)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
