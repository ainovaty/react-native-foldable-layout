import type { FoldFeature, Rect } from "./types";

const cut = (rect: Rect, fold: FoldFeature): Rect[] => {
  const { bounds } = fold;
  if (fold.orientation === "vertical") {
    const start = bounds.x;
    const end = bounds.x + bounds.width;
    const right = rect.x + rect.width;
    if (end <= rect.x || start >= right) return [rect];
    const parts: Rect[] = [];
    if (start > rect.x) parts.push({ ...rect, width: start - rect.x });
    if (end < right) parts.push({ ...rect, x: end, width: right - end });
    return parts;
  }
  const start = bounds.y;
  const end = bounds.y + bounds.height;
  const bottom = rect.y + rect.height;
  if (end <= rect.y || start >= bottom) return [rect];
  const parts: Rect[] = [];
  if (start > rect.y) parts.push({ ...rect, height: start - rect.y });
  if (end < bottom) parts.push({ ...rect, y: end, height: bottom - end });
  return parts;
};

/**
 * Splits a rectangle along the axes of separating folds. A fold with thickness leaves a gap.
 * @param rect - The area to split, in window coordinates.
 * @param folds - The folds to split along. Folds with `separating: false` are ignored.
 * @returns The remaining rectangles, sorted top to bottom and then left to right.
 */
export const splitByFolds = (rect: Rect, folds: readonly FoldFeature[]): readonly Rect[] => {
  let parts: Rect[] = [rect];
  for (const fold of folds) {
    if (fold.separating) parts = parts.flatMap((part) => cut(part, fold));
  }
  return parts.sort((a, b) => a.y - b.y || a.x - b.x);
};
