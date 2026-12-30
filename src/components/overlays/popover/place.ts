/** The side of its anchor a floating panel opens on. */
export type Placement = 'top' | 'bottom' | 'left' | 'right';
export type Align = 'start' | 'center' | 'end';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Frame {
  /** What it opens from, inside the screen. */
  anchor: Rect;
  screen: { width: number; height: number };
}

export interface PlaceOptions {
  frame: Frame;
  placement: Placement;
  align: Align;
  sideOffset: number;
  alignOffset: number;
  width: number;
  /** The height it would like, once it is measured. */
  height: number | null;
  /** As tall as it ever gets. */
  tallest: number;
  /** The side picked when it opened. */
  chosen: Placement | null;
  /** How far it may reach: the screen less its safe areas, keyboard and a margin. */
  edges: { top: number; bottom: number; left: number; right: number };
}

export interface Spot {
  side: Placement;
  position: { top?: number; bottom?: number; left: number };
  maxHeight: number;
  /** Where the arrow is, along the side that has it. */
  arrow: number;
}

/** With less room than this on its side, it goes to the other one. */
const cramped = 160;
/** How close to the corner of the panel the arrow may come. */
const arrowPadding = 24;

const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

/** Where a floating panel goes: always wholly on screen, and by its anchor. */
export function place({
  frame,
  placement,
  align,
  sideOffset,
  alignOffset,
  width,
  height,
  tallest,
  chosen,
  edges,
}: PlaceOptions): Spot {
  const { anchor, screen } = frame;
  const room: Record<Placement, number> = {
    top: Math.min(anchor.y - sideOffset, edges.bottom) - edges.top,
    bottom: edges.bottom - (anchor.y + anchor.height + sideOffset),
    left: anchor.x - sideOffset - edges.left,
    right: edges.right - (anchor.x + anchor.width + sideOffset),
  };
  const need = Math.min(height ?? 0, tallest);
  // With nothing to stand by, it takes the middle of the screen.
  if (anchor.width === 0 && anchor.height === 0) {
    const limit = Math.max(0, Math.min(tallest, edges.bottom - edges.top));
    const top = clamp(
      (screen.height - Math.min(need, limit)) / 2,
      edges.top,
      edges.bottom - Math.min(need, limit),
    );
    return {
      side: placement,
      position: { top, left: clamp((screen.width - width) / 2, edges.left, edges.right - width) },
      maxHeight: limit,
      arrow: width / 2,
    };
  }
  const fits = (side: Placement) =>
    side === 'left' || side === 'right' ? room[side] >= width : room[side] >= need;

  let side = chosen ?? placement;
  if (chosen === null && !fits(side)) {
    const other = opposite[side];
    if (fits(other)) side = other;
    else if (side === 'left' || side === 'right') {
      side = room.bottom >= room.top ? 'bottom' : 'top';
    } else if (room[other] > room[side]) side = other;
  } else if (chosen !== null && (side === 'top' || side === 'bottom')) {
    // The keyboard may take the room it had.
    const other = opposite[side];
    if (room[side] < Math.min(need, cramped) && room[other] > room[side]) side = other;
  }

  if (side === 'left' || side === 'right') {
    const tall = Math.min(height ?? 0, edges.bottom - edges.top);
    const middle = anchor.y + anchor.height / 2;
    const wanted =
      align === 'start'
        ? anchor.y + alignOffset
        : align === 'end'
          ? anchor.y + anchor.height - tall - alignOffset
          : middle - tall / 2 + alignOffset;
    const top = clamp(wanted, edges.top, edges.bottom - tall);
    return {
      side,
      position: {
        top,
        left:
          side === 'right' ? anchor.x + anchor.width + sideOffset : anchor.x - sideOffset - width,
      },
      maxHeight: Math.max(0, Math.min(tallest, edges.bottom - edges.top)),
      arrow: clamp(middle - top, 16, Math.max(16, tall - 16)),
    };
  }

  const centre = anchor.x + anchor.width / 2;
  const wanted =
    align === 'start'
      ? anchor.x + alignOffset
      : align === 'end'
        ? anchor.x + anchor.width - width - alignOffset
        : centre - width / 2 + alignOffset;
  const left = clamp(wanted, edges.left, edges.right - width);
  const limit = chosen === null && height === null ? Math.max(room.top, room.bottom) : room[side];
  return {
    side,
    // Above, it is held by its bottom edge, so that it grows upward.
    position:
      side === 'bottom'
        ? { top: anchor.y + anchor.height + sideOffset, left }
        : { bottom: screen.height - Math.min(anchor.y - sideOffset, edges.bottom), left },
    maxHeight: Math.max(0, Math.min(tallest, limit)),
    arrow: clamp(centre - left, arrowPadding, Math.max(arrowPadding, width - arrowPadding)),
  };
}
