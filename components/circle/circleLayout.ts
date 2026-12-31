export interface CirclePoint {
  x: number;
  y: number;
  ring: 'inner' | 'outer' | 'single';
}

export interface CircleLayout {
  size: number;
  avatar: number;
  dense: boolean;
  visible: number;
  hidden: number;
  points: CirclePoint[];
  more: CirclePoint | null;
}

const SIZE = 336;

function place(count: number, radius: number, cx: number, cy: number, ring: CirclePoint['ring'], offset = -Math.PI / 2): CirclePoint[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = offset + (Math.PI * 2 * index) / Math.max(count, 1);
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle), ring };
  });
}

/** Places circle nodes so a busy graph stays readable on a phone. */
export function layoutCircle(count: number): CircleLayout {
  const size = SIZE;
  const cx = size / 2;
  const cy = size / 2;
  if (count <= 6) {
    return {
      size,
      avatar: count <= 3 ? 52 : 40,
      dense: false,
      visible: count,
      hidden: 0,
      points: place(count, count <= 3 ? 112 : 118, cx, cy, 'single'),
      more: null,
    };
  }
  const capacity = 14;
  const hidden = Math.max(0, count - (capacity - 1));
  const visible = hidden > 0 ? capacity - 1 : Math.min(count, capacity);
  const innerCount = Math.min(6, visible);
  const outerPeople = visible - innerCount;
  const outerSlots = outerPeople + (hidden > 0 ? 1 : 0);
  const inner = place(innerCount, 68, cx, cy, 'inner');
  const outer = place(outerSlots, 124, cx, cy, 'outer', -Math.PI / 2 + Math.PI / Math.max(outerSlots, 1));
  return {
    size,
    avatar: 30,
    dense: true,
    visible,
    hidden,
    points: [...inner, ...outer.slice(0, outerPeople)],
    more: hidden > 0 ? outer[outerPeople] ?? null : null,
  };
}

export function nodesOverlap(layout: CircleLayout, gap = 4): boolean {
  const marks = [...layout.points, ...(layout.more ? [layout.more] : [])];
  const span = layout.avatar + gap;
  for (let i = 0; i < marks.length; i += 1) {
    for (let j = i + 1; j < marks.length; j += 1) {
      const dx = marks[i].x - marks[j].x;
      const dy = marks[i].y - marks[j].y;
      if (Math.hypot(dx, dy) < span) return true;
    }
    const node = marks[i];
    const radius = layout.avatar / 2;
    if (node.x - radius < 0 || node.y - radius < 0 || node.x + radius > layout.size || node.y + radius > layout.size) return true;
  }
  return false;
}
