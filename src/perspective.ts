/**
 * 2D planar projective homography utilities shared between Browser Studio
 * (CSS `matrix3d`) and Node canvas exporter (`@napi-rs/canvas`).
 *
 * No platform-specific imports so this module bundles cleanly in both runtimes.
 */

export type Point2D = readonly [number, number];
export type Quad2D = readonly [Point2D, Point2D, Point2D, Point2D];

/**
 * Solves the 3x3 planar homography matrix H (row-major, 9 elements, H[8] = 1)
 * mapping 4 source points `[tl, tr, br, bl]` to 4 destination points `[tl, tr, br, bl]`.
 */
export function solveHomography(src: Quad2D, dst: Quad2D): number[] {
  const a: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [sx, sy] = src[i]!;
    const [dx, dy] = dst[i]!;
    a.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy, dx]);
    a.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy, dy]);
  }

  for (let col = 0; col < 8; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(a[col]![col]!);
    for (let r = col + 1; r < 8; r++) {
      const v = Math.abs(a[r]![col]!);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-12) {
      throw new Error("Degenerate quad: cannot solve projective homography");
    }
    if (pivotRow !== col) {
      const tmp = a[col]!;
      a[col] = a[pivotRow]!;
      a[pivotRow] = tmp;
    }

    const row = a[col]!;
    const div = row[col]!;
    for (let j = col; j <= 8; j++) {
      row[j] = row[j]! / div;
    }

    for (let r = 0; r < 8; r++) {
      if (r === col) continue;
      const target = a[r]!;
      const factor = target[col]!;
      if (factor === 0) continue;
      for (let j = col; j <= 8; j++) {
        target[j] = target[j]! - factor * row[j]!;
      }
    }
  }

  return [
    a[0]![8]!,
    a[1]![8]!,
    a[2]![8]!,
    a[3]![8]!,
    a[4]![8]!,
    a[5]![8]!,
    a[6]![8]!,
    a[7]![8]!,
    1,
  ];
}

/**
 * Analytic inverse of a 3x3 matrix stored row-major.
 */
export function invert3x3(m: readonly number[]): number[] {
  const [a, b, c, d, e, f, g, h, i] = m as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const co00 = e * i - f * h;
  const co01 = -(d * i - f * g);
  const co02 = d * h - e * g;
  const co10 = -(b * i - c * h);
  const co11 = a * i - c * g;
  const co12 = -(a * h - b * g);
  const co20 = b * f - c * e;
  const co21 = -(a * f - c * d);
  const co22 = a * e - b * d;
  const det = a * co00 + b * co01 + c * co02;
  if (Math.abs(det) < 1e-12) {
    throw new Error("Singular 3x3 homography matrix");
  }
  const invDet = 1 / det;
  return [
    co00 * invDet,
    co10 * invDet,
    co20 * invDet,
    co01 * invDet,
    co11 * invDet,
    co21 * invDet,
    co02 * invDet,
    co12 * invDet,
    co22 * invDet,
  ];
}

/**
 * Applies a row-major 3x3 projective homography to `(x, y)`.
 */
export function applyHomography(m: readonly number[], x: number, y: number): [number, number] {
  const w = m[6]! * x + m[7]! * y + m[8]!;
  if (Math.abs(w) < 1e-12) return [Number.NaN, Number.NaN];
  return [(m[0]! * x + m[1]! * y + m[2]!) / w, (m[3]! * x + m[4]! * y + m[5]!) / w];
}

/**
 * Converts a rectangle `[0, 0, width, height]` and destination quad `[tl, tr, br, bl]`
 * (both in CSS pixel coordinates relative to `transform-origin: 0 0`) into a CSS `matrix3d(...)` string.
 */
export function quadToCssMatrix3d(width: number, height: number, dst: Quad2D): string {
  const src: Quad2D = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  const h = solveHomography(src, dst);
  const fmt = (n: number) => (Math.abs(n) < 1e-12 ? "0" : Number(n.toFixed(10)).toString());
  // CSS matrix3d takes column-major 4x4 elements for row-major:
  // [h0, h1, 0, h2]
  // [h3, h4, 0, h5]
  // [ 0,  0, 1,  0]
  // [h6, h7, 0, h8]
  const cols = [
    h[0]!,
    h[3]!,
    0,
    h[6]!,
    h[1]!,
    h[4]!,
    0,
    h[7]!,
    0,
    0,
    1,
    0,
    h[2]!,
    h[5]!,
    0,
    h[8]!,
  ];
  return `matrix3d(${cols.map(fmt).join(", ")})`;
}

/** Axis-aligned bounding box of a 4-point quad. */
export function quadBounds(quad: Quad2D): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const [x, y] of quad) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
