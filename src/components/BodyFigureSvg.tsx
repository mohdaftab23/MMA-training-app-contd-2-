import React from 'react';
import type { JointKey, Pose, Pt } from '../lib/exerciseVisuals';

interface BodyFigureSvgProps {
  pose: Pose;
  ariaLabel: string;
  className?: string;
  tone?: 'normal' | 'correct' | 'incorrect';
  showGuides?: boolean;
}

/**
 * Generates a closed tapered athletic segment polygon between two joints.
 * Creates realistic muscle silhouette instead of uniform thin sticks.
 */
function taperedSegment(a: Pt, b: Pt, widthA: number, widthB: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const rA = widthA / 2;
  const rB = widthB / 2;
  const p1 = `${(a.x + nx * rA).toFixed(1)},${(a.y + ny * rA).toFixed(1)}`;
  const p2 = `${(b.x + nx * rB).toFixed(1)},${(b.y + ny * rB).toFixed(1)}`;
  const p3 = `${(b.x - nx * rB).toFixed(1)},${(b.y - ny * rB).toFixed(1)}`;
  const p4 = `${(a.x - nx * rA).toFixed(1)},${(a.y - ny * rA).toFixed(1)}`;
  return `${p1} ${p2} ${p3} ${p4}`;
}

function getJointPoint(pose: Pose, key: JointKey): Pt {
  return pose[key];
}

export const BodyFigureSvg: React.FC<BodyFigureSvgProps> = ({
  pose,
  ariaLabel,
  className = 'w-full h-64 sm:h-72 block',
  tone = 'normal',
  showGuides = true,
}) => {
  const markerId = React.useId().replace(/:/g, '');
  const isFront = pose.view === 'front';

  // Color system matching FightLab light athletic studio palette
  const skinFront = '#F3C7A9';
  const skinBack = '#DCA686';
  const topFront = tone === 'incorrect' ? '#64748B' : '#1E293B';
  const topBack = tone === 'incorrect' ? '#475569' : '#0F172A';
  const shortsColor = tone === 'incorrect' ? '#475569' : '#334155';
  const shoeFront = '#0F172A';
  const shoeBack = '#475569';
  const wrapAccent = tone === 'incorrect' ? '#B91C1C' : tone === 'correct' ? '#047857' : '#D9381E';
  const wrapBack = tone === 'incorrect' ? '#7F1D1D' : '#64748B';

  // Head angle slightly aligned with neck->head vector
  const headDx = pose.head.x - pose.neck.x;
  const headDy = pose.head.y - pose.neck.y;
  const headAngle = (Math.atan2(headDy, headDx) * 180) / Math.PI + 90;

  // Center of mass shadow directly beneath torso/hip
  const shadowX = (pose.hip.x + pose.fL.x + pose.fR.x) / 3;
  const shadowWidth = isFront ? 44 : 58;

  // Skipping rope arc
  const ropeArcY =
    pose.ropePhase !== undefined
      ? 110 + Math.sin(pose.ropePhase * Math.PI * 2 + Math.PI / 2) * 84
      : 0;

  // Torso polygon: broader at shoulders, narrower at hips
  const torsoPoly = isFront
    ? `${(pose.sL.x - 4).toFixed(1)},${(pose.sL.y - 2).toFixed(1)} ${(pose.sR.x + 4).toFixed(1)},${(pose.sR.y - 2).toFixed(1)} ${(pose.hip.x + 15).toFixed(1)},${(pose.hip.y - 4).toFixed(1)} ${(pose.hip.x - 15).toFixed(1)},${(pose.hip.y - 4).toFixed(1)}`
    : taperedSegment(pose.neck, pose.hip, 24, 19);

  // Pelvis / Shorts block
  const pelvisX = pose.hip.x;
  const pelvisY = pose.hip.y;

  // Shoe orientation helper
  const renderShoe = (ankle: Pt, color: string, facingFront: boolean) => {
    if (facingFront) {
      return (
        <g>
          <ellipse cx={ankle.x} cy={ankle.y - 2} rx="8.5" ry="4.5" fill={color} />
          <rect x={ankle.x - 7.5} y={ankle.y - 1.5} width="15" height="3" rx="1.5" fill="#E2E8F0" opacity="0.8" />
        </g>
      );
    }
    return (
      <g>
        <path
          d={`M ${ankle.x - 6} ${ankle.y - 6} L ${ankle.x + 4} ${ankle.y - 6} L ${ankle.x + 14} ${ankle.y - 1} Q ${ankle.x + 15} ${ankle.y + 1.5} ${ankle.x + 11} ${ankle.y + 2} L ${ankle.x - 6} ${ankle.y + 2} Q ${ankle.x - 8} ${ankle.y + 1} ${ankle.x - 7} ${ankle.y - 3} Z`}
          fill={color}
        />
        <line x1={ankle.x - 6} y1={ankle.y + 1} x2={ankle.x + 11} y2={ankle.y + 1} stroke="#E2E8F0" strokeWidth="1.5" />
      </g>
    );
  };

  // Hand / fist / palm renderer
  const renderHand = (pt: Pt, fill: string, mode: 'fist' | 'palm' = 'palm') => {
    if (mode === 'fist') {
      return (
        <g>
          <circle cx={pt.x} cy={pt.y} r="6.8" fill={fill} />
          <path
            d={`M ${pt.x - 4} ${pt.y - 2} Q ${pt.x} ${pt.y - 4.5} ${pt.x + 4} ${pt.y - 2}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            opacity="0.55"
          />
        </g>
      );
    }
    return (
      <g>
        <ellipse cx={pt.x} cy={pt.y} rx="6.2" ry="4.5" fill={fill} />
        <ellipse cx={pt.x + (isFront ? 0 : 2)} cy={pt.y + 0.5} rx="3.2" ry="2" fill="#FFFFFF" opacity="0.22" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 340 226"
      className={className}
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <marker
          id={`arrow-${markerId}`}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill={wrapAccent} />
        </marker>
        <marker
          id={`arrow-bad-${markerId}`}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626" />
        </marker>
      </defs>

      {/* Studio subtle background grid */}
      <line x1="20" y1="62" x2="320" y2="62" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 5" />
      <line x1="20" y1="126" x2="320" y2="126" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 5" />
      <line x1="170" y1="16" x2="170" y2="192" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 5" />

      {/* Optional environment prop: wall or incline box */}
      {pose.prop === 'wall' && (
        <g>
          <rect x={pose.hL.x > 210 ? 242 : 122} y="24" width="14" height="170" rx="2" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1" />
          <line x1={pose.hL.x > 210 ? 242 : 136} y1="24" x2={pose.hL.x > 210 ? 242 : 136} y2="194" stroke="#64748B" strokeWidth="1.5" />
        </g>
      )}
      {pose.prop === 'incline-box' && (
        <g>
          <rect x="210" y="144" width="58" height="48" rx="3" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1" />
          <rect x="206" y="144" width="66" height="8" rx="2" fill="#94A3B8" />
        </g>
      )}

      {/* Ground mat & floor */}
      <rect x="28" y="192" width="284" height="6" rx="3" fill="#CBD5E1" />
      <line x1="16" y1="198" x2="324" y2="198" stroke="#94A3B8" strokeWidth="1" />

      {/* Ground shadow ellipse */}
      <ellipse cx={shadowX} cy="194" rx={shadowWidth} ry="4" fill="#94A3B8" opacity="0.28" />

      {/* Skipping rope */}
      {pose.ropePhase !== undefined && (
        <path
          d={`M ${pose.hL.x} ${pose.hL.y} Q 170 ${ropeArcY} ${pose.hR.x} ${pose.hR.y}`}
          fill="none"
          stroke={wrapAccent}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.88"
        />
      )}

      {/* ========= BACK LIMBS (muted tone for depth separation) ========= */}
      {!isFront && (
        <g>
          {/* Back thigh + calf */}
          <polygon points={taperedSegment(pose.hip, pose.kR, 15, 11)} fill={shortsColor} opacity="0.86" />
          <circle cx={pose.kR.x} cy={pose.kR.y} r="5.5" fill={skinBack} />
          <polygon points={taperedSegment(pose.kR, pose.fR, 10.5, 6.5)} fill={skinBack} />
          {renderShoe(pose.fR, shoeBack, false)}

          {/* Back upper arm + forearm */}
          <polygon points={taperedSegment(pose.sR, pose.eR, 11.5, 8.5)} fill={skinBack} />
          <circle cx={pose.eR.x} cy={pose.eR.y} r="4.3" fill={skinBack} />
          <polygon points={taperedSegment(pose.eR, pose.hR, 8.5, 6.5)} fill={skinBack} />
          {renderHand(pose.hR, wrapBack, pose.handMode)}
        </g>
      )}

      {/* Front view draws both legs behind pelvis seam */}
      {isFront && (
        <g>
          {/* Left leg */}
          <polygon points={taperedSegment({ x: pose.hip.x - 10, y: pose.hip.y }, pose.kL, 15, 11)} fill={shortsColor} />
          <circle cx={pose.kL.x} cy={pose.kL.y} r="5.5" fill={skinFront} />
          <polygon points={taperedSegment(pose.kL, pose.fL, 10.5, 6.5)} fill={skinFront} />
          {renderShoe(pose.fL, shoeFront, true)}

          {/* Right leg */}
          <polygon points={taperedSegment({ x: pose.hip.x + 10, y: pose.hip.y }, pose.kR, 15, 11)} fill={shortsColor} />
          <circle cx={pose.kR.x} cy={pose.kR.y} r="5.5" fill={skinFront} />
          <polygon points={taperedSegment(pose.kR, pose.fR, 10.5, 6.5)} fill={skinFront} />
          {renderShoe(pose.fR, shoeFront, true)}
        </g>
      )}

      {/* ========= TORSO, PELVIS & HEAD ========= */}
      {/* Neck */}
      <polygon points={taperedSegment(pose.head, pose.neck, 9.5, 10.5)} fill={skinFront} />

      {/* Pelvis / athletic shorts waist */}
      <ellipse cx={pelvisX} cy={pelvisY} rx={isFront ? 17 : 12.5} ry={9.5} fill={shortsColor} />

      {/* Torso athletic shirt */}
      <polygon points={torsoPoly} fill={topFront} stroke={topBack} strokeWidth="0.6" strokeLinejoin="round" />
      {/* Subtle athletic seam / orientation indicator */}
      {isFront ? (
        <line
          x1={pose.neck.x}
          y1={pose.neck.y + 8}
          x2={pose.hip.x}
          y2={pose.hip.y - 6}
          stroke="#475569"
          strokeWidth="1.2"
          opacity="0.5"
        />
      ) : (
        <line
          x1={lerpCoord(pose.neck.x, pose.hip.x, 0.25) + 4}
          y1={lerpCoord(pose.neck.y, pose.hip.y, 0.25)}
          x2={lerpCoord(pose.neck.x, pose.hip.x, 0.78) + 3}
          y2={lerpCoord(pose.neck.y, pose.hip.y, 0.78)}
          stroke="#FFFFFF"
          strokeWidth="1.2"
          opacity="0.16"
        />
      )}

      {/* Head with subtle facial silhouette */}
      <g transform={`rotate(${isFront ? 0 : Math.max(-22, Math.min(22, headAngle * 0.25))} ${pose.head.x} ${pose.head.y})`}>
        <ellipse cx={pose.head.x} cy={pose.head.y} rx={isFront ? 11.5 : 11} ry="13" fill={skinFront} stroke="#C99778" strokeWidth="0.7" />
        {/* Hair cap for natural proportion */}
        <path
          d={
            isFront
              ? `M ${pose.head.x - 11} ${pose.head.y - 2} A 11.2 11.2 0 0 1 ${pose.head.x + 11} ${pose.head.y - 2} Q ${pose.head.x} ${pose.head.y - 10} ${pose.head.x - 11} ${pose.head.y - 2} Z`
              : `M ${pose.head.x - 10.5} ${pose.head.y - 1} A 10.5 11.5 0 0 1 ${pose.head.x + 8} ${pose.head.y - 7} Q ${pose.head.x - 2} ${pose.head.y - 8} ${pose.head.x - 10.5} ${pose.head.y - 1} Z`
          }
          fill="#1E293B"
        />
        {/* Subtle eye/brow facing line */}
        {isFront ? (
          <>
            <circle cx={pose.head.x - 4} cy={pose.head.y + 0.5} r="1.3" fill="#0F172A" />
            <circle cx={pose.head.x + 4} cy={pose.head.y + 0.5} r="1.3" fill="#0F172A" />
          </>
        ) : (
          <>
            <circle cx={pose.head.x + 6} cy={pose.head.y - 0.5} r="1.4" fill="#0F172A" />
            <path d={`M ${pose.head.x + 10.5} ${pose.head.y + 1.5} L ${pose.head.x + 12} ${pose.head.y + 3.2} L ${pose.head.x + 10} ${pose.head.y + 4}`} fill="none" stroke="#B68265" strokeWidth="1" strokeLinecap="round" />
          </>
        )}
      </g>

      {/* ========= NEAR / FRONT LIMBS ========= */}
      {!isFront && (
        <g>
          {/* Front leg */}
          <polygon points={taperedSegment(pose.hip, pose.kL, 16, 11.5)} fill={shortsColor} />
          <circle cx={pose.kL.x} cy={pose.kL.y} r="5.8" fill={skinFront} />
          <polygon points={taperedSegment(pose.kL, pose.fL, 11, 6.8)} fill={skinFront} />
          {renderShoe(pose.fL, shoeFront, false)}

          {/* Front arm */}
          <circle cx={pose.sL.x} cy={pose.sL.y} r="6.2" fill={topFront} />
          <polygon points={taperedSegment(pose.sL, pose.eL, 12, 9)} fill={skinFront} />
          <circle cx={pose.eL.x} cy={pose.eL.y} r="4.6" fill={skinFront} />
          <polygon points={taperedSegment(pose.eL, pose.hL, 9, 6.8)} fill={skinFront} />
          {renderHand(pose.hL, wrapAccent, pose.handMode)}
        </g>
      )}

      {isFront && (
        <g>
          {/* Left arm */}
          <circle cx={pose.sL.x} cy={pose.sL.y} r="6" fill={topFront} />
          <polygon points={taperedSegment(pose.sL, pose.eL, 11.5, 8.8)} fill={skinFront} />
          <circle cx={pose.eL.x} cy={pose.eL.y} r="4.4" fill={skinFront} />
          <polygon points={taperedSegment(pose.eL, pose.hL, 8.8, 6.5)} fill={skinFront} />
          {renderHand(pose.hL, wrapAccent, pose.handMode)}

          {/* Right arm */}
          <circle cx={pose.sR.x} cy={pose.sR.y} r="6" fill={topFront} />
          <polygon points={taperedSegment(pose.sR, pose.eR, 11.5, 8.8)} fill={skinFront} />
          <circle cx={pose.eR.x} cy={pose.eR.y} r="4.4" fill={skinFront} />
          <polygon points={taperedSegment(pose.eR, pose.hR, 8.8, 6.5)} fill={skinFront} />
          {renderHand(pose.hR, wrapBack, pose.handMode)}
        </g>
      )}

      {/* ========= VISUAL LEARNING GUIDES ========= */}
      {showGuides && (
        <g>
          {/* Alignment check line */}
          {pose.alignment && (
            <g>
              <line
                x1={pose.alignment.from.x}
                y1={pose.alignment.from.y}
                x2={pose.alignment.to.x}
                y2={pose.alignment.to.y}
                stroke={pose.alignment.ok ? '#059669' : '#DC2626'}
                strokeWidth="2"
                strokeDasharray="5 4"
                opacity="0.88"
              />
              {pose.alignment.label && !pose.faultBadge && (
                <g>
                  <rect
                    x={(pose.alignment.from.x + pose.alignment.to.x) / 2 - 44}
                    y={Math.min(pose.alignment.from.y, pose.alignment.to.y) - 22}
                    width="88"
                    height="15"
                    rx="4"
                    fill={pose.alignment.ok ? '#ECFDF5' : '#FEF2F2'}
                    stroke={pose.alignment.ok ? '#6EE7B7' : '#FCA5A5'}
                    strokeWidth="0.8"
                  />
                  <text
                    x={(pose.alignment.from.x + pose.alignment.to.x) / 2}
                    y={Math.min(pose.alignment.from.y, pose.alignment.to.y) - 11.5}
                    textAnchor="middle"
                    fill={pose.alignment.ok ? '#065F46' : '#991B1B'}
                    fontSize="7.4"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {pose.alignment.label}
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Highlighted active joints */}
          {pose.highlightJoints?.map((jk) => {
            const pt = getJointPoint(pose, jk);
            return (
              <g key={jk}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="10"
                  fill={tone === 'incorrect' ? '#DC2626' : wrapAccent}
                  opacity="0.16"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4"
                  fill="none"
                  stroke={tone === 'incorrect' ? '#DC2626' : wrapAccent}
                  strokeWidth="1.5"
                />
              </g>
            );
          })}

          {/* Hand/foot floor placement markers */}
          {pose.markers?.map((m, idx) => (
            <g key={idx}>
              <circle cx={m.pt.x} cy={m.pt.y} r="3.4" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1" />
              {m.label && (
                <text
                  x={m.pt.x}
                  y={Math.min(209, m.pt.y + 13)}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="7.2"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {m.label}
                </text>
              )}
            </g>
          ))}

          {/* Directional movement arrows */}
          {pose.arrows?.map((ar, idx) => (
            <g key={idx}>
              {ar.curved && ar.ctrl ? (
                <path
                  d={`M ${ar.from.x} ${ar.from.y} Q ${ar.ctrl.x} ${ar.ctrl.y} ${ar.to.x} ${ar.to.y}`}
                  fill="none"
                  stroke={ar.color || wrapAccent}
                  strokeWidth="2.3"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                  markerEnd={`url(#arrow-${markerId})`}
                />
              ) : (
                <line
                  x1={ar.from.x}
                  y1={ar.from.y}
                  x2={ar.to.x}
                  y2={ar.to.y}
                  stroke={ar.color || wrapAccent}
                  strokeWidth="2.4"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                  markerEnd={`url(#arrow-${markerId})`}
                />
              )}
              {ar.label && (
                <text
                  x={(ar.from.x + ar.to.x) / 2}
                  y={Math.min(ar.from.y, ar.to.y) - 7}
                  textAnchor="middle"
                  fill={tone === 'incorrect' ? '#991B1B' : '#B91C1C'}
                  fontSize="8"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {ar.label}
                </text>
              )}
            </g>
          ))}

          {/* Fault badge on incorrect comparison */}
          {pose.faultBadge && (
            <g>
              <rect
                x={Math.max(8, Math.min(248, pose.faultBadge.pt.x - 42))}
                y={Math.max(8, pose.faultBadge.pt.y - 10)}
                width="84"
                height="16"
                rx="4"
                fill="#DC2626"
              />
              <text
                x={Math.max(50, Math.min(290, pose.faultBadge.pt.x))}
                y={Math.max(19, pose.faultBadge.pt.y + 1)}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="7.6"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {pose.faultBadge.text}
              </text>
            </g>
          )}
        </g>
      )}

      {/* Ground instructional cue */}
      {pose.floorNote && (
        <text
          x="170"
          y="219"
          textAnchor="middle"
          fill="#475569"
          fontSize="8.6"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {pose.floorNote}
        </text>
      )}
    </svg>
  );
};

function lerpCoord(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
