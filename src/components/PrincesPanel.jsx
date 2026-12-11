import React, { useState } from 'react';
import { PRINCES } from '../data/princes';
import { PrincePortrait } from './Emblems';

export function PrincesPanel({ state }) {
  const [expandedId, setExpandedId] = useState(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="palace-card" style={{ padding: '10px 12px' }}>
        <div className="section-label" style={{ marginBottom: 2 }}>大胤五皇子 · 储位暗涌</div>
        <p className="card-desc" style={{ fontSize: 12.5 }}>
          第七夜钟响时，储望最高者登基。帮一位皇子，往往会得罪他的政敌；红字为他们已听说的风声因果。
        </p>
      </div>

      {PRINCES.map((p) => {
        const ps = state.princes[p.id];
        const isAway = ps.awayUntilNight > state.night;
        const isOpen = expandedId === p.id;
        // 收集与该皇子直接相关或传话给他的记忆
        const redCausality = state.memories.filter(
          (m) => m.rumorTo === p.id && m.rumorText
        );
        const directMemories = state.memories.filter((m) => m.targetId === p.id);

        return (
          <div key={p.id} className="palace-card">
            <div className="prince-card">
              <PrincePortrait prince={p} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <div>
                    <span style={{ fontSize: 16, fontWeight: 600 }}>
                      {p.rank} · {p.name}
                    </span>
                    <span className="grade-tag grade-gold" style={{ marginLeft: 6 }}>
                      金品
                    </span>
                  </div>
                  {isAway && (
                    <span
                      style={{
                        fontSize: 11,
                        padding: '1px 6px',
                        borderRadius: 2,
                        background: 'rgba(83,102,119,0.28)',
                        color: '#b8c8d8',
                      }}
                    >
                      离京至第{ps.awayUntilNight}夜
                    </span>
                  )}
                </div>

                <div style={{ fontSize: 12, color: 'var(--amber)', marginTop: 2 }}>{p.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                  {p.objectDetail}
                </div>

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

            {/* 红字因果提示（世界记忆与传话失真网络） */}
            {redCausality.length > 0 && (
              <div className="causality-red">
                {redCausality.slice(-2).map((m) => (
                  <div key={m.id}>
                    ▸ 第{m.night}夜因果：{m.rumorText}
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, color: ps.softSpotKnown ? '#e68a7d' : 'var(--text-muted)' }}>
                {ps.softSpotKnown ? `● 已握软肋：${p.softSpotShort}` : '○ 软肋尚未探明'}
              </span>
              <button
                className="icon-btn"
                onClick={() => setExpandedId(isOpen ? null : p.id)}
              >
                {isOpen ? '收起密档' : '展开密档'}
              </button>
            </div>

            {isOpen && (
              <div
                style={{
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-hairline)',
                  fontSize: 12.5,
                  color: 'var(--text-warm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div><strong style={{ color: 'var(--text-silk)' }}>身份：</strong>{p.identity}</div>
                <div><strong style={{ color: 'var(--text-silk)' }}>态度：</strong>{p.attitude}</div>
                <div><strong style={{ color: 'var(--text-silk)' }}>野心：</strong>{p.ambition}</div>
                <div><strong style={{ color: 'var(--text-silk)' }}>利益冲突：</strong>{p.alliesHint}</div>
                <div>
                  <strong style={{ color: '#e68a7d' }}>软肋：</strong>
                  {ps.softSpotKnown ? p.softSpot : '（需在白昼事件或宠旨私谈中探听，或凭前世记忆知晓）'}
                </div>
                {directMemories.length > 0 && (
                  <div style={{ marginTop: 4 }}>
                    <strong style={{ color: 'var(--amber)' }}>与你过往：</strong>
                    {directMemories.map((m) => (
                      <div key={m.id} style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        · 第{m.night}夜：{m.summary}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
