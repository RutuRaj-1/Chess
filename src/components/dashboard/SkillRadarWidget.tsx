// SkillRadarWidget — Phase 5 Module B
// Renders the 7-axis SVG Player Skill Radar, confidence badges, strongest/weakest callouts,
// per-domain metric cards, and explainable learning recommendations.

import React from 'react';
import {
  Activity,
  ArrowRight,
  Compass,
  Info,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  EvidenceConfidence,
  LearningRecommendation,
  PlayerSkillRadarSnapshot,
  SkillDomainMetric,
} from '../../types/skills';
import { ActiveTab } from '../layout/Sidebar';

interface SkillRadarWidgetProps {
  radar: PlayerSkillRadarSnapshot;
  recommendations: LearningRecommendation[];
  onNavigate: (tab: ActiveTab) => void;
}

const CONFIDENCE_STYLE: Record<EvidenceConfidence, { badge: string; text: string }> = {
  insufficient: {
    badge: 'bg-gray-800 text-gray-400 border-gray-700',
    text: 'No data yet',
  },
  low: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    text: 'Low evidence',
  },
  moderate: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    text: 'Moderate evidence',
  },
  high: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    text: 'High confidence',
  },
};

function polarToCartesian(cx: number, cy: number, radius: number, angleRad: number) {
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

export const SkillRadarWidget: React.FC<SkillRadarWidgetProps> = ({
  radar,
  recommendations,
  onNavigate,
}) => {
  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 104;
  const domains = radar.domains;
  const count = domains.length;

  const axisAngles = domains.map(
    (_, idx) => -Math.PI / 2 + (idx * 2 * Math.PI) / count
  );

  const ringLevels = [25, 50, 75, 100];

  const dataPoints = domains.map((d, idx) => {
    const r = ((d.attempts > 0 ? Math.max(8, d.masteryScore) : 0) / 100) * maxR;
    return polarToCartesian(cx, cy, r, axisAngles[idx]);
  });

  const dataPath =
    radar.totalRecordedAttempts > 0
      ? dataPoints
          .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
          .join(' ') + ' Z'
      : '';

  return (
    <div
      data-testid="skill-radar-widget"
      className="rounded-2xl bg-atlas-card border border-atlas-border p-6 space-y-6 shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-atlas-border/70">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-atlas-gold uppercase tracking-wider mb-1">
            <Activity className="w-4 h-4" />
            <span>Player Skill Intelligence Radar</span>
          </div>
          <h2 className="font-serif text-xl font-bold text-atlas-ivory">
            7-Domain Chess Mastery Profile
          </h2>
          <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-atlas-goldDim shrink-0" />
            <span>{radar.disclaimer}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-4 py-2 rounded-xl bg-atlas-panel border border-atlas-border text-right">
            <div className="text-[10px] font-mono uppercase text-gray-400">Overall Index</div>
            <div className="font-mono text-xl font-bold text-atlas-gold">
              {radar.totalRecordedAttempts > 0 ? `${radar.overallMastery}/100` : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Radar Chart + Callouts + Explainable Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* SVG Heptagon Radar (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center bg-atlas-panel/40 rounded-xl border border-atlas-border/70 p-4">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[320px] h-auto select-none"
            role="img"
            aria-label="Seven-domain chess skill radar chart"
          >
            {/* Concentric 25/50/75/100 polygon rings */}
            {ringLevels.map((lvl) => {
              const r = (lvl / 100) * maxR;
              const ringPath =
                axisAngles
                  .map((ang, i) => {
                    const p = polarToCartesian(cx, cy, r, ang);
                    return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
                  })
                  .join(' ') + ' Z';
              return (
                <path
                  key={lvl}
                  d={ringPath}
                  fill="none"
                  stroke="#334155"
                  strokeDasharray={lvl === 100 ? undefined : '3 3'}
                  strokeWidth={lvl === 100 ? 1.2 : 0.8}
                />
              );
            })}

            {/* Axis spokes & domain labels */}
            {domains.map((dom, idx) => {
              const end = polarToCartesian(cx, cy, maxR, axisAngles[idx]);
              const labelPos = polarToCartesian(cx, cy, maxR + 24, axisAngles[idx]);
              return (
                <g key={dom.domain}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={end.x}
                    y2={end.y}
                    stroke="#334155"
                    strokeWidth={0.9}
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#f1ebe1"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="monospace"
                  >
                    {dom.label}
                  </text>
                </g>
              );
            })}

            {/* Player mastery polygon */}
            {dataPath && (
              <>
                <path
                  d={dataPath}
                  fill="#e2b857"
                  fillOpacity={0.22}
                  stroke="#e2b857"
                  strokeWidth={2}
                />
                {dataPoints.map((pt, idx) => (
                  <circle
                    key={domains[idx].domain}
                    cx={pt.x}
                    cy={pt.y}
                    r={4}
                    fill={domains[idx].attempts > 0 ? '#2dd4bf' : '#475569'}
                    stroke="#0b0d11"
                    strokeWidth={1.5}
                  />
                ))}
              </>
            )}
          </svg>

          {radar.totalRecordedAttempts === 0 && (
            <p className="text-[11px] text-gray-400 text-center mt-1">
              Complete drills, sparring games, or PGN reviews to calibrate your radar polygon.
            </p>
          )}
        </div>

        {/* Highlights & Personalised Recommendations (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Strongest vs Priority Weakest Callouts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-atlas-panel border border-emerald-500/30 space-y-1">
              <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Strongest Evidenced Skill</span>
              </div>
              <div className="font-serif text-base font-bold text-atlas-ivory">
                {radar.strongestDomain
                  ? `${radar.strongestDomain.label} (${radar.strongestDomain.masteryScore}/100)`
                  : 'Gathering evidence...'}
              </div>
              <div className="text-[11px] text-gray-400">
                {radar.strongestDomain
                  ? radar.strongestDomain.evidenceSummary
                  : 'Requires at least 2 attempts in a domain.'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-atlas-panel border border-amber-500/30 space-y-1">
              <div className="text-[11px] font-mono text-amber-400 flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Focus Area (Evidenced)</span>
              </div>
              <div className="font-serif text-base font-bold text-atlas-ivory">
                {radar.weakestEvidencedDomain
                  ? `${radar.weakestEvidencedDomain.label} (${radar.weakestEvidencedDomain.masteryScore}/100)`
                  : 'Gathering evidence...'}
              </div>
              <div className="text-[11px] text-gray-400">
                {radar.weakestEvidencedDomain
                  ? radar.weakestEvidencedDomain.evidenceSummary
                  : 'Complete exercises across 2+ realms for comparison.'}
              </div>
            </div>
          </div>

          {/* Explainable Recommendations */}
          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-atlas-gold" />
              <span>Recommended Training Plan (Data-Backed)</span>
            </div>

            <div className="space-y-2">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3 rounded-xl bg-atlas-panel/80 border border-atlas-border flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded border ${
                          rec.priority === 'high'
                            ? 'bg-red-500/15 border-red-500/30 text-red-300'
                            : rec.priority === 'medium'
                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                            : 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                        }`}
                      >
                        {rec.priority}
                      </span>
                      <span className="text-xs font-bold text-atlas-ivory truncate">
                        {rec.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300 leading-snug">{rec.rationale}</p>
                    <p className="text-[10px] font-mono text-gray-500">
                      Source: {rec.evidenceSource}
                    </p>
                  </div>

                  <button
                    onClick={() => onNavigate(rec.targetTab)}
                    className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-atlas-gold/15 border border-atlas-gold/40 text-atlas-gold text-[11px] font-semibold hover:bg-atlas-gold/25 transition"
                  >
                    <span>{rec.actionLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Seven Domain Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3 pt-2">
        {domains.map((dom: SkillDomainMetric) => {
          const conf = CONFIDENCE_STYLE[dom.confidence];
          return (
            <div
              key={dom.domain}
              className="p-3 rounded-xl bg-atlas-panel/60 border border-atlas-border flex flex-col justify-between space-y-2"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-xs font-bold text-atlas-ivory">{dom.label}</span>
                  <span className="font-mono text-xs font-bold text-atlas-gold">
                    {dom.attempts > 0 ? dom.masteryScore : '—'}
                  </span>
                </div>
                <span className={`inline-block text-[9px] font-mono px-1.5 py-0.2 rounded border ${conf.badge}`}>
                  {conf.text} ({dom.attempts})
                </span>
                <p className="text-[10px] text-gray-400 leading-snug line-clamp-2">
                  {dom.evidenceSummary}
                </p>
              </div>

              <button
                onClick={() => onNavigate(dom.suggestedAction.targetTab)}
                className="w-full py-1.5 rounded-lg bg-atlas-card border border-atlas-border text-[10px] font-semibold text-gray-300 hover:text-atlas-gold hover:border-atlas-gold/40 transition flex items-center justify-center gap-1"
              >
                <Target className="w-3 h-3" />
                <span>{dom.suggestedAction.label}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
