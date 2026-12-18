import type { AnimationId, FormFaultVariant } from '../types';

export interface Pt {
  x: number;
  y: number;
}

export interface MotionArrow {
  from: Pt;
  to: Pt;
  label?: string;
  curved?: boolean;
  ctrl?: Pt;
  color?: string;
}

export interface PlacementMarker {
  pt: Pt;
  label?: string;
  color?: string;
}

export interface AlignmentGuide {
  from: Pt;
  to: Pt;
  label?: string;
  ok: boolean;
}

export type JointKey =
  | 'head'
  | 'neck'
  | 'hip'
  | 'sL'
  | 'eL'
  | 'hL'
  | 'sR'
  | 'eR'
  | 'hR'
  | 'kL'
  | 'fL'
  | 'kR'
  | 'fR';

export interface Pose {
  head: Pt;
  neck: Pt;
  hip: Pt;
  sL: Pt;
  eL: Pt;
  hL: Pt;
  sR: Pt;
  eR: Pt;
  hR: Pt;
  kL: Pt;
  fL: Pt;
  kR: Pt;
  fR: Pt;
  view: 'side' | 'front';
  facing: 'right' | 'front';
  handMode?: 'fist' | 'palm';
  ropePhase?: number;
  prop?: 'wall' | 'incline-box' | 'none';
  arrows?: MotionArrow[];
  markers?: PlacementMarker[];
  alignment?: AlignmentGuide | null;
  highlightJoints?: JointKey[];
  floorNote?: string;
  faultBadge?: { pt: Pt; text: string } | null;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});
const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
const wave = (t: number) => 0.5 - 0.5 * Math.cos(t * Math.PI * 2);

function interpolatePose(a: Pose, b: Pose, t: number, meta?: Partial<Pose>): Pose {
  const k = smooth(t);
  return {
    head: lerpPt(a.head, b.head, k),
    neck: lerpPt(a.neck, b.neck, k),
    hip: lerpPt(a.hip, b.hip, k),
    sL: lerpPt(a.sL, b.sL, k),
    eL: lerpPt(a.eL, b.eL, k),
    hL: lerpPt(a.hL, b.hL, k),
    sR: lerpPt(a.sR, b.sR, k),
    eR: lerpPt(a.eR, b.eR, k),
    hR: lerpPt(a.hR, b.hR, k),
    kL: lerpPt(a.kL, b.kL, k),
    fL: lerpPt(a.fL, b.fL, k),
    kR: lerpPt(a.kR, b.kR, k),
    fR: lerpPt(a.fR, b.fR, k),
    view: b.view,
    facing: b.facing,
    handMode: meta?.handMode ?? b.handMode ?? a.handMode,
    prop: meta?.prop ?? b.prop ?? a.prop,
    arrows: meta?.arrows ?? (k > 0.25 && k < 0.9 ? b.arrows : a.arrows),
    markers: meta?.markers ?? (k > 0.45 ? b.markers : a.markers),
    alignment: meta?.alignment !== undefined ? meta.alignment : k > 0.45 ? b.alignment : a.alignment,
    highlightJoints: meta?.highlightJoints ?? (k > 0.4 ? b.highlightJoints : a.highlightJoints),
    floorNote: meta?.floorNote ?? b.floorNote ?? a.floorNote,
    faultBadge: meta?.faultBadge ?? null,
  };
}

// Standing side profile facing RIGHT (viewBox 340x224, floor at y=194)
const STAND_SIDE: Pose = {
  head: { x: 170, y: 46 },
  neck: { x: 168, y: 68 },
  hip: { x: 166, y: 122 },
  sL: { x: 166, y: 74 },
  eL: { x: 162, y: 103 },
  hL: { x: 166, y: 129 },
  sR: { x: 172, y: 74 },
  eR: { x: 176, y: 103 },
  hR: { x: 178, y: 129 },
  kL: { x: 162, y: 158 },
  fL: { x: 160, y: 192 },
  kR: { x: 174, y: 158 },
  fR: { x: 174, y: 192 },
  view: 'side',
  facing: 'right',
  handMode: 'palm',
};

// Standing front view (symmetrical facing viewer)
const STAND_FRONT: Pose = {
  head: { x: 170, y: 46 },
  neck: { x: 170, y: 68 },
  hip: { x: 170, y: 122 },
  sL: { x: 147, y: 74 },
  eL: { x: 138, y: 103 },
  hL: { x: 136, y: 130 },
  sR: { x: 193, y: 74 },
  eR: { x: 202, y: 103 },
  hR: { x: 204, y: 130 },
  kL: { x: 156, y: 158 },
  fL: { x: 154, y: 192 },
  kR: { x: 184, y: 158 },
  fR: { x: 186, y: 192 },
  view: 'front',
  facing: 'front',
  handMode: 'palm',
};

// Standard Orthodox Fighting Stance (side/3-4 facing right)
const GUARD_SIDE: Pose = {
  head: { x: 164, y: 52 },
  neck: { x: 162, y: 72 },
  hip: { x: 156, y: 122 },
  sL: { x: 174, y: 76 },
  eL: { x: 190, y: 98 },
  hL: { x: 192, y: 60 },
  sR: { x: 150, y: 78 },
  eR: { x: 164, y: 101 },
  hR: { x: 172, y: 62 },
  kL: { x: 182, y: 154 },
  fL: { x: 194, y: 192 },
  kR: { x: 134, y: 156 },
  fR: { x: 120, y: 190 },
  view: 'side',
  facing: 'right',
  handMode: 'fist',
  markers: [
    { pt: { x: 194, y: 192 }, label: 'Lead foot' },
    { pt: { x: 120, y: 190 }, label: 'Rear foot' },
  ],
};

// Front fighting stance (shows railroad-track shoulder width & cheek guard)
const GUARD_FRONT: Pose = {
  head: { x: 170, y: 52 },
  neck: { x: 170, y: 72 },
  hip: { x: 170, y: 122 },
  sL: { x: 147, y: 78 },
  eL: { x: 148, y: 102 },
  hL: { x: 157, y: 61 },
  sR: { x: 193, y: 78 },
  eR: { x: 192, y: 102 },
  hR: { x: 183, y: 61 },
  kL: { x: 146, y: 156 },
  fL: { x: 142, y: 192 },
  kR: { x: 194, y: 156 },
  fR: { x: 198, y: 190 },
  view: 'front',
  facing: 'front',
  handMode: 'fist',
  markers: [
    { pt: { x: 142, y: 192 }, label: 'Width L' },
    { pt: { x: 198, y: 190 }, label: 'Width R' },
  ],
};

function solvePushupFamily(id: AnimationId, t: number, view: 'side' | 'front'): Pose {
  const w = wave(t);
  const descending = t > 0.08 && t < 0.48;
  const pushing = t > 0.54 && t < 0.94;

  if (view === 'front' && (id === 'pushup' || id === 'knee-pushup' || id === 'shoulder-tap')) {
    const high: Pose = {
      head: { x: 170, y: 106 },
      neck: { x: 170, y: 120 },
      hip: { x: 170, y: 138 },
      sL: { x: 144, y: 122 },
      eL: { x: 138, y: 156 },
      hL: { x: 134, y: 190 },
      sR: { x: 196, y: 122 },
      eR: { x: 202, y: 156 },
      hR: { x: 206, y: 190 },
      kL: { x: 154, y: 162 },
      fL: { x: 152, y: 188 },
      kR: { x: 186, y: 162 },
      fR: { x: 188, y: 188 },
      view: 'front',
      facing: 'front',
      handMode: 'palm',
      markers: [
        { pt: { x: 134, y: 190 }, label: 'Palm L' },
        { pt: { x: 206, y: 190 }, label: 'Palm R' },
      ],
      floorNote: 'Hands slightly wider than shoulders · Elbows 45°',
    };
    const low: Pose = {
      ...high,
      head: { x: 170, y: 134 },
      neck: { x: 170, y: 148 },
      hip: { x: 170, y: 162 },
      sL: { x: 144, y: 150 },
      eL: { x: 120, y: 160 },
      sR: { x: 196, y: 150 },
      eR: { x: 220, y: 160 },
      arrows: descending
        ? [{ from: { x: 170, y: 112 }, to: { x: 170, y: 142 }, label: 'LOWER' }]
        : pushing
        ? [{ from: { x: 170, y: 152 }, to: { x: 170, y: 116 }, label: 'PRESS' }]
        : [],
      highlightJoints: ['sL', 'sR', 'eL', 'eR'],
    };
    if (id === 'shoulder-tap') {
      const tapL: Pose = { ...high, eR: { x: 178, y: 144 }, hR: { x: 146, y: 124 }, highlightJoints: ['hip', 'sL'] };
      const tapR: Pose = { ...high, eL: { x: 162, y: 144 }, hL: { x: 194, y: 124 }, highlightJoints: ['hip', 'sR'] };
      const pose = t < 0.5 ? interpolatePose(high, tapL, wave(t * 2)) : interpolatePose(high, tapR, wave((t - 0.5) * 2));
      return { ...pose, floorNote: 'Keep hips level — zero rocking side to side' };
    }
    return interpolatePose(high, low, w);
  }

  if (id === 'wall-pushup') {
    const start: Pose = {
      head: { x: 158, y: 46 },
      neck: { x: 158, y: 68 },
      hip: { x: 142, y: 122 },
      sL: { x: 162, y: 74 },
      eL: { x: 198, y: 78 },
      hL: { x: 236, y: 80 },
      sR: { x: 156, y: 76 },
      eR: { x: 194, y: 80 },
      hR: { x: 236, y: 84 },
      kL: { x: 126, y: 156 },
      fL: { x: 112, y: 192 },
      kR: { x: 132, y: 156 },
      fR: { x: 118, y: 192 },
      view: 'side',
      facing: 'right',
      handMode: 'palm',
      prop: 'wall',
      alignment: { from: { x: 112, y: 190 }, to: { x: 158, y: 48 }, ok: true, label: 'Straight body' },
      markers: [{ pt: { x: 236, y: 82 }, label: 'Palms' }],
    };
    const close: Pose = {
      ...start,
      head: { x: 196, y: 54 },
      neck: { x: 194, y: 74 },
      hip: { x: 162, y: 128 },
      sL: { x: 196, y: 80 },
      eL: { x: 204, y: 108 },
      sR: { x: 190, y: 82 },
      eR: { x: 198, y: 110 },
      kL: { x: 136, y: 160 },
      kR: { x: 142, y: 160 },
      alignment: { from: { x: 112, y: 190 }, to: { x: 196, y: 56 }, ok: true },
      arrows: descending
        ? [{ from: { x: 180, y: 88 }, to: { x: 222, y: 88 }, label: 'IN' }]
        : pushing
        ? [{ from: { x: 222, y: 88 }, to: { x: 178, y: 88 }, label: 'PUSH' }]
        : [],
      highlightJoints: ['eL', 'sL', 'hip'],
    };
    return interpolatePose(start, close, w, { prop: 'wall', floorNote: 'Gentle wall variation · Step feet closer to make easier' });
  }

  if (id === 'incline-pushup') {
    const start: Pose = {
      head: { x: 232, y: 78 },
      neck: { x: 214, y: 90 },
      hip: { x: 146, y: 132 },
      sL: { x: 210, y: 94 },
      eL: { x: 218, y: 120 },
      hL: { x: 226, y: 144 },
      sR: { x: 204, y: 96 },
      eR: { x: 212, y: 122 },
      hR: { x: 220, y: 144 },
      kL: { x: 102, y: 162 },
      fL: { x: 64, y: 192 },
      kR: { x: 106, y: 164 },
      fR: { x: 68, y: 192 },
      view: 'side',
      facing: 'right',
      handMode: 'palm',
      prop: 'incline-box',
      alignment: { from: { x: 64, y: 190 }, to: { x: 214, y: 92 }, ok: true, label: 'Straight line' },
    };
    const low: Pose = {
      ...start,
      head: { x: 244, y: 106 },
      neck: { x: 224, y: 118 },
      hip: { x: 152, y: 148 },
      sL: { x: 220, y: 122 },
      eL: { x: 198, y: 132 },
      sR: { x: 214, y: 124 },
      eR: { x: 192, y: 134 },
      alignment: { from: { x: 64, y: 190 }, to: { x: 224, y: 118 }, ok: true },
      highlightJoints: ['eL', 'sL', 'hip'],
    };
    return interpolatePose(start, low, w, { prop: 'incline-box', floorNote: 'Use a sturdy bench, stair, or stable table edge' });
  }

  if (id === 'knee-pushup') {
    const start: Pose = {
      head: { x: 238, y: 118 },
      neck: { x: 218, y: 126 },
      hip: { x: 154, y: 148 },
      sL: { x: 214, y: 128 },
      eL: { x: 212, y: 160 },
      hL: { x: 210, y: 190 },
      sR: { x: 206, y: 130 },
      eR: { x: 204, y: 162 },
      hR: { x: 202, y: 190 },
      kL: { x: 100, y: 188 },
      fL: { x: 68, y: 168 },
      kR: { x: 104, y: 190 },
      fR: { x: 72, y: 170 },
      view: 'side',
      facing: 'right',
      handMode: 'palm',
      alignment: { from: { x: 100, y: 186 }, to: { x: 218, y: 126 }, ok: true, label: 'Knee-to-shoulder line' },
      markers: [
        { pt: { x: 100, y: 190 }, label: 'Knees on mat' },
        { pt: { x: 210, y: 192 }, label: 'Hands' },
      ],
    };
    const low: Pose = {
      ...start,
      head: { x: 242, y: 152 },
      neck: { x: 222, y: 160 },
      hip: { x: 156, y: 172 },
      sL: { x: 216, y: 162 },
      eL: { x: 190, y: 154 },
      sR: { x: 210, y: 164 },
      eR: { x: 184, y: 156 },
      alignment: { from: { x: 100, y: 186 }, to: { x: 222, y: 160 }, ok: true },
      arrows: descending
        ? [{ from: { x: 202, y: 122 }, to: { x: 202, y: 154 }, label: 'LOWER' }]
        : pushing
        ? [{ from: { x: 202, y: 156 }, to: { x: 202, y: 122 }, label: 'PRESS' }]
        : [],
      highlightJoints: ['hip', 'eL', 'sL'],
    };
    return interpolatePose(start, low, w, { floorNote: 'Hips stay forward in line with thighs — no bending back' });
  }

  if (id === 'pike-pushup') {
    const start: Pose = {
      head: { x: 210, y: 126 },
      neck: { x: 198, y: 118 },
      hip: { x: 146, y: 66 },
      sL: { x: 198, y: 122 },
      eL: { x: 214, y: 156 },
      hL: { x: 226, y: 190 },
      sR: { x: 190, y: 124 },
      eR: { x: 206, y: 158 },
      hR: { x: 218, y: 190 },
      kL: { x: 104, y: 128 },
      fL: { x: 76, y: 190 },
      kR: { x: 112, y: 130 },
      fR: { x: 84, y: 190 },
      view: 'side',
      facing: 'right',
      handMode: 'palm',
      arrows: [{ from: { x: 214, y: 128 }, to: { x: 236, y: 164 }, label: 'HEAD FWD' }],
    };
    const low: Pose = {
      ...start,
      head: { x: 236, y: 158 },
      neck: { x: 218, y: 144 },
      hip: { x: 150, y: 74 },
      sL: { x: 216, y: 146 },
      eL: { x: 198, y: 160 },
      sR: { x: 208, y: 148 },
      eR: { x: 190, y: 162 },
      highlightJoints: ['sL', 'eL'],
    };
    return interpolatePose(start, low, w, { floorNote: 'Inverted V shape · Lower head ahead of fingertips' });
  }

  if (id === 'hindu-pushup') {
    const pike: Pose = {
      head: { x: 206, y: 122 },
      neck: { x: 194, y: 114 },
      hip: { x: 146, y: 72 },
      sL: { x: 194, y: 118 },
      eL: { x: 210, y: 154 },
      hL: { x: 222, y: 190 },
      sR: { x: 186, y: 120 },
      eR: { x: 202, y: 156 },
      hR: { x: 214, y: 190 },
      kL: { x: 102, y: 132 },
      fL: { x: 74, y: 190 },
      kR: { x: 110, y: 134 },
      fR: { x: 82, y: 190 },
      view: 'side',
      facing: 'right',
      handMode: 'palm',
    };
    const scoop: Pose = {
      ...pike,
      head: { x: 232, y: 152 },
      neck: { x: 214, y: 160 },
      hip: { x: 144, y: 170 },
      eL: { x: 196, y: 158 },
      eR: { x: 188, y: 160 },
      kL: { x: 104, y: 178 },
      kR: { x: 110, y: 180 },
      arrows: [{ from: { x: 188, y: 156 }, to: { x: 248, y: 126 }, curved: true, ctrl: { x: 228, y: 172 }, label: 'SCOOP' }],
    };
    const cobra: Pose = {
      ...pike,
      head: { x: 232, y: 98 },
      neck: { x: 218, y: 114 },
      hip: { x: 152, y: 174 },
      sL: { x: 218, y: 120 },
      eL: { x: 220, y: 156 },
      sR: { x: 212, y: 122 },
      eR: { x: 214, y: 158 },
      kL: { x: 106, y: 182 },
      kR: { x: 112, y: 184 },
    };
    if (t < 0.35) return interpolatePose(pike, scoop, t / 0.35);
    if (t < 0.65) return interpolatePose(scoop, cobra, (t - 0.35) / 0.3);
    return interpolatePose(cobra, pike, (t - 0.65) / 0.35, { floorNote: 'Smooth dive-bombing arc · Keep neck long' });
  }

  // Standard push-up & shoulder-tap side view
  const top: Pose = {
    head: { x: 242, y: 118 },
    neck: { x: 220, y: 126 },
    hip: { x: 146, y: 148 },
    sL: { x: 216, y: 128 },
    eL: { x: 214, y: 160 },
    hL: { x: 212, y: 190 },
    sR: { x: 208, y: 130 },
    eR: { x: 206, y: 162 },
    hR: { x: 204, y: 190 },
    kL: { x: 102, y: 168 },
    fL: { x: 64, y: 190 },
    kR: { x: 106, y: 170 },
    fR: { x: 68, y: 190 },
    view: 'side',
    facing: 'right',
    handMode: 'palm',
    alignment: { from: { x: 64, y: 188 }, to: { x: 220, y: 126 }, ok: true, label: 'Straight body line' },
    markers: [
      { pt: { x: 212, y: 192 }, label: 'Hands under shoulders' },
      { pt: { x: 64, y: 192 }, label: 'Toes' },
    ],
    floorNote: 'Core braced · Fingers spread · Neck neutral',
  };
  if (id === 'shoulder-tap') {
    const tap: Pose = {
      ...top,
      eL: { x: 210, y: 146 },
      hL: { x: 206, y: 132 },
      highlightJoints: ['hip', 'sR'],
      arrows: [{ from: { x: 212, y: 184 }, to: { x: 206, y: 132 }, label: 'TAP' }],
    };
    return interpolatePose(top, tap, w, { floorNote: 'Quiet hips — squeeze core & glutes' });
  }
  const bottom: Pose = {
    ...top,
    head: { x: 244, y: 152 },
    neck: { x: 222, y: 160 },
    hip: { x: 146, y: 172 },
    sL: { x: 218, y: 162 },
    eL: { x: 190, y: 152 },
    sR: { x: 210, y: 164 },
    eR: { x: 184, y: 154 },
    kL: { x: 102, y: 179 },
    kR: { x: 106, y: 181 },
    alignment: { from: { x: 64, y: 188 }, to: { x: 222, y: 160 }, ok: true, label: 'Hips stay level' },
    arrows: descending
      ? [{ from: { x: 184, y: 112 }, to: { x: 184, y: 148 }, label: 'LOWER' }]
      : pushing
      ? [{ from: { x: 184, y: 150 }, to: { x: 184, y: 112 }, label: 'PUSH UP' }]
      : [],
    highlightJoints: ['eL', 'sL', 'hip'],
  };
  return interpolatePose(top, bottom, w);
}

function solveCorePose(id: AnimationId, t: number, view: 'side' | 'front'): Pose {
  const w = wave(t);
  const breathe = Math.sin(t * Math.PI * 2) * 2;

  switch (id) {
    case 'plank':
      return {
        head: { x: 242, y: 138 + breathe * 0.4 },
        neck: { x: 220, y: 146 + breathe * 0.4 },
        hip: { x: 144, y: 156 + breathe * 0.7 },
        sL: { x: 216, y: 148 },
        eL: { x: 216, y: 188 },
        hL: { x: 244, y: 188 },
        sR: { x: 206, y: 150 },
        eR: { x: 206, y: 188 },
        hR: { x: 234, y: 188 },
        kL: { x: 102, y: 174 },
        fL: { x: 64, y: 192 },
        kR: { x: 106, y: 176 },
        fR: { x: 68, y: 192 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: 64, y: 190 }, to: { x: 220, y: 146 }, ok: true, label: 'Flat spine · Ribs tucked' },
        markers: [{ pt: { x: 216, y: 192 }, label: 'Elbows under shoulders' }],
        highlightJoints: ['hip', 'sL'],
        floorNote: 'Breathe steadily into your ribs',
      };

    case 'knee-plank':
      return {
        head: { x: 240, y: 138 + breathe * 0.4 },
        neck: { x: 218, y: 146 + breathe * 0.4 },
        hip: { x: 148, y: 162 + breathe * 0.6 },
        sL: { x: 216, y: 148 },
        eL: { x: 216, y: 188 },
        hL: { x: 244, y: 188 },
        sR: { x: 206, y: 150 },
        eR: { x: 206, y: 188 },
        hR: { x: 234, y: 188 },
        kL: { x: 96, y: 190 },
        fL: { x: 64, y: 174 },
        kR: { x: 100, y: 190 },
        fR: { x: 68, y: 176 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: 96, y: 188 }, to: { x: 218, y: 146 }, ok: true, label: 'Straight knee-to-shoulder' },
        markers: [{ pt: { x: 96, y: 192 }, label: 'Knees on mat' }],
        highlightJoints: ['hip'],
        floorNote: 'Beginner plank · Keep lower back flat',
      };

    case 'side-plank':
    case 'side-plank-knee': {
      const kneeSupport = id === 'side-plank-knee';
      const lift: Pose = {
        head: { x: 230, y: 112 },
        neck: { x: 210, y: 120 },
        hip: { x: 144, y: 142 },
        sL: { x: 206, y: 120 },
        eL: { x: 206, y: 84 },
        hL: { x: 206, y: 54 },
        sR: { x: 206, y: 136 },
        eR: { x: 206, y: 188 },
        hR: { x: 232, y: 188 },
        kL: kneeSupport ? { x: 108, y: 168 } : { x: 104, y: 164 },
        fL: kneeSupport ? { x: 64, y: 184 } : { x: 68, y: 188 },
        kR: kneeSupport ? { x: 104, y: 190 } : { x: 104, y: 168 },
        fR: kneeSupport ? { x: 66, y: 172 } : { x: 68, y: 192 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: kneeSupport ? 104 : 68, y: 188 }, to: { x: 210, y: 120 }, ok: true, label: 'Hips lifted high' },
        highlightJoints: ['hip', 'sR'],
      };
      const low: Pose = { ...lift, hip: { x: 144, y: 178 }, head: { x: 232, y: 130 }, neck: { x: 212, y: 138 } };
      return interpolatePose(low, lift, w, {
        arrows: [{ from: { x: 144, y: 174 }, to: { x: 144, y: 142 }, label: 'LIFT HIP' }],
        floorNote: kneeSupport ? 'Bottom knee bent for comfortable support' : 'Stack shoulders & hips straight',
      });
    }

    case 'bear-hold': {
      const base: Pose = {
        head: { x: 228, y: 126 + breathe * 0.5 },
        neck: { x: 210, y: 132 },
        hip: { x: 138, y: 136 },
        sL: { x: 208, y: 136 },
        eL: { x: 208, y: 164 },
        hL: { x: 208, y: 190 },
        sR: { x: 200, y: 138 },
        eR: { x: 200, y: 166 },
        hR: { x: 200, y: 190 },
        kL: { x: 132, y: 174 + breathe * 0.3 },
        fL: { x: 96, y: 190 },
        kR: { x: 124, y: 176 + breathe * 0.3 },
        fR: { x: 88, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: 138, y: 136 }, to: { x: 210, y: 132 }, ok: true, label: 'Flat tabletop back' },
        markers: [{ pt: { x: 132, y: 178 }, label: 'Knees hover 1 in' }],
        highlightJoints: ['hip', 'kL'],
        floorNote: 'Hold knees just above the mat · Flat back',
      };
      return base;
    }

    case 'crab-walk': {
      const shift = Math.sin(t * Math.PI * 2) * 14;
      return {
        head: { x: 108 + shift, y: 112 },
        neck: { x: 120 + shift, y: 126 },
        hip: { x: 168 + shift, y: 146 },
        sL: { x: 124 + shift, y: 128 },
        eL: { x: 114 + shift, y: 158 },
        hL: { x: 108 + shift, y: 190 },
        sR: { x: 130 + shift, y: 130 },
        eR: { x: 122 + shift, y: 160 },
        hR: { x: 116 + shift, y: 190 },
        kL: { x: 206 + shift, y: 138 },
        fL: { x: 218 + shift, y: 190 },
        kR: { x: 216 + shift, y: 142 },
        fR: { x: 228 + shift, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        arrows: [{ from: { x: 142, y: 100 }, to: { x: 200, y: 100 }, label: 'WALK' }],
        floorNote: 'Lift hips cleanly · Opposite hand & foot step together',
      };
    }

    case 'bird-dog': {
      const base: Pose = {
        head: { x: 228, y: 122 },
        neck: { x: 210, y: 130 },
        hip: { x: 136, y: 134 },
        sL: { x: 208, y: 134 },
        eL: { x: 208, y: 162 },
        hL: { x: 208, y: 190 },
        sR: { x: 200, y: 136 },
        eR: { x: 200, y: 164 },
        hR: { x: 200, y: 190 },
        kL: { x: 132, y: 188 },
        fL: { x: 94, y: 190 },
        kR: { x: 126, y: 190 },
        fR: { x: 88, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const ext: Pose = {
        ...base,
        eL: { x: 244, y: 126 },
        hL: { x: 278, y: 122 },
        kR: { x: 92, y: 132 },
        fR: { x: 52, y: 132 },
        alignment: { from: { x: 52, y: 132 }, to: { x: 278, y: 122 }, ok: true, label: 'Long straight line' },
        arrows: [
          { from: { x: 224, y: 120 }, to: { x: 280, y: 120 }, label: 'REACH' },
          { from: { x: 112, y: 130 }, to: { x: 54, y: 130 }, label: 'HEEL BACK' },
        ],
        highlightJoints: ['hip', 'hL', 'fR'],
      };
      return interpolatePose(base, ext, w, { floorNote: 'Opposite arm & leg reach long · Do not arch lower back' });
    }

    case 'dead-bug': {
      const base: Pose = {
        head: { x: 96, y: 170 },
        neck: { x: 116, y: 176 },
        hip: { x: 182, y: 180 },
        sL: { x: 122, y: 174 },
        eL: { x: 122, y: 136 },
        hL: { x: 122, y: 104 },
        sR: { x: 130, y: 176 },
        eR: { x: 130, y: 138 },
        hR: { x: 130, y: 106 },
        kL: { x: 188, y: 132 },
        fL: { x: 234, y: 132 },
        kR: { x: 194, y: 134 },
        fR: { x: 240, y: 134 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const ext: Pose = {
        ...base,
        eL: { x: 84, y: 158 },
        hL: { x: 50, y: 168 },
        kR: { x: 228, y: 164 },
        fR: { x: 274, y: 174 },
        markers: [{ pt: { x: 154, y: 184 }, label: 'Back glued to mat' }],
        arrows: [
          { from: { x: 118, y: 108 }, to: { x: 58, y: 164 }, label: 'ARM' },
          { from: { x: 232, y: 138 }, to: { x: 274, y: 170 }, label: 'LEG' },
        ],
        highlightJoints: ['hip'],
      };
      return interpolatePose(base, ext, w, { floorNote: 'Lower back stays gently pressed flat into the mat' });
    }

    case 'reverse-crunch': {
      const base: Pose = {
        head: { x: 96, y: 174 },
        neck: { x: 116, y: 178 },
        hip: { x: 182, y: 182 },
        sL: { x: 122, y: 178 },
        eL: { x: 146, y: 186 },
        hL: { x: 174, y: 190 },
        sR: { x: 128, y: 180 },
        eR: { x: 152, y: 188 },
        hR: { x: 180, y: 190 },
        kL: { x: 222, y: 136 },
        fL: { x: 242, y: 182 },
        kR: { x: 228, y: 138 },
        fR: { x: 248, y: 182 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const curl: Pose = {
        ...base,
        hip: { x: 176, y: 162 },
        kL: { x: 152, y: 124 },
        fL: { x: 192, y: 122 },
        kR: { x: 158, y: 126 },
        fR: { x: 198, y: 124 },
        arrows: [{ from: { x: 196, y: 168 }, to: { x: 162, y: 132 }, curved: true, ctrl: { x: 198, y: 144 }, label: 'CURL' }],
        highlightJoints: ['hip'],
      };
      return interpolatePose(base, curl, w, { floorNote: 'Roll hips off mat slowly — no neck yanking' });
    }

    case 'heel-tap': {
      const base: Pose = {
        head: { x: 96, y: 156 },
        neck: { x: 118, y: 172 },
        hip: { x: 180, y: 182 },
        sL: { x: 122, y: 174 },
        eL: { x: 156, y: 176 },
        hL: { x: 194, y: 180 },
        sR: { x: 128, y: 176 },
        eR: { x: 162, y: 178 },
        hR: { x: 202, y: 180 },
        kL: { x: 218, y: 134 },
        fL: { x: 238, y: 190 },
        kR: { x: 226, y: 136 },
        fR: { x: 246, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const reach: Pose = {
        ...base,
        head: { x: 102, y: 152 },
        hL: { x: 232, y: 186 },
        arrows: [{ from: { x: 192, y: 182 }, to: { x: 232, y: 186 }, label: 'TAP HEEL' }],
      };
      return interpolatePose(base, reach, w, { floorNote: 'Slide ribs sideways to tap heel — alternate sides' });
    }

    case 'hollow-hold': {
      const hold: Pose = {
        head: { x: 94, y: 152 + breathe * 0.4 },
        neck: { x: 114, y: 166 },
        hip: { x: 178, y: 184 },
        sL: { x: 118, y: 164 },
        eL: { x: 90, y: 150 },
        hL: { x: 64, y: 140 },
        sR: { x: 126, y: 166 },
        eR: { x: 100, y: 152 },
        hR: { x: 74, y: 142 },
        kL: { x: 224, y: 170 },
        fL: { x: 268, y: 154 },
        kR: { x: 230, y: 172 },
        fR: { x: 274, y: 156 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: 114, y: 168 }, to: { x: 178, y: 186 }, ok: true, label: 'Low back flat' },
        highlightJoints: ['hip'],
        floorNote: 'Gentle banana shape · Bend knees if lower back lifts',
      };
      return hold;
    }

    case 'standing-knee-raise': {
      const leftUp: Pose = {
        ...STAND_FRONT,
        kL: { x: 146, y: 108 },
        fL: { x: 148, y: 146 },
        hL: { x: 144, y: 98 },
        hR: { x: 196, y: 102 },
        arrows: [{ from: { x: 146, y: 152 }, to: { x: 146, y: 106 }, label: 'KNEE UP' }],
        highlightJoints: ['kL', 'hip'],
      };
      const rightUp: Pose = {
        ...STAND_FRONT,
        kR: { x: 194, y: 108 },
        fR: { x: 192, y: 146 },
        hL: { x: 144, y: 102 },
        hR: { x: 196, y: 98 },
        arrows: [{ from: { x: 194, y: 152 }, to: { x: 194, y: 106 }, label: 'KNEE UP' }],
        highlightJoints: ['kR', 'hip'],
      };
      return t < 0.5
        ? interpolatePose(STAND_FRONT, leftUp, wave(t * 2))
        : interpolatePose(STAND_FRONT, rightUp, wave((t - 0.5) * 2), { floorNote: 'Tall spine · Pull knee up with lower abs' });
    }

    case 'mountain-climber': {
      const base: Pose = {
        head: { x: 240, y: 118 },
        neck: { x: 218, y: 126 },
        hip: { x: 146, y: 148 },
        sL: { x: 216, y: 128 },
        eL: { x: 216, y: 160 },
        hL: { x: 214, y: 190 },
        sR: { x: 208, y: 130 },
        eR: { x: 208, y: 162 },
        hR: { x: 206, y: 190 },
        kL: { x: 106, y: 168 },
        fL: { x: 66, y: 190 },
        kR: { x: 110, y: 170 },
        fR: { x: 70, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const inL: Pose = {
        ...base,
        kL: { x: 184, y: 154 },
        fL: { x: 156, y: 188 },
        arrows: [{ from: { x: 122, y: 164 }, to: { x: 178, y: 154 }, label: 'DRIVE' }],
        highlightJoints: ['kL', 'hip'],
      };
      const inR: Pose = {
        ...base,
        kR: { x: 184, y: 156 },
        fR: { x: 158, y: 188 },
        arrows: [{ from: { x: 126, y: 166 }, to: { x: 180, y: 156 }, label: 'SWITCH' }],
        highlightJoints: ['kR', 'hip'],
      };
      return t < 0.5
        ? interpolatePose(inR, inL, t * 2)
        : interpolatePose(inL, inR, (t - 0.5) * 2, { floorNote: 'Keep hips flat and quiet while knees drive' });
    }

    case 'glute-bridge':
    case 'single-leg-bridge': {
      const single = id === 'single-leg-bridge';
      const flat: Pose = {
        head: { x: 94, y: 174 },
        neck: { x: 114, y: 178 },
        hip: { x: 176, y: 184 },
        sL: { x: 118, y: 176 },
        eL: { x: 148, y: 186 },
        hL: { x: 180, y: 190 },
        sR: { x: 122, y: 178 },
        eR: { x: 152, y: 188 },
        hR: { x: 184, y: 190 },
        kL: { x: 218, y: 138 },
        fL: { x: 238, y: 190 },
        kR: single ? { x: 222, y: 122 } : { x: 224, y: 140 },
        fR: single ? { x: 256, y: 88 } : { x: 244, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const up: Pose = {
        ...flat,
        hip: { x: 176, y: 142 },
        kL: { x: 220, y: 130 },
        kR: single ? { x: 222, y: 100 } : { x: 226, y: 132 },
        fR: single ? { x: 258, y: 66 } : { x: 244, y: 190 },
        alignment: { from: { x: 116, y: 176 }, to: { x: 220, y: 130 }, ok: true, label: 'Shoulder-hip-knee line' },
        arrows: [{ from: { x: 176, y: 178 }, to: { x: 176, y: 144 }, label: 'SQUEEZE UP' }],
        highlightJoints: ['hip'],
      };
      return interpolatePose(flat, up, w, { floorNote: single ? 'Keep hips level while one leg extends' : 'Drive through heels · Squeeze glutes at top' });
    }

    default:
      return STAND_SIDE;
  }
}

function solveLowerCardioPose(id: AnimationId, t: number, view: 'side' | 'front'): Pose {
  const w = wave(t);
  const descending = t > 0.08 && t < 0.48;
  const rising = t > 0.54 && t < 0.94;

  switch (id) {
    case 'squat':
    case 'sumo-squat':
    case 'wall-sit': {
      const sumo = id === 'sumo-squat';
      if (id === 'wall-sit') {
        return {
          head: { x: 146, y: 80 },
          neck: { x: 144, y: 102 },
          hip: { x: 144, y: 148 },
          sL: { x: 146, y: 106 },
          eL: { x: 162, y: 128 },
          hL: { x: 184, y: 132 },
          sR: { x: 138, y: 108 },
          eR: { x: 154, y: 130 },
          hR: { x: 176, y: 134 },
          kL: { x: 194, y: 146 },
          fL: { x: 194, y: 192 },
          kR: { x: 188, y: 148 },
          fR: { x: 188, y: 192 },
          view: 'side',
          facing: 'right',
          handMode: 'palm',
          prop: 'wall',
          alignment: { from: { x: 144, y: 148 }, to: { x: 194, y: 146 }, ok: true, label: 'Thighs parallel · Knees over ankles' },
          markers: [{ pt: { x: 194, y: 192 }, label: 'Heels planted' }],
          highlightJoints: ['kL', 'hip'],
          floorNote: 'Back flat against wall · Breathe calmly',
        };
      }
      if (view === 'front' || sumo) {
        const startF: Pose = {
          ...STAND_FRONT,
          kL: { x: sumo ? 132 : 148, y: 156 },
          fL: { x: sumo ? 116 : 144, y: 192 },
          kR: { x: sumo ? 208 : 192, y: 156 },
          fR: { x: sumo ? 224 : 196, y: 192 },
          markers: [
            { pt: { x: sumo ? 116 : 144, y: 192 }, label: sumo ? 'Wide L' : 'Shoulder width' },
            { pt: { x: sumo ? 224 : 196, y: 192 }, label: sumo ? 'Wide R' : '' },
          ],
        };
        const lowF: Pose = {
          ...startF,
          head: { x: 170, y: 80 },
          neck: { x: 170, y: 100 },
          hip: { x: 170, y: 148 },
          sL: { x: 147, y: 106 },
          eL: { x: 156, y: 124 },
          hL: { x: 168, y: 112 },
          sR: { x: 193, y: 106 },
          eR: { x: 184, y: 124 },
          hR: { x: 172, y: 112 },
          kL: { x: sumo ? 114 : 138, y: 148 },
          kR: { x: sumo ? 226 : 202, y: 148 },
          arrows: descending
            ? [
                { from: { x: 170, y: 98 }, to: { x: 170, y: 136 }, label: 'HIPS DOWN' },
                { from: { x: 142, y: 152 }, to: { x: sumo ? 114 : 132, y: 152 } },
                { from: { x: 198, y: 152 }, to: { x: sumo ? 226 : 208, y: 152 } },
              ]
            : rising
            ? [{ from: { x: 170, y: 148 }, to: { x: 170, y: 108 }, label: 'DRIVE UP' }]
            : [],
          highlightJoints: ['kL', 'kR', 'hip'],
          floorNote: sumo ? 'Toes out 35° · Push knees wide over toes' : 'Track knees gently in line with toes',
        };
        return interpolatePose(startF, lowF, w);
      }

      const high: Pose = {
        ...STAND_SIDE,
        eL: { x: 176, y: 96 },
        hL: { x: 186, y: 80 },
        eR: { x: 164, y: 98 },
        hR: { x: 174, y: 82 },
        markers: [{ pt: { x: 168, y: 192 }, label: 'Feet glued flat' }],
      };
      const low: Pose = {
        head: { x: 162, y: 82 },
        neck: { x: 154, y: 102 },
        hip: { x: 122, y: 148 },
        sL: { x: 160, y: 106 },
        eL: { x: 194, y: 102 },
        hL: { x: 224, y: 96 },
        sR: { x: 148, y: 108 },
        eR: { x: 182, y: 104 },
        hR: { x: 212, y: 98 },
        kL: { x: 184, y: 150 },
        fL: { x: 164, y: 192 },
        kR: { x: 174, y: 152 },
        fR: { x: 154, y: 192 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: 122, y: 148 }, to: { x: 154, y: 102 }, ok: true, label: 'Flat back' },
        arrows: descending
          ? [
              { from: { x: 154, y: 122 }, to: { x: 118, y: 146 }, label: 'HIPS BACK' },
              { from: { x: 170, y: 146 }, to: { x: 188, y: 150 } },
            ]
          : rising
          ? [{ from: { x: 126, y: 148 }, to: { x: 160, y: 102 }, label: 'STAND UP' }]
          : [],
        highlightJoints: ['hip', 'kL'],
        floorNote: 'Push hips back · Keep chest proud & heels grounded',
      };
      return interpolatePose(high, low, w);
    }

    case 'lunge':
    case 'forward-lunge': {
      const fwd = id === 'forward-lunge';
      const low: Pose = {
        head: { x: 168, y: 76 },
        neck: { x: 166, y: 96 },
        hip: { x: 160, y: 140 },
        sL: { x: 174, y: 100 },
        eL: { x: 186, y: 120 },
        hL: { x: 192, y: 86 },
        sR: { x: 156, y: 100 },
        eR: { x: 168, y: 120 },
        hR: { x: 174, y: 86 },
        kL: { x: 204, y: 144 },
        fL: { x: 204, y: 192 },
        kR: { x: 140, y: 186 },
        fR: { x: 96, y: 188 },
        view: 'side',
        facing: 'right',
        handMode: 'fist',
        alignment: { from: { x: 160, y: 140 }, to: { x: 166, y: 96 }, ok: true, label: 'Torso tall' },
        arrows: [
          { from: { x: fwd ? 168 : 162, y: 188 }, to: { x: fwd ? 204 : 98, y: 188 }, label: fwd ? 'STEP FWD' : 'STEP BACK' },
          { from: { x: 162, y: 104 }, to: { x: 162, y: 138 } },
        ],
        markers: [
          { pt: { x: 204, y: 192 }, label: '90° front' },
          { pt: { x: 140, y: 188 }, label: 'Soft knee' },
        ],
        highlightJoints: ['kL', 'kR'],
        floorNote: fwd ? 'Step softly forward — absorb with front heel' : 'Step back softly on ball of foot',
      };
      return interpolatePose(GUARD_SIDE, low, w);
    }

    case 'calf-raise': {
      const up: Pose = {
        ...STAND_SIDE,
        head: { x: 170, y: 34 },
        neck: { x: 170, y: 56 },
        hip: { x: 166, y: 110 },
        kL: { x: 162, y: 146 },
        fL: { x: 160, y: 180 },
        kR: { x: 174, y: 146 },
        fR: { x: 174, y: 180 },
        arrows: [{ from: { x: 198, y: 184 }, to: { x: 198, y: 146 }, label: 'RISE HIGH' }],
        highlightJoints: ['fL', 'fR'],
        floorNote: 'Pause 1s on balls of feet · Lower slowly',
      };
      return interpolatePose(STAND_SIDE, up, w);
    }

    case 'jumping-jack':
    case 'low-impact-jack': {
      const lowImp = id === 'low-impact-jack';
      const closed: Pose = {
        ...STAND_FRONT,
        hL: { x: 146, y: 130 },
        hR: { x: 194, y: 130 },
        fL: { x: 160, y: 192 },
        fR: { x: 180, y: 192 },
      };
      const open: Pose = {
        head: { x: 170, y: lowImp ? 46 : 38 },
        neck: { x: 170, y: lowImp ? 68 : 60 },
        hip: { x: 170, y: lowImp ? 122 : 114 },
        sL: { x: 147, y: lowImp ? 74 : 66 },
        eL: { x: 120, y: 46 },
        hL: { x: 148, y: 20 },
        sR: { x: 193, y: lowImp ? 74 : 66 },
        eR: { x: 220, y: 46 },
        hR: { x: 192, y: 20 },
        kL: { x: 134, y: 156 },
        fL: { x: 112, y: 192 },
        kR: { x: 206, y: 156 },
        fR: { x: 228, y: 192 },
        view: 'front',
        facing: 'front',
        handMode: 'palm',
        arrows: [
          { from: { x: 134, y: 98 }, to: { x: 118, y: 44 } },
          { from: { x: 206, y: 98 }, to: { x: 222, y: 44 } },
          { from: { x: 156, y: 188 }, to: { x: 114, y: 188 }, label: lowImp ? 'STEP' : 'OUT' },
          { from: { x: 184, y: 188 }, to: { x: 226, y: 188 } },
        ],
        floorNote: lowImp ? 'Low-impact: step one foot out at a time' : 'Land softly on balls of feet',
      };
      return interpolatePose(closed, open, w);
    }

    case 'march-in-place':
    case 'high-knees': {
      const high = id === 'high-knees';
      const liftY = high ? 104 : 126;
      const a: Pose = {
        ...STAND_SIDE,
        eL: { x: 154, y: 96 },
        hL: { x: 174, y: 80 },
        eR: { x: 184, y: 112 },
        hR: { x: 196, y: 130 },
        kL: { x: 206, y: liftY },
        fL: { x: 196, y: high ? 146 : 168 },
        fR: { x: 162, y: high ? 186 : 192 },
        arrows: [{ from: { x: 206, y: 154 }, to: { x: 206, y: liftY - 4 }, label: high ? 'DRIVE' : 'LIFT' }],
      };
      const b: Pose = {
        ...STAND_SIDE,
        eL: { x: 184, y: 112 },
        hL: { x: 196, y: 130 },
        eR: { x: 154, y: 96 },
        hR: { x: 174, y: 80 },
        kR: { x: 206, y: liftY },
        fR: { x: 196, y: high ? 146 : 168 },
        fL: { x: 162, y: high ? 186 : 192 },
      };
      return t < 0.5 ? interpolatePose(a, b, t * 2) : interpolatePose(b, a, (t - 0.5) * 2, { floorNote: high ? 'Quick light balls of feet · Pump arms' : 'Easy controlled marching pace' });
    }

    case 'butt-kicks': {
      const a: Pose = {
        ...STAND_SIDE,
        kL: { x: 166, y: 156 },
        fL: { x: 122, y: 134 },
        arrows: [{ from: { x: 154, y: 174 }, to: { x: 122, y: 132 }, curved: true, ctrl: { x: 132, y: 168 }, label: 'HEEL' }],
      };
      const b: Pose = {
        ...STAND_SIDE,
        kR: { x: 166, y: 156 },
        fR: { x: 122, y: 134 },
      };
      return t < 0.5 ? interpolatePose(a, b, t * 2) : interpolatePose(b, a, (t - 0.5) * 2, { floorNote: 'Light jog · Flick heels gently toward glutes' });
    }

    case 'lateral-shuffle':
    case 'fast-feet': {
      const shift = Math.sin(t * Math.PI * 2) * (id === 'fast-feet' ? 6 : 38);
      const bob = id === 'fast-feet' ? Math.abs(Math.sin(t * Math.PI * 4)) * 6 : Math.abs(Math.sin(t * Math.PI * 2)) * 5;
      return {
        head: { x: 170 + shift, y: 60 + bob },
        neck: { x: 170 + shift, y: 80 + bob },
        hip: { x: 170 + shift, y: 132 + bob },
        sL: { x: 147 + shift, y: 86 + bob },
        eL: { x: 136 + shift, y: 112 + bob },
        hL: { x: 152 + shift, y: 100 + bob },
        sR: { x: 193 + shift, y: 86 + bob },
        eR: { x: 204 + shift, y: 112 + bob },
        hR: { x: 188 + shift, y: 100 + bob },
        kL: { x: 140 + shift, y: 160 + bob * 0.5 },
        fL: { x: 130 + shift, y: 192 - bob * 0.6 },
        kR: { x: 200 + shift, y: 160 + bob * 0.5 },
        fR: { x: 210 + shift, y: 192 - (id === 'fast-feet' ? (6 - bob) * 0.6 : 0) },
        view: 'front',
        facing: 'front',
        handMode: 'fist',
        arrows: id === 'lateral-shuffle'
          ? [{ from: { x: 120, y: 186 }, to: { x: 220, y: 186 }, label: 'STAY LOW' }]
          : [{ from: { x: 170, y: 174 }, to: { x: 170, y: 150 }, label: 'QUICK' }],
        floorNote: id === 'lateral-shuffle' ? 'Do not cross feet · Push laterally' : 'Short rapid steps on balls of feet',
      };
    }

    case 'squat-jump': {
      const low: Pose = {
        ...STAND_SIDE,
        head: { x: 162, y: 86 },
        neck: { x: 154, y: 106 },
        hip: { x: 126, y: 150 },
        sL: { x: 156, y: 110 },
        eL: { x: 132, y: 130 },
        hL: { x: 118, y: 144 },
        sR: { x: 150, y: 112 },
        eR: { x: 128, y: 132 },
        hR: { x: 112, y: 146 },
        kL: { x: 182, y: 150 },
        kR: { x: 174, y: 152 },
      };
      const air: Pose = {
        ...STAND_SIDE,
        head: { x: 170, y: 24 },
        neck: { x: 170, y: 46 },
        hip: { x: 166, y: 100 },
        eL: { x: 166, y: 42 },
        hL: { x: 168, y: 22 },
        eR: { x: 174, y: 42 },
        hR: { x: 176, y: 22 },
        kL: { x: 162, y: 136 },
        fL: { x: 160, y: 166 },
        kR: { x: 174, y: 136 },
        fR: { x: 174, y: 166 },
        arrows: [{ from: { x: 170, y: 176 }, to: { x: 170, y: 122 }, label: 'EXPLODE' }],
      };
      if (t < 0.32) return interpolatePose(STAND_SIDE, low, t / 0.32);
      if (t < 0.6) return interpolatePose(low, air, (t - 0.32) / 0.28);
      return interpolatePose(air, STAND_SIDE, (t - 0.6) / 0.4, { floorNote: 'Land softly straight into bent knees' });
    }

    case 'burpee':
    case 'squat-thrust': {
      const noJump = id === 'squat-thrust';
      const p0 = STAND_SIDE;
      const p1: Pose = {
        head: { x: 190, y: 108 },
        neck: { x: 178, y: 126 },
        hip: { x: 132, y: 150 },
        sL: { x: 184, y: 128 },
        eL: { x: 198, y: 158 },
        hL: { x: 206, y: 190 },
        sR: { x: 174, y: 130 },
        eR: { x: 188, y: 160 },
        hR: { x: 196, y: 190 },
        kL: { x: 168, y: 156 },
        fL: { x: 146, y: 192 },
        kR: { x: 158, y: 158 },
        fR: { x: 136, y: 192 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const p2: Pose = {
        head: { x: 240, y: 118 },
        neck: { x: 218, y: 126 },
        hip: { x: 146, y: 148 },
        sL: { x: 214, y: 128 },
        eL: { x: 212, y: 160 },
        hL: { x: 210, y: 190 },
        sR: { x: 206, y: 130 },
        eR: { x: 204, y: 162 },
        hR: { x: 202, y: 190 },
        kL: { x: 102, y: 168 },
        fL: { x: 64, y: 190 },
        kR: { x: 106, y: 170 },
        fR: { x: 68, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: 64, y: 188 }, to: { x: 218, y: 126 }, ok: true, label: 'Strong plank' },
      };
      const p3: Pose = noJump
        ? p0
        : {
            ...STAND_SIDE,
            head: { x: 170, y: 34 },
            neck: { x: 170, y: 54 },
            hip: { x: 166, y: 108 },
            eL: { x: 162, y: 40 },
            hL: { x: 164, y: 18 },
            eR: { x: 176, y: 40 },
            hR: { x: 176, y: 18 },
            fL: { x: 160, y: 178 },
            fR: { x: 174, y: 178 },
            arrows: [{ from: { x: 170, y: 174 }, to: { x: 170, y: 128 }, label: 'UP' }],
          };
      if (t < 0.25) return interpolatePose(p0, p1, t / 0.25);
      if (t < 0.5) return interpolatePose(p1, p2, (t - 0.25) / 0.25);
      if (t < 0.76) return interpolatePose(p2, p1, (t - 0.5) / 0.26);
      return interpolatePose(p1, p3, (t - 0.76) / 0.24, { floorNote: noJump ? 'Step feet back softly — stand tall' : 'Step back safely instead of jumping if tired' });
    }

    case 'skipping-rope': {
      const hop = Math.sin(t * Math.PI * 2);
      const lift = Math.max(0, hop) * 14;
      const wristY = 114 + Math.cos(t * Math.PI * 2) * 5;
      return {
        head: { x: 170, y: 46 - lift },
        neck: { x: 170, y: 68 - lift },
        hip: { x: 170, y: 122 - lift },
        sL: { x: 147, y: 74 - lift },
        eL: { x: 132, y: 104 - lift },
        hL: { x: 118, y: wristY - lift },
        sR: { x: 193, y: 74 - lift },
        eR: { x: 208, y: 104 - lift },
        hR: { x: 222, y: wristY - lift },
        kL: { x: 156, y: 156 - lift * 0.85 },
        fL: { x: 154, y: 192 - lift },
        kR: { x: 184, y: 156 - lift * 0.85 },
        fR: { x: 186, y: 192 - lift },
        view: 'front',
        facing: 'front',
        handMode: 'fist',
        ropePhase: t,
        floorNote: 'Small 1–2 cm hops · Turn rope with wrists, not shoulders',
      };
    }

    default:
      return STAND_SIDE;
  }
}

function solveStrikingPose(id: AnimationId, t: number, view: 'side' | 'front'): Pose {
  const w = wave(t);
  const gBase = view === 'front' ? GUARD_FRONT : GUARD_SIDE;

  switch (id) {
    case 'fighting-stance': {
      const bounce = Math.sin(t * Math.PI * 2) * 2.5;
      return {
        ...gBase,
        head: { x: gBase.head.x, y: gBase.head.y + bounce },
        neck: { x: gBase.neck.x, y: gBase.neck.y + bounce },
        hip: { x: gBase.hip.x, y: gBase.hip.y + bounce * 0.7 },
        sL: { x: gBase.sL.x, y: gBase.sL.y + bounce },
        eL: { x: gBase.eL.x, y: gBase.eL.y + bounce },
        hL: { x: gBase.hL.x, y: gBase.hL.y + bounce },
        sR: { x: gBase.sR.x, y: gBase.sR.y + bounce },
        eR: { x: gBase.eR.x, y: gBase.eR.y + bounce },
        hR: { x: gBase.hR.x, y: gBase.hR.y + bounce },
        highlightJoints: ['hL', 'hR', 'fL', 'fR'],
        floorNote: view === 'front' ? 'Railroad-track shoulder width' : 'Weight balanced 50/50 · Chin tucked',
      };
    }

    case 'guard-position':
    case 'high-guard': {
      const low: Pose = {
        ...gBase,
        eL: { x: gBase.eL.x - 4, y: gBase.eL.y + 16 },
        hL: { x: gBase.hL.x + 2, y: gBase.hL.y + 26 },
        eR: { x: gBase.eR.x - 4, y: gBase.eR.y + 16 },
        hR: { x: gBase.hR.x + 2, y: gBase.hR.y + 26 },
      };
      const tight: Pose =
        id === 'high-guard'
          ? {
              ...gBase,
              eL: { x: view === 'front' ? 156 : 186, y: 86 },
              hL: { x: view === 'front' ? 158 : 184, y: 48 },
              eR: { x: view === 'front' ? 184 : 166, y: 88 },
              hR: { x: view === 'front' ? 182 : 166, y: 50 },
              arrows: [{ from: { x: gBase.head.x, y: 92 }, to: { x: gBase.head.x, y: 54 }, label: 'HIGH GUARD' }],
              highlightJoints: ['hL', 'hR', 'eL', 'eR'],
            }
          : {
              ...gBase,
              arrows: [{ from: { x: gBase.hL.x + 8, y: 88 }, to: { x: gBase.hL.x + 2, y: 60 }, label: 'GLOVES UP' }],
              highlightJoints: ['hL', 'hR'],
            };
      return interpolatePose(low, tight, w, { floorNote: 'Hands at cheekbones · Elbows guard ribs' });
    }

    case 'footwork': {
      const shift = Math.sin(t * Math.PI * 2) * 32;
      const move = (p: Pt): Pt => ({ x: p.x + shift, y: p.y });
      return {
        ...gBase,
        head: move(gBase.head),
        neck: move(gBase.neck),
        hip: move(gBase.hip),
        sL: move(gBase.sL),
        eL: move(gBase.eL),
        hL: move(gBase.hL),
        sR: move(gBase.sR),
        eR: move(gBase.eR),
        hR: move(gBase.hR),
        kL: move(gBase.kL),
        fL: move(gBase.fL),
        kR: move(gBase.kR),
        fR: move(gBase.fR),
        arrows: [
          {
            from: { x: 120, y: 184 },
            to: { x: shift >= 0 ? 225 : 115, y: 184 },
            label: shift >= 0 ? 'LEAD FOOT FIRST' : 'REAR FOOT FIRST',
          },
        ],
        markers: [],
        floorNote: 'Push off opposite foot · Never cross feet',
      };
    }

    case 'jab': {
      const extend: Pose =
        view === 'front'
          ? {
              ...GUARD_FRONT,
              sL: { x: 147, y: 74 },
              eL: { x: 152, y: 66 },
              hL: { x: 164, y: 58 },
              hR: { x: 184, y: 60 },
              highlightJoints: ['hL', 'hR'],
              arrows: [{ from: { x: 148, y: 78 }, to: { x: 166, y: 46 }, label: 'JAB STRAIGHT' }],
            }
          : {
              ...GUARD_SIDE,
              head: { x: 170, y: 53 },
              sL: { x: 188, y: 74 },
              eL: { x: 234, y: 68 },
              hL: { x: 280, y: 63 },
              hR: { x: 172, y: 60 },
              fL: { x: 204, y: 192 },
              arrows: [{ from: { x: 194, y: 63 }, to: { x: 282, y: 63 }, label: 'JAB' }],
              highlightJoints: ['sL', 'hL', 'hR'],
            };
      const jabWave =
        t < 0.12 ? 0 : t < 0.45 ? (t - 0.12) / 0.33 : t < 0.72 ? 1 : t < 0.92 ? 1 - (t - 0.72) / 0.2 : 0;
      const out = interpolatePose(gBase, extend, jabWave);
      out.arrows =
        jabWave > 0.35
          ? t > 0.72
            ? [{ from: { x: 274, y: 63 }, to: { x: 194, y: 63 }, label: 'SNAP BACK' }]
            : extend.arrows
          : [];
      out.floorNote = 'Rear hand stays glued to cheek while jab extends';
      return out;
    }

    case 'cross': {
      const extend: Pose =
        view === 'front'
          ? {
              ...GUARD_FRONT,
              sR: { x: 190, y: 74 },
              eR: { x: 186, y: 66 },
              hR: { x: 174, y: 58 },
              hL: { x: 156, y: 60 },
              highlightJoints: ['hR', 'hip', 'fR'],
              arrows: [{ from: { x: 192, y: 122 }, to: { x: 154, y: 122 }, curved: true, ctrl: { x: 172, y: 138 }, label: 'TURN HIP' }],
            }
          : {
              ...GUARD_SIDE,
              head: { x: 176, y: 55 },
              hip: { x: 168, y: 120 },
              sR: { x: 188, y: 74 },
              eR: { x: 238, y: 68 },
              hR: { x: 286, y: 63 },
              sL: { x: 158, y: 78 },
              eL: { x: 168, y: 100 },
              hL: { x: 176, y: 60 },
              kR: { x: 146, y: 154 },
              fR: { x: 126, y: 184 },
              arrows: [
                { from: { x: 178, y: 63 }, to: { x: 288, y: 63 }, label: 'CROSS' },
                { from: { x: 118, y: 184 }, to: { x: 142, y: 174 }, curved: true, ctrl: { x: 136, y: 194 }, label: 'PIVOT' },
              ],
              highlightJoints: ['sR', 'hip', 'fR'],
            };
      const crossWave =
        t < 0.14 ? 0 : t < 0.46 ? (t - 0.14) / 0.32 : t < 0.74 ? 1 : t < 0.92 ? 1 - (t - 0.74) / 0.18 : 0;
      const out = interpolatePose(gBase, extend, crossWave);
      out.arrows = crossWave > 0.35 ? extend.arrows : [];
      out.floorNote = 'Pivot rear heel · Drive power from hip, not arm';
      return out;
    }

    case 'lead-hook':
    case 'rear-hook': {
      const rear = id === 'rear-hook';
      const hookPose: Pose =
        view === 'front'
          ? {
              ...GUARD_FRONT,
              sL: rear ? GUARD_FRONT.sL : { x: 146, y: 76 },
              eL: rear ? GUARD_FRONT.eL : { x: 118, y: 66 },
              hL: rear ? { x: 156, y: 60 } : { x: 176, y: 62 },
              sR: rear ? { x: 194, y: 76 } : GUARD_FRONT.sR,
              eR: rear ? { x: 222, y: 66 } : GUARD_FRONT.eR,
              hR: rear ? { x: 164, y: 62 } : { x: 184, y: 60 },
              arrows: [
                rear
                  ? { from: { x: 214, y: 66 }, to: { x: 164, y: 62 }, curved: true, ctrl: { x: 204, y: 42 }, label: 'HOOK ARC' }
                  : { from: { x: 126, y: 66 }, to: { x: 176, y: 62 }, curved: true, ctrl: { x: 136, y: 42 }, label: 'HOOK ARC' },
              ],
              highlightJoints: rear ? ['eR', 'hip'] : ['eL', 'hip'],
            }
          : {
              ...GUARD_SIDE,
              head: { x: 168, y: 54 },
              sL: rear ? { x: 158, y: 76 } : { x: 186, y: 72 },
              eL: rear ? { x: 170, y: 100 } : { x: 220, y: 66 },
              hL: rear ? { x: 176, y: 60 } : { x: 238, y: 62 },
              sR: rear ? { x: 186, y: 72 } : { x: 154, y: 78 },
              eR: rear ? { x: 220, y: 66 } : { x: 166, y: 100 },
              hR: rear ? { x: 242, y: 62 } : { x: 172, y: 60 },
              fL: rear ? GUARD_SIDE.fL : { x: 194, y: 186 },
              fR: rear ? { x: 124, y: 184 } : GUARD_SIDE.fR,
              arrows: [{ from: { x: 198, y: 72 }, to: { x: 244, y: 62 }, curved: true, ctrl: { x: 230, y: 42 }, label: rear ? 'REAR HOOK' : 'LEAD HOOK' }],
              highlightJoints: rear ? ['eR', 'fR'] : ['eL', 'fL'],
            };
      const hookWave =
        t < 0.14 ? 0 : t < 0.46 ? (t - 0.14) / 0.32 : t < 0.72 ? 1 : t < 0.92 ? 1 - (t - 0.72) / 0.2 : 0;
      const out = interpolatePose(gBase, hookPose, hookWave);
      out.arrows = hookWave > 0.35 ? hookPose.arrows : [];
      out.floorNote = 'Elbow bent ~90° · Pivot foot and turn hips horizontally';
      return out;
    }

    case 'jab-cross-combo':
    case 'jab-cross-hook': {
      const hasHook = id === 'jab-cross-hook';
      const jPose: Pose = {
        ...GUARD_SIDE,
        head: { x: 170, y: 53 },
        sL: { x: 188, y: 74 },
        eL: { x: 234, y: 68 },
        hL: { x: 280, y: 63 },
        hR: { x: 172, y: 60 },
        arrows: [{ from: { x: 194, y: 63 }, to: { x: 280, y: 63 }, label: '1 · JAB' }],
        highlightJoints: ['hL'],
      };
      const cPose: Pose = {
        ...GUARD_SIDE,
        head: { x: 176, y: 55 },
        sR: { x: 188, y: 74 },
        eR: { x: 238, y: 68 },
        hR: { x: 286, y: 63 },
        hL: { x: 174, y: 60 },
        fR: { x: 126, y: 184 },
        arrows: [{ from: { x: 178, y: 63 }, to: { x: 286, y: 63 }, label: '2 · CROSS' }],
        highlightJoints: ['hR', 'fR'],
      };
      const hPose: Pose = {
        ...GUARD_SIDE,
        head: { x: 168, y: 54 },
        sL: { x: 186, y: 72 },
        eL: { x: 222, y: 66 },
        hL: { x: 238, y: 62 },
        hR: { x: 172, y: 60 },
        fL: { x: 194, y: 186 },
        arrows: [{ from: { x: 196, y: 72 }, to: { x: 242, y: 62 }, curved: true, ctrl: { x: 228, y: 42 }, label: '3 · HOOK' }],
        highlightJoints: ['eL', 'fL'],
      };
      if (!hasHook) {
        if (t < 0.24) return interpolatePose(GUARD_SIDE, jPose, t / 0.24);
        if (t < 0.35) return jPose;
        if (t < 0.5) return interpolatePose(jPose, GUARD_SIDE, (t - 0.35) / 0.15);
        if (t < 0.72) return interpolatePose(GUARD_SIDE, cPose, (t - 0.5) / 0.22);
        if (t < 0.82) return cPose;
        return interpolatePose(cPose, GUARD_SIDE, (t - 0.82) / 0.18, { floorNote: 'Rhythm: 1 → 2 → Reset Guard' });
      }
      if (t < 0.18) return interpolatePose(GUARD_SIDE, jPose, t / 0.18);
      if (t < 0.27) return jPose;
      if (t < 0.44) return interpolatePose(jPose, cPose, (t - 0.27) / 0.17);
      if (t < 0.54) return cPose;
      if (t < 0.72) return interpolatePose(cPose, hPose, (t - 0.54) / 0.18);
      if (t < 0.82) return hPose;
      return interpolatePose(hPose, GUARD_SIDE, (t - 0.82) / 0.18, { floorNote: 'Rhythm: 1 (Jab) → 2 (Cross) → 3 (Hook)' });
    }

    case 'slip-defense': {
      const slipL: Pose = {
        ...gBase,
        head: { x: gBase.head.x - 18, y: gBase.head.y + 10 },
        neck: { x: gBase.neck.x - 12, y: gBase.neck.y + 8 },
        hip: { x: gBase.hip.x - 4, y: gBase.hip.y + 6 },
        hL: { x: gBase.hL.x - 14, y: gBase.hL.y + 8 },
        hR: { x: gBase.hR.x - 14, y: gBase.hR.y + 8 },
        kL: { x: gBase.kL.x, y: gBase.kL.y + 5 },
        kR: { x: gBase.kR.x, y: gBase.kR.y + 5 },
        arrows: [{ from: { x: gBase.head.x, y: 40 }, to: { x: gBase.head.x - 20, y: 50 }, label: 'SLIP L' }],
      };
      const slipR: Pose = {
        ...gBase,
        head: { x: gBase.head.x + 18, y: gBase.head.y + 10 },
        neck: { x: gBase.neck.x + 12, y: gBase.neck.y + 8 },
        hip: { x: gBase.hip.x + 4, y: gBase.hip.y + 6 },
        hL: { x: gBase.hL.x + 14, y: gBase.hL.y + 8 },
        hR: { x: gBase.hR.x + 14, y: gBase.hR.y + 8 },
        kL: { x: gBase.kL.x, y: gBase.kL.y + 5 },
        kR: { x: gBase.kR.x, y: gBase.kR.y + 5 },
        arrows: [{ from: { x: gBase.head.x, y: 40 }, to: { x: gBase.head.x + 20, y: 50 }, label: 'SLIP R' }],
      };
      return t < 0.5
        ? interpolatePose(gBase, slipR, wave(t * 2))
        : interpolatePose(gBase, slipL, wave((t - 0.5) * 2), { floorNote: 'Small shift off centerline · Eyes stay forward' });
    }

    case 'duck-level-change': {
      const duck: Pose = {
        ...gBase,
        head: { x: gBase.head.x, y: 78 },
        neck: { x: gBase.neck.x, y: 98 },
        hip: { x: gBase.hip.x - 4, y: 146 },
        sL: { x: gBase.sL.x, y: 102 },
        eL: { x: gBase.eL.x, y: 122 },
        hL: { x: gBase.hL.x, y: 84 },
        sR: { x: gBase.sR.x, y: 102 },
        eR: { x: gBase.eR.x, y: 122 },
        hR: { x: gBase.hR.x, y: 84 },
        kL: { x: gBase.kL.x + 4, y: 162 },
        kR: { x: gBase.kR.x - 4, y: 164 },
        arrows: [{ from: { x: gBase.head.x, y: 44 }, to: { x: gBase.head.x, y: 78 }, label: 'BEND KNEES' }],
        highlightJoints: ['kL', 'kR', 'hL', 'hR'],
      };
      return interpolatePose(gBase, duck, w, { floorNote: 'Bend knees — never bow head down' });
    }

    case 'teep': {
      const chamber: Pose = {
        ...GUARD_SIDE,
        head: { x: 152, y: 54 },
        neck: { x: 152, y: 74 },
        hip: { x: 150, y: 120 },
        kL: { x: 198, y: 108 },
        fL: { x: 188, y: 144 },
        kR: { x: 140, y: 156 },
        fR: { x: 138, y: 192 },
        arrows: [{ from: { x: 192, y: 166 }, to: { x: 198, y: 108 }, label: 'CHAMBER' }],
        highlightJoints: ['kL', 'hip'],
      };
      const push: Pose = {
        ...GUARD_SIDE,
        head: { x: 142, y: 58 },
        neck: { x: 144, y: 78 },
        hip: { x: 150, y: 120 },
        sL: { x: 162, y: 82 },
        eL: { x: 164, y: 112 },
        hL: { x: 184, y: 120 },
        kL: { x: 208, y: 112 },
        fL: { x: 266, y: 108 },
        kR: { x: 142, y: 156 },
        fR: { x: 138, y: 192 },
        arrows: [{ from: { x: 196, y: 110 }, to: { x: 268, y: 108 }, label: 'PUSH BALL OF FOOT' }],
        highlightJoints: ['fL', 'hip'],
      };
      if (t < 0.28) return interpolatePose(GUARD_SIDE, chamber, t / 0.28);
      if (t < 0.56) return interpolatePose(chamber, push, (t - 0.28) / 0.28);
      if (t < 0.78) return interpolatePose(push, chamber, (t - 0.56) / 0.22);
      return interpolatePose(chamber, GUARD_SIDE, (t - 0.78) / 0.22, { floorNote: 'Controlled balance · Zero wall contact' });
    }

    case 'roundhouse-prep': {
      const turn: Pose = {
        ...GUARD_SIDE,
        head: { x: 158, y: 54 },
        hip: { x: 158, y: 118 },
        sR: { x: 150, y: 82 },
        eR: { x: 126, y: 110 },
        hR: { x: 118, y: 134 },
        hL: { x: 184, y: 60 },
        kR: { x: 212, y: 116 },
        fR: { x: 248, y: 108 },
        kL: { x: 152, y: 156 },
        fL: { x: 148, y: 188 },
        arrows: [
          { from: { x: 154, y: 188 }, to: { x: 138, y: 174 }, curved: true, ctrl: { x: 140, y: 196 }, label: 'PIVOT' },
          { from: { x: 192, y: 142 }, to: { x: 252, y: 104 }, curved: true, ctrl: { x: 234, y: 136 }, label: 'HIP ARC' },
        ],
        highlightJoints: ['fL', 'hip', 'kR'],
      };
      return interpolatePose(GUARD_SIDE, turn, w, { floorNote: 'Turn standing foot 45–90° · Keep opposite hand high' });
    }

    case 'knee-strike': {
      const up: Pose = {
        ...GUARD_SIDE,
        head: { x: 152, y: 54 },
        neck: { x: 154, y: 74 },
        hip: { x: 162, y: 118 },
        sR: { x: 148, y: 82 },
        eR: { x: 124, y: 110 },
        hR: { x: 118, y: 138 },
        hL: { x: 184, y: 60 },
        kR: { x: 214, y: 104 },
        fR: { x: 178, y: 136 },
        kL: { x: 156, y: 156 },
        fL: { x: 154, y: 188 },
        arrows: [{ from: { x: 164, y: 152 }, to: { x: 214, y: 104 }, label: 'DRIVE KNEE' }],
        highlightJoints: ['kR', 'hL'],
      };
      return interpolatePose(GUARD_SIDE, up, w, { floorNote: 'Point toes down · Keep lead hand guarding chin' });
    }

    case 'balance-pivot': {
      const piv: Pose = {
        ...GUARD_SIDE,
        head: { x: 158, y: 54 },
        hip: { x: 158, y: 120 },
        kR: { x: 204, y: 118 },
        fR: { x: 204, y: 154 },
        kL: { x: 150, y: 156 },
        fL: { x: 146, y: 192 },
        arrows: [{ from: { x: 156, y: 190 }, to: { x: 134, y: 178 }, curved: true, ctrl: { x: 140, y: 200 }, label: 'PIVOT FOOT' }],
        highlightJoints: ['fL', 'hip'],
      };
      return interpolatePose(GUARD_SIDE, piv, w, { floorNote: 'Smooth ball-of-foot pivot protects standing knee' });
    }

    default:
      return gBase;
  }
}

function solveGrapplingMobilityPose(id: AnimationId, t: number, view: 'side' | 'front'): Pose {
  const w = wave(t);
  const breathe = Math.sin(t * Math.PI * 2) * 2.5;

  switch (id) {
    case 'wrestling-stance':
    case 'stance-motion': {
      const shift = id === 'stance-motion' ? Math.sin(t * Math.PI * 2) * 28 : 0;
      const base: Pose = {
        head: { x: 176 + shift, y: 76 + (shift ? 0 : breathe) },
        neck: { x: 168 + shift, y: 94 },
        hip: { x: 138 + shift, y: 138 + (shift ? 0 : breathe * 0.7) },
        sL: { x: 176 + shift, y: 98 },
        eL: { x: 194 + shift, y: 118 },
        hL: { x: 214 + shift, y: 106 },
        sR: { x: 154 + shift, y: 98 },
        eR: { x: 170 + shift, y: 120 },
        hR: { x: 192 + shift, y: 110 },
        kL: { x: 186 + shift, y: 156 },
        fL: { x: 192 + shift, y: 192 },
        kR: { x: 128 + shift, y: 160 },
        fR: { x: 114 + shift, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: 138 + shift, y: 138 }, to: { x: 168 + shift, y: 94 }, ok: true, label: 'Flat back · Eyes forward' },
        arrows: shift !== 0 ? [{ from: { x: 130, y: 186 }, to: { x: shift > 0 ? 222 : 112, y: 186 }, label: 'GLIDE LOW' }] : [],
        floorNote: 'Staggered low athletic base · Elbows in',
      };
      return base;
    }

    case 'level-change':
    case 'penetration-step': {
      const high: Pose = {
        head: { x: 176, y: 74 },
        neck: { x: 168, y: 92 },
        hip: { x: 138, y: 134 },
        sL: { x: 176, y: 96 },
        eL: { x: 194, y: 116 },
        hL: { x: 212, y: 104 },
        sR: { x: 154, y: 96 },
        eR: { x: 170, y: 118 },
        hR: { x: 190, y: 108 },
        kL: { x: 186, y: 154 },
        fL: { x: 192, y: 192 },
        kR: { x: 128, y: 158 },
        fR: { x: 114, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const deep: Pose =
        id === 'penetration-step'
          ? {
              ...high,
              head: { x: 210, y: 106 },
              neck: { x: 202, y: 124 },
              hip: { x: 176, y: 158 },
              sL: { x: 208, y: 128 },
              eL: { x: 224, y: 146 },
              hL: { x: 244, y: 132 },
              kL: { x: 220, y: 188 },
              fL: { x: 182, y: 190 },
              kR: { x: 136, y: 172 },
              fR: { x: 102, y: 190 },
              arrows: [{ from: { x: 170, y: 120 }, to: { x: 226, y: 154 }, label: 'STEP & DROP' }],
              highlightJoints: ['kL', 'hip'],
            }
          : {
              ...high,
              head: { x: 176, y: 104 },
              neck: { x: 168, y: 122 },
              hip: { x: 140, y: 160 },
              sL: { x: 176, y: 126 },
              eL: { x: 194, y: 144 },
              hL: { x: 214, y: 132 },
              sR: { x: 156, y: 126 },
              eR: { x: 172, y: 146 },
              hR: { x: 192, y: 136 },
              kL: { x: 192, y: 164 },
              fL: { x: 194, y: 192 },
              kR: { x: 124, y: 178 },
              fR: { x: 108, y: 190 },
              arrows: [{ from: { x: 168, y: 76 }, to: { x: 168, y: 108 }, label: 'DROP ELEVATOR' }],
              highlightJoints: ['hip', 'kL', 'kR'],
            };
      return interpolatePose(high, deep, w, {
        floorNote: id === 'penetration-step' ? 'Slow footwork preparation — soft knee touch only' : 'Drop vertically with knees — keep chest upright',
      });
    }

    case 'sprawl-slow': {
      const start: Pose = {
        head: { x: 176, y: 78 },
        neck: { x: 168, y: 96 },
        hip: { x: 138, y: 138 },
        sL: { x: 176, y: 100 },
        eL: { x: 194, y: 120 },
        hL: { x: 214, y: 112 },
        sR: { x: 154, y: 100 },
        eR: { x: 170, y: 122 },
        hR: { x: 192, y: 114 },
        kL: { x: 186, y: 156 },
        fL: { x: 192, y: 192 },
        kR: { x: 128, y: 160 },
        fR: { x: 114, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const ext: Pose = {
        head: { x: 238, y: 114 },
        neck: { x: 216, y: 128 },
        hip: { x: 138, y: 162 },
        sL: { x: 214, y: 132 },
        eL: { x: 212, y: 162 },
        hL: { x: 210, y: 190 },
        sR: { x: 204, y: 134 },
        eR: { x: 202, y: 164 },
        hR: { x: 200, y: 190 },
        kL: { x: 96, y: 174 },
        fL: { x: 56, y: 190 },
        kR: { x: 100, y: 176 },
        fR: { x: 60, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        arrows: [{ from: { x: 128, y: 168 }, to: { x: 60, y: 184 }, label: 'STEP WIDE BACK' }],
        highlightJoints: ['hip', 'hL'],
      };
      return interpolatePose(start, ext, w, { floorNote: 'Wide controlled plank · NEVER slam hips on hard floor' });
    }

    case 'hip-escape': {
      const start: Pose = {
        head: { x: 104, y: 172 },
        neck: { x: 122, y: 176 },
        hip: { x: 182, y: 182 },
        sL: { x: 126, y: 174 },
        eL: { x: 146, y: 152 },
        hL: { x: 162, y: 146 },
        sR: { x: 132, y: 178 },
        eR: { x: 154, y: 158 },
        hR: { x: 168, y: 150 },
        kL: { x: 220, y: 140 },
        fL: { x: 240, y: 190 },
        kR: { x: 226, y: 142 },
        fR: { x: 246, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const shrimp: Pose = {
        ...start,
        head: { x: 112, y: 162 },
        neck: { x: 126, y: 166 },
        hip: { x: 148, y: 156 },
        kL: { x: 204, y: 144 },
        kR: { x: 210, y: 148 },
        arrows: [{ from: { x: 182, y: 180 }, to: { x: 142, y: 154 }, label: 'PUSH HIPS OUT' }],
        highlightJoints: ['hip', 'fL'],
      };
      return interpolatePose(start, shrimp, w, { floorNote: 'Solo mat drill · Roll onto shoulder, keep elbows tucked' });
    }

    case 'technical-standup': {
      const seated: Pose = {
        head: { x: 116, y: 124 },
        neck: { x: 124, y: 140 },
        hip: { x: 158, y: 184 },
        sL: { x: 126, y: 144 },
        eL: { x: 144, y: 122 },
        hL: { x: 162, y: 108 },
        sR: { x: 118, y: 146 },
        eR: { x: 98, y: 168 },
        hR: { x: 88, y: 190 },
        kL: { x: 196, y: 146 },
        fL: { x: 214, y: 190 },
        kR: { x: 200, y: 184 },
        fR: { x: 238, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
      };
      const lifted: Pose = {
        ...seated,
        hip: { x: 148, y: 146 },
        kR: { x: 124, y: 166 },
        fR: { x: 94, y: 190 },
        arrows: [{ from: { x: 216, y: 186 }, to: { x: 94, y: 186 }, curved: true, ctrl: { x: 152, y: 158 }, label: 'THREAD BACK' }],
        highlightJoints: ['hL', 'hR', 'hip'],
      };
      return interpolatePose(seated, lifted, w, { floorNote: 'Shield face with top hand · Pull bottom leg behind you' });
    }

    case 'judo-stance':
    case 'tai-sabaki': {
      const pivot = id === 'tai-sabaki';
      const step: Pose = {
        ...STAND_FRONT,
        head: { x: 170, y: 50 },
        hip: { x: 170, y: 126 },
        hL: { x: pivot ? 128 : 138, y: 98 },
        hR: { x: pivot ? 204 : 202, y: 98 },
        kL: { x: pivot ? 142 : 146, y: 158 },
        fL: { x: pivot ? 132 : 142, y: 192 },
        kR: { x: pivot ? 196 : 194, y: 158 },
        fR: { x: pivot ? 208 : 198, y: 192 },
        arrows: pivot
          ? [{ from: { x: 138, y: 182 }, to: { x: 204, y: 172 }, curved: true, ctrl: { x: 170, y: 200 }, label: 'TURN 90°' }]
          : [],
        floorNote: pivot ? 'Pivot smoothly on ball of lead foot — stay centered' : 'Balanced upright posture · Soft knees',
      };
      return interpolatePose(STAND_FRONT, step, pivot ? w : 0.4);
    }

    case 'cat-cow': {
      const cow: Pose = {
        head: { x: 236, y: 108 },
        neck: { x: 214, y: 124 },
        hip: { x: 134, y: 124 },
        sL: { x: 212, y: 128 },
        eL: { x: 212, y: 160 },
        hL: { x: 212, y: 190 },
        sR: { x: 204, y: 130 },
        eR: { x: 204, y: 162 },
        hR: { x: 204, y: 190 },
        kL: { x: 132, y: 188 },
        fL: { x: 96, y: 190 },
        kR: { x: 126, y: 190 },
        fR: { x: 90, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        arrows: [{ from: { x: 174, y: 118 }, to: { x: 174, y: 146 }, label: 'ARCH DOWN' }],
      };
      const cat: Pose = {
        ...cow,
        head: { x: 226, y: 144 },
        neck: { x: 212, y: 126 },
        hip: { x: 138, y: 132 },
        arrows: [{ from: { x: 174, y: 136 }, to: { x: 174, y: 98 }, label: 'ROUND UP' }],
      };
      return interpolatePose(cow, cat, w, { floorNote: 'Exhale rounding up · Inhale lengthening chest forward' });
    }

    case 'hip-mobility':
    case 'deep-squat-hold':
    case 'glute-stretch': {
      if (id === 'deep-squat-hold') {
        return {
          ...STAND_FRONT,
          head: { x: 170, y: 98 },
          neck: { x: 170, y: 116 },
          hip: { x: 170, y: 168 },
          eL: { x: 146, y: 144 },
          hL: { x: 168, y: 132 },
          eR: { x: 194, y: 144 },
          hR: { x: 172, y: 132 },
          kL: { x: 116, y: 148 },
          fL: { x: 128, y: 192 },
          kR: { x: 224, y: 148 },
          fR: { x: 212, y: 192 },
          markers: [{ pt: { x: 170, y: 192 }, label: 'Heels down if possible' }],
          floorNote: 'Gentle elbows push knees wide · Relax hips',
        };
      }
      if (id === 'glute-stretch') {
        return {
          head: { x: 96, y: 172 },
          neck: { x: 116, y: 176 },
          hip: { x: 182, y: 182 },
          sL: { x: 122, y: 174 },
          eL: { x: 158, y: 158 },
          hL: { x: 192, y: 146 },
          sR: { x: 128, y: 176 },
          eR: { x: 164, y: 160 },
          hR: { x: 198, y: 148 },
          kL: { x: 214, y: 136 },
          fL: { x: 236, y: 190 },
          kR: { x: 204, y: 126 },
          fR: { x: 216, y: 156 },
          view: 'side',
          facing: 'right',
          handMode: 'palm',
          floorNote: 'Figure-4 stretch · Keep gentle tension, zero knee pain',
        };
      }
      const left: Pose = {
        head: { x: 170, y: 78 },
        neck: { x: 170, y: 98 },
        hip: { x: 170, y: 154 },
        sL: { x: 148, y: 104 },
        eL: { x: 132, y: 140 },
        hL: { x: 126, y: 176 },
        sR: { x: 192, y: 104 },
        eR: { x: 208, y: 140 },
        hR: { x: 214, y: 176 },
        kL: { x: 116, y: 178 },
        fL: { x: 152, y: 190 },
        kR: { x: 214, y: 178 },
        fR: { x: 252, y: 188 },
        view: 'front',
        facing: 'front',
        handMode: 'palm',
      };
      const right: Pose = {
        ...left,
        kL: { x: 126, y: 178 },
        fL: { x: 88, y: 188 },
        kR: { x: 224, y: 178 },
        fR: { x: 188, y: 190 },
      };
      return interpolatePose(left, right, w, { floorNote: '90/90 windshield wipers · Move gently inside comfort' });
    }

    case 'hip-flexor-stretch':
    case 'worlds-greatest-stretch': {
      const wgs = id === 'worlds-greatest-stretch';
      const base: Pose = {
        head: { x: wgs ? 196 : 164, y: wgs ? 92 : 76 },
        neck: { x: wgs ? 186 : 162, y: wgs ? 110 : 96 },
        hip: { x: 154, y: 146 },
        sL: { x: wgs ? 188 : 166, y: wgs ? 114 : 100 },
        eL: { x: wgs ? 188 : 168, y: wgs ? 74 : 126 },
        hL: { x: wgs ? 188 : 168, y: wgs ? 38 : 140 },
        sR: { x: wgs ? 180 : 158, y: wgs ? 116 : 102 },
        eR: { x: wgs ? 190 : 162, y: wgs ? 156 : 128 },
        hR: { x: wgs ? 194 : 164, y: wgs ? 190 : 142 },
        kL: { x: 206, y: 148 },
        fL: { x: 206, y: 192 },
        kR: { x: 126, y: wgs ? 174 : 190 },
        fR: { x: 86, y: 190 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        arrows: wgs
          ? [{ from: { x: 188, y: 100 }, to: { x: 188, y: 38 }, curved: true, ctrl: { x: 210, y: 66 }, label: 'OPEN CHEST' }]
          : [{ from: { x: 138, y: 146 }, to: { x: 168, y: 146 }, label: 'TUCK PELVIS' }],
        floorNote: wgs ? 'Rotate upper back gently toward front knee' : 'Squeeze back glute gently — no lower-back arch',
      };
      return base;
    }

    case 'hamstring-stretch':
    case 'calf-stretch': {
      if (id === 'calf-stretch') {
        return {
          head: { x: 188, y: 60 },
          neck: { x: 184, y: 80 },
          hip: { x: 162, y: 128 },
          sL: { x: 186, y: 86 },
          eL: { x: 212, y: 88 },
          hL: { x: 236, y: 88 },
          sR: { x: 180, y: 88 },
          eR: { x: 206, y: 90 },
          hR: { x: 236, y: 92 },
          kL: { x: 196, y: 158 },
          fL: { x: 196, y: 192 },
          kR: { x: 134, y: 162 },
          fR: { x: 108, y: 192 },
          view: 'side',
          facing: 'right',
          handMode: 'palm',
          prop: 'wall',
          markers: [{ pt: { x: 108, y: 192 }, label: 'Back heel flat' }],
          floorNote: 'Gentle steady stretch — press back heel softly toward floor',
        };
      }
      return {
        head: { x: 170, y: 86 },
        neck: { x: 164, y: 106 },
        hip: { x: 142, y: 138 },
        sL: { x: 164, y: 110 },
        eL: { x: 186, y: 132 },
        hL: { x: 204, y: 148 },
        sR: { x: 156, y: 112 },
        eR: { x: 178, y: 134 },
        hR: { x: 196, y: 150 },
        kL: { x: 196, y: 168 },
        fL: { x: 222, y: 190 },
        kR: { x: 148, y: 164 },
        fR: { x: 148, y: 192 },
        view: 'side',
        facing: 'right',
        handMode: 'palm',
        alignment: { from: { x: 142, y: 138 }, to: { x: 164, y: 106 }, ok: true, label: 'Flat back hinge' },
        floorNote: 'Front toes pulled softly up · Hinge at hips',
      };
    }

    case 'shoulder-circle': {
      const ang = t * Math.PI * 2;
      const dx = Math.cos(ang) * 20;
      const dy = Math.sin(ang) * 18;
      return {
        ...STAND_FRONT,
        eL: { x: 122 + dx * 0.5, y: 86 + dy * 0.5 },
        hL: { x: 96 + dx, y: 80 + dy },
        eR: { x: 218 - dx * 0.5, y: 86 + dy * 0.5 },
        hR: { x: 244 - dx, y: 80 + dy },
        arrows: [
          { from: { x: 92, y: 66 }, to: { x: 92, y: 98 }, curved: true, ctrl: { x: 76, y: 82 } },
          { from: { x: 248, y: 66 }, to: { x: 248, y: 98 }, curved: true, ctrl: { x: 264, y: 82 } },
        ],
        floorNote: 'Smooth circles · Keep shoulders away from ears',
      };
    }

    case 'wrist-mobility':
    case 'neck-mobility':
    case 'ankle-mobility':
    case 'thoracic-rotation': {
      const sway = Math.sin(t * Math.PI * 2);
      if (id === 'neck-mobility') {
        return {
          ...STAND_FRONT,
          head: { x: 170 + sway * 10, y: 48 + Math.abs(sway) * 3 },
          arrows: [{ from: { x: 146, y: 44 }, to: { x: 194, y: 44 }, curved: true, ctrl: { x: 170, y: 30 }, label: 'GENTLE' }],
          floorNote: 'Slow, pain-free circles or tilts — never force neck',
        };
      }
      if (id === 'ankle-mobility') {
        return {
          ...STAND_SIDE,
          kL: { x: 184 + sway * 16, y: 158 },
          fL: { x: 176, y: 192 },
          kR: { x: 146, y: 162 },
          fR: { x: 138, y: 192 },
          arrows: [{ from: { x: 168, y: 154 }, to: { x: 204, y: 154 }, label: 'KNEE OVER TOES' }],
          markers: [{ pt: { x: 176, y: 192 }, label: 'Heel stays down' }],
          highlightJoints: ['fL', 'kL'],
          floorNote: 'Rock knee forward gently while heel remains flat',
        };
      }
      if (id === 'thoracic-rotation') {
        return {
          ...STAND_FRONT,
          sL: { x: 150 + sway * 10, y: 74 },
          sR: { x: 190 - sway * 10, y: 74 },
          eL: { x: 138 + sway * 18, y: 88 },
          hL: { x: 170 + sway * 24, y: 82 },
          eR: { x: 202 + sway * 18, y: 88 },
          hR: { x: 170 + sway * 24, y: 86 },
          arrows: [{ from: { x: 136, y: 84 }, to: { x: 204, y: 84 }, curved: true, ctrl: { x: 170, y: 66 }, label: 'ROTATE' }],
          floorNote: 'Keep hips facing forward · Rotate upper back gently',
        };
      }
      return {
        ...STAND_FRONT,
        eL: { x: 146, y: 100 },
        hL: { x: 166 + sway * 8, y: 92 },
        eR: { x: 194, y: 100 },
        hR: { x: 174 + sway * 8, y: 92 },
        highlightJoints: ['hL', 'hR'],
        floorNote: 'Clasp hands loosely · Roll wrists gently both ways',
      };
    }

    case 'leg-swing': {
      const swing = Math.sin(t * Math.PI * 2);
      return {
        ...STAND_SIDE,
        eL: { x: 190, y: 84 },
        hL: { x: 220, y: 82 },
        kL: { x: 168 + swing * 28, y: 152 - Math.max(0, swing) * 16 },
        fL: { x: 168 + swing * 52, y: 184 - Math.abs(swing) * 34 },
        arrows: [{ from: { x: 120, y: 164 }, to: { x: 226, y: 142 }, curved: true, ctrl: { x: 170, y: 190 }, label: 'EASY SWING' }],
        floorNote: 'Hold wall for support · Controlled relaxed range',
      };
    }

    case 'walking-recovery':
    default: {
      const stride = Math.sin(t * Math.PI * 2);
      return {
        ...STAND_SIDE,
        head: { x: 170, y: 46 - Math.abs(stride) * 2 },
        eL: { x: 164 - stride * 12, y: 102 },
        hL: { x: 170 - stride * 20, y: 126 },
        eR: { x: 176 + stride * 12, y: 102 },
        hR: { x: 180 + stride * 20, y: 126 },
        kL: { x: 168 + stride * 18, y: 156 },
        fL: { x: 168 + stride * 28, y: 192 },
        kR: { x: 168 - stride * 18, y: 156 },
        fR: { x: 168 - stride * 28, y: 192 },
        floorNote: 'Easy conversational pace · Calm nasal breathing',
      };
    }
  }
}

function applyFaultVariant(base: Pose, fault: FormFaultVariant): Pose {
  const p: Pose = {
    ...base,
    head: { ...base.head },
    neck: { ...base.neck },
    hip: { ...base.hip },
    sL: { ...base.sL },
    eL: { ...base.eL },
    hL: { ...base.hL },
    sR: { ...base.sR },
    eR: { ...base.eR },
    hR: { ...base.hR },
    kL: { ...base.kL },
    fL: { ...base.fL },
    kR: { ...base.kR },
    fR: { ...base.fR },
    arrows: [],
  };

  switch (fault) {
    case 'hips-sag':
      p.hip.y = Math.min(184, p.hip.y + 24);
      p.alignment = { from: { x: p.fL.x, y: p.fL.y - 2 }, to: { x: p.neck.x, y: p.neck.y }, ok: false, label: 'Hips sagging!' };
      p.faultBadge = { pt: { x: p.hip.x, y: p.hip.y - 20 }, text: 'SAG' };
      p.highlightJoints = ['hip'];
      break;
    case 'hips-high':
      p.hip.y = Math.max(82, p.hip.y - 34);
      p.alignment = { from: { x: p.fL.x, y: p.fL.y - 2 }, to: { x: p.neck.x, y: p.neck.y }, ok: false, label: 'Hips raised too high' };
      p.faultBadge = { pt: { x: p.hip.x, y: p.hip.y - 16 }, text: 'TOO HIGH' };
      p.highlightJoints = ['hip'];
      break;
    case 'knees-in':
      p.kL.x = Math.min(162, p.kL.x + 22);
      p.kR.x = Math.max(178, p.kR.x - 22);
      p.faultBadge = { pt: { x: 170, y: 136 }, text: 'KNEES CAVE IN' };
      p.highlightJoints = ['kL', 'kR'];
      break;
    case 'back-round':
      p.head.x += 18;
      p.head.y += 14;
      p.neck.x += 14;
      p.neck.y += 10;
      p.alignment = { from: { x: p.hip.x, y: p.hip.y }, to: { x: p.neck.x, y: p.neck.y }, ok: false, label: 'Lower back rounded' };
      p.faultBadge = { pt: { x: p.hip.x + 12, y: p.hip.y - 22 }, text: 'ROUNDED' };
      p.highlightJoints = ['hip', 'neck'];
      break;
    case 'guard-drop':
      p.hL.y += 42;
      p.hR.y += 44;
      p.eL.y += 28;
      p.eR.y += 28;
      p.faultBadge = { pt: { x: p.head.x + 16, y: p.head.y }, text: 'EXPOSED CHIN' };
      p.highlightJoints = ['hL', 'hR', 'head'];
      break;
    case 'chin-up':
      p.head.y -= 10;
      p.head.x -= 6;
      p.faultBadge = { pt: { x: p.head.x + 18, y: p.head.y }, text: 'CHIN HIGH' };
      p.highlightJoints = ['head'];
      break;
    case 'lean-forward':
      p.head.x += 26;
      p.neck.x += 18;
      p.alignment = { from: { x: p.hip.x, y: p.hip.y }, to: { x: p.head.x, y: p.head.y }, ok: false, label: 'Leaning too far' };
      p.faultBadge = { pt: { x: p.head.x, y: p.head.y - 22 }, text: 'OFF BALANCE' };
      p.highlightJoints = ['head', 'hip'];
      break;
    case 'feet-cross':
      p.fL.x = 152;
      p.fR.x = 160;
      p.kL.x = 158;
      p.kR.x = 154;
      p.faultBadge = { pt: { x: 158, y: 170 }, text: 'FEET CROSSED' };
      p.highlightJoints = ['fL', 'fR'];
      break;
    case 'shrug-shoulders':
      p.sL.y -= 12;
      p.sR.y -= 12;
      p.faultBadge = { pt: { x: p.neck.x, y: p.neck.y - 16 }, text: 'SHRUGGING' };
      p.highlightJoints = ['sL', 'sR'];
      break;
    case 'overreach':
      p.head.x += 34;
      p.neck.x += 24;
      p.hR.y += 38;
      p.faultBadge = { pt: { x: p.head.x + 10, y: p.head.y - 18 }, text: 'OVERREACHING' };
      p.highlightJoints = ['head', 'hR'];
      break;
    case 'slam-hips':
      p.hip.y = 186;
      p.faultBadge = { pt: { x: p.hip.x, y: p.hip.y - 20 }, text: 'HARD DROP' };
      p.highlightJoints = ['hip'];
      break;
    case 'stiff-leg':
      p.kL.x = p.fL.x;
      p.kR.x = p.fR.x;
      p.faultBadge = { pt: { x: p.kL.x, y: p.kL.y - 16 }, text: 'LOCKED KNEES' };
      p.highlightJoints = ['kL', 'kR'];
      break;
  }

  return p;
}

export function getPoseForView(
  id: AnimationId,
  rawT: number,
  view: 'side' | 'front' = 'side',
  faultVariant?: FormFaultVariant
): Pose {
  const t = ((rawT % 1) + 1) % 1;
  let pose: Pose;

  if (
    id === 'pushup' ||
    id === 'wall-pushup' ||
    id === 'incline-pushup' ||
    id === 'knee-pushup' ||
    id === 'pike-pushup' ||
    id === 'shoulder-tap' ||
    id === 'hindu-pushup'
  ) {
    pose = solvePushupFamily(id, t, view);
  } else if (
    id === 'plank' ||
    id === 'knee-plank' ||
    id === 'side-plank' ||
    id === 'side-plank-knee' ||
    id === 'bear-hold' ||
    id === 'crab-walk' ||
    id === 'bird-dog' ||
    id === 'dead-bug' ||
    id === 'reverse-crunch' ||
    id === 'heel-tap' ||
    id === 'hollow-hold' ||
    id === 'standing-knee-raise' ||
    id === 'mountain-climber' ||
    id === 'glute-bridge' ||
    id === 'single-leg-bridge'
  ) {
    pose = solveCorePose(id, t, view);
  } else if (
    id === 'squat' ||
    id === 'sumo-squat' ||
    id === 'wall-sit' ||
    id === 'lunge' ||
    id === 'forward-lunge' ||
    id === 'calf-raise' ||
    id === 'jumping-jack' ||
    id === 'low-impact-jack' ||
    id === 'march-in-place' ||
    id === 'high-knees' ||
    id === 'butt-kicks' ||
    id === 'lateral-shuffle' ||
    id === 'fast-feet' ||
    id === 'squat-jump' ||
    id === 'burpee' ||
    id === 'squat-thrust' ||
    id === 'skipping-rope'
  ) {
    pose = solveLowerCardioPose(id, t, view);
  } else if (
    id === 'fighting-stance' ||
    id === 'guard-position' ||
    id === 'high-guard' ||
    id === 'footwork' ||
    id === 'jab' ||
    id === 'cross' ||
    id === 'lead-hook' ||
    id === 'rear-hook' ||
    id === 'jab-cross-combo' ||
    id === 'jab-cross-hook' ||
    id === 'slip-defense' ||
    id === 'duck-level-change' ||
    id === 'teep' ||
    id === 'roundhouse-prep' ||
    id === 'knee-strike' ||
    id === 'balance-pivot'
  ) {
    pose = solveStrikingPose(id, t, view);
  } else {
    pose = solveGrapplingMobilityPose(id, t, view);
  }

  if (faultVariant) {
    return applyFaultVariant(pose, faultVariant);
  }

  return pose;
}
