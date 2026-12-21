import { describe, expect, test } from "bun:test";
import {
  applyHomography,
  invert3x3,
  type Quad2D,
  quadBounds,
  quadToCssMatrix3d,
  solveHomography,
} from "./perspective.ts";

describe("perspective homography", () => {
  const src: Quad2D = [
    [0, 0],
    [557, 0],
    [557, 1210],
    [0, 1210],
  ];
  const dst: Quad2D = [
    [45.5, 38.0],
    [435.5, 65.0],
    [666.0, 910.0],
    [275.5, 938.0],
  ];

  test("solveHomography maps all 4 corners accurately", () => {
    const h = solveHomography(src, dst);
    expect(h).toHaveLength(9);
    for (let i = 0; i < 4; i++) {
      const [px, py] = applyHomography(h, src[i]![0], src[i]![1]);
      expect(px).toBeCloseTo(dst[i]![0], 5);
      expect(py).toBeCloseTo(dst[i]![1], 5);
    }
  });

  test("invert3x3 recovers source corners from destination quad", () => {
    const h = solveHomography(src, dst);
    const hInv = invert3x3(h);
    for (let i = 0; i < 4; i++) {
      const [sx, sy] = applyHomography(hInv, dst[i]![0], dst[i]![1]);
      expect(sx).toBeCloseTo(src[i]![0], 5);
      expect(sy).toBeCloseTo(src[i]![1], 5);
    }
  });

  test("quadToCssMatrix3d returns a valid 16-value CSS transform", () => {
    const css = quadToCssMatrix3d(557, 1210, dst);
    expect(css.startsWith("matrix3d(")).toBe(true);
    const nums = css
      .slice("matrix3d(".length, -1)
      .split(",")
      .map((s) => Number(s.trim()));
    expect(nums).toHaveLength(16);
    expect(nums.every((n) => Number.isFinite(n))).toBe(true);
    // Column 4 rows 0 and 1 equal TL translation
    expect(nums[12]).toBeCloseTo(dst[0]![0], 5);
    expect(nums[13]).toBeCloseTo(dst[0]![1], 5);
    expect(nums[15]).toBe(1);
  });

  test("quadBounds computes exact bounding rectangle", () => {
    expect(quadBounds(dst)).toEqual({
      x: 45.5,
      y: 38.0,
      width: 666.0 - 45.5,
      height: 938.0 - 38.0,
    });
  });

  test("throws on degenerate quad", () => {
    const collapsed: Quad2D = [
      [10, 10],
      [10, 10],
      [10, 10],
      [10, 10],
    ];
    expect(() => solveHomography(src, collapsed)).toThrow();
  });
});
