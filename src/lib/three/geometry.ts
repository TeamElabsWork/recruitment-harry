import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Procedural architectural and mechanical geometry for the chamber.
 * Everything is generated once and shared between instances.
 */

// ───────────────────────── gothic arches ─────────────────────────

/**
 * Points along a two-centred pointed arch from the left springing point,
 * over the apex, to the right springing point. `halfSpan` is half the
 * opening width; `radius` ≥ halfSpan controls how pointed it is.
 */
export function pointedArchPoints(halfSpan: number, radius: number, segments = 24, y0 = 0): THREE.Vector2[] {
  const a = halfSpan;
  const R = Math.max(radius, a + 1e-3);
  const apexY = Math.sqrt(R * R - (R - a) * (R - a));
  const leftCx = -a + R; // centre of the arc forming the left side
  const startAng = Math.PI;
  const endAng = Math.atan2(apexY, 0 - leftCx);
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = startAng + (endAng - startAng) * (i / segments);
    pts.push(new THREE.Vector2(leftCx + Math.cos(t) * R, y0 + Math.sin(t) * R));
  }
  // mirrored right half (skip duplicate apex)
  for (let i = segments - 1; i >= 0; i--) {
    const p = pts[i];
    pts.push(new THREE.Vector2(-p.x, p.y));
  }
  return pts;
}

export function pointedArchApex(halfSpan: number, radius: number) {
  const R = Math.max(radius, halfSpan + 1e-3);
  return Math.sqrt(R * R - (R - halfSpan) * (R - halfSpan));
}

/**
 * An arch rib: the band between two concentric pointed arches, extruded.
 * Includes vertical legs of `legHeight` below the springing line.
 */
export function archRibGeometry(opts: { halfSpan: number; radius: number; thickness: number; depth: number; legHeight?: number; segments?: number }) {
  const { halfSpan, radius, thickness, depth, legHeight = 0, segments = 28 } = opts;
  const inner = pointedArchPoints(halfSpan, radius, segments);
  const outer = pointedArchPoints(halfSpan + thickness, radius + thickness, segments);
  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan - thickness, -legHeight);
  for (const p of outer) shape.lineTo(p.x, p.y);
  shape.lineTo(halfSpan + thickness, -legHeight);
  shape.lineTo(halfSpan, -legHeight);
  for (let i = inner.length - 1; i >= 0; i--) shape.lineTo(inner[i].x, inner[i].y);
  shape.lineTo(-halfSpan, -legHeight);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.06, depth * 0.1),
    bevelSize: Math.min(0.05, thickness * 0.1),
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** A solid wall with a pointed-arch opening (or recess when used in front of a wall). */
export function archedWallGeometry(opts: {
  width: number;
  height: number;
  depth: number;
  openingHalfSpan: number;
  openingRadius: number;
  openingSill?: number;
  openingSpring: number;
}) {
  const { width, height, depth, openingHalfSpan, openingRadius, openingSill = 0, openingSpring } = opts;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  const hole = new THREE.Path();
  const arch = pointedArchPoints(openingHalfSpan, openingRadius, 20, openingSpring);
  hole.moveTo(-openingHalfSpan, openingSill);
  for (const p of arch) hole.lineTo(p.x, p.y);
  hole.lineTo(openingHalfSpan, openingSill);
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** Wall with a circular opening, used for the gate wall. */
export function circleHoleWallGeometry(opts: { width: number; height: number; depth: number; holeRadius: number; holeY: number }) {
  const { width, height, depth, holeRadius, holeY } = opts;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, holeY, holeRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 72 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

// ───────────────────────── columns ─────────────────────────

/**
 * A clustered gothic pier: a core with engaged shafts, a moulded base and a
 * capital. Height is measured from floor to the top of the capital.
 */
export function clusteredPierGeometry(height: number, radius: number, detail: "high" | "low" = "high") {
  const radial = detail === "high" ? 20 : 10;
  const parts: THREE.BufferGeometry[] = [];
  const baseH = 0.9;
  const capH = 0.85;
  const shaftH = height - baseH - capH;

  const core = new THREE.CylinderGeometry(radius * 0.78, radius * 0.78, shaftH, radial, 1, true);
  core.translate(0, baseH + shaftH / 2, 0);
  parts.push(core);

  const shafts = detail === "high" ? 8 : 4;
  for (let i = 0; i < shafts; i++) {
    const a = (i / shafts) * Math.PI * 2 + Math.PI / shafts;
    const big = i % 2 === 0;
    const r = radius * (big ? 0.3 : 0.2);
    const s = new THREE.CylinderGeometry(r, r, shaftH, detail === "high" ? 12 : 8, 1, true);
    const d = radius * (big ? 0.78 : 0.84);
    s.translate(Math.cos(a) * d, baseH + shaftH / 2, Math.sin(a) * d);
    parts.push(s);
  }

  // Moulded base: plinth + torus + scotia
  const profileBase = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.42, 0),
    new THREE.Vector2(radius * 1.42, 0.38),
    new THREE.Vector2(radius * 1.3, 0.44),
    new THREE.Vector2(radius * 1.32, 0.56),
    new THREE.Vector2(radius * 1.2, 0.66),
    new THREE.Vector2(radius * 1.08, 0.72),
    new THREE.Vector2(radius * 1.12, 0.82),
    new THREE.Vector2(radius * 1.02, baseH),
    new THREE.Vector2(0, baseH),
  ];
  parts.push(new THREE.LatheGeometry(profileBase, radial));

  // Capital: flaring bell with an abacus
  const y0 = baseH + shaftH;
  const profileCap = [
    new THREE.Vector2(0, y0),
    new THREE.Vector2(radius * 1.04, y0),
    new THREE.Vector2(radius * 1.1, y0 + 0.08),
    new THREE.Vector2(radius * 1.05, y0 + 0.14),
    new THREE.Vector2(radius * 1.2, y0 + capH * 0.55),
    new THREE.Vector2(radius * 1.45, y0 + capH * 0.72),
    new THREE.Vector2(radius * 1.5, y0 + capH * 0.8),
    new THREE.Vector2(radius * 1.5, y0 + capH),
    new THREE.Vector2(0, y0 + capH),
  ];
  parts.push(new THREE.LatheGeometry(profileCap, radial));

  // Strip groups and non-shared attributes so every part merges cleanly.
  const prepared = parts.map((g) => {
    const ng = g.index ? g.toNonIndexed() : g;
    ng.clearGroups();
    for (const k of Object.keys(ng.attributes)) if (!["position", "normal", "uv"].includes(k)) ng.deleteAttribute(k);
    return ng;
  });
  // Keep each part's own smooth normals (recomputing on non-indexed data would facet them).
  return mergeGeometries(prepared, false)!;
}

// ───────────────────────── mechanical parts ─────────────────────────

/** Gear outline with trapezoidal teeth and an optional axle hole. */
export function gearShape(rootR: number, tipR: number, teeth: number, holeR = 0) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [rootR, a],
      [rootR, a + step * 0.12],
      [tipR, a + step * 0.28],
      [tipR, a + step * 0.52],
      [rootR, a + step * 0.68],
    ];
    pts.forEach(([r, t], j) => {
      const x = Math.cos(t) * r;
      const y = Math.sin(t) * r;
      if (i === 0 && j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  if (holeR > 0) {
    const h = new THREE.Path();
    h.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    shape.holes.push(h);
  }
  return shape;
}

export function gearGeometry(rootR: number, tipR: number, teeth: number, depth: number, holeR = 0) {
  const geo = new THREE.ExtrudeGeometry(gearShape(rootR, tipR, teeth, holeR), {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.12,
    bevelSize: (tipR - rootR) * 0.12,
    bevelSegments: 1,
    curveSegments: 6,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** Ring sector (wedge of an annulus) as a shape, angles in radians. */
export function annularSectorShape(r0: number, r1: number, a0: number, a1: number, gap = 0) {
  // shrink angular extent so neighbouring wedges show a seam of width `gap`
  const g0 = gap / (2 * r0);
  const g1 = gap / (2 * r1);
  const shape = new THREE.Shape();
  shape.moveTo(Math.cos(a0 + g0) * r0, Math.sin(a0 + g0) * r0);
  shape.lineTo(Math.cos(a0 + g1) * r1, Math.sin(a0 + g1) * r1);
  shape.absarc(0, 0, r1, a0 + g1, a1 - g1, false);
  shape.lineTo(Math.cos(a1 - g0) * r0, Math.sin(a1 - g0) * r0);
  shape.absarc(0, 0, r0, a1 - g0, a0 + g0, true);
  shape.closePath();
  return shape;
}

/**
 * A thick, bevelled ring facing +Z, made by lathing a profile. The profile
 * gives crisp chamfers that catch specular highlights.
 */
export function bevelRingGeometry(r0: number, r1: number, depth: number, chamfer: number, segments = 128) {
  const c = Math.min(chamfer, (r1 - r0) / 3, depth / 3);
  // Ordered outer-up → across the front → inner-down so lathe normals face outwards.
  const profile = [
    new THREE.Vector2(r1, -depth / 2),
    new THREE.Vector2(r1, depth / 2 - c),
    new THREE.Vector2(r1 - c, depth / 2),
    new THREE.Vector2(r0 + c, depth / 2),
    new THREE.Vector2(r0, depth / 2 - c),
    new THREE.Vector2(r0, -depth / 2),
  ];
  // Lathe revolves around Y, mapping profile (x, y) → (radius, height).
  // Rotating +90° about X sends height to +Z, so the chamfered face looks at the viewer.
  const geo = new THREE.LatheGeometry(profile, segments);
  geo.rotateX(Math.PI / 2);
  return geo;
}

/** Ring with gear teeth on its outer edge (for the counter-rotating middle ring). */
export function toothedRingGeometry(r0: number, rRoot: number, rTip: number, teeth: number, depth: number) {
  const shape = gearShape(rRoot, rTip, teeth);
  const hole = new THREE.Path();
  hole.absarc(0, 0, r0, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 96,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

// ───────────────────────── organic tubes ─────────────────────────

/**
 * Tube along a curve with a per-point radius function, used for the
 * mechanical serpents. UV.x runs along the body so a scale pattern can be
 * mapped down its length.
 */
export function taperedTubeGeometry(curve: THREE.Curve<THREE.Vector3>, segments: number, radialSegments: number, radiusAt: (t: number) => number) {
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, P);
    const r = radiusAt(t);
    const n = frames.normals[i];
    const b = frames.binormals[i];
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      N.set(cos * n.x + sin * b.x, cos * n.y + sin * b.y, cos * n.z + sin * b.z).normalize();
      positions.push(P.x + r * N.x, P.y + r * N.y, P.z + r * N.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(t, j / radialSegments);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + j + 1;
      const d = (radialSegments + 1) * i + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Catenary-like sag curve between two points (for decorative chains). */
export function sagCurve(a: THREE.Vector3, b: THREE.Vector3, sag: number) {
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= sag;
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}

/** Outline of the E Labs insignia "E" monogram, centred on the origin. */
export function insigniaShape(size: number) {
  const s = size;
  const shape = new THREE.Shape();
  // A blackletter-inspired E: a stem with three tapering arms and a spur.
  shape.moveTo(-0.42 * s, -0.62 * s);
  shape.lineTo(0.38 * s, -0.62 * s);
  shape.lineTo(0.5 * s, -0.4 * s);
  shape.lineTo(0.3 * s, -0.44 * s);
  shape.lineTo(-0.16 * s, -0.44 * s);
  shape.lineTo(-0.16 * s, -0.09 * s);
  shape.lineTo(0.18 * s, -0.09 * s);
  shape.lineTo(0.3 * s, 0.0 * s);
  shape.lineTo(0.18 * s, 0.09 * s);
  shape.lineTo(-0.16 * s, 0.09 * s);
  shape.lineTo(-0.16 * s, 0.44 * s);
  shape.lineTo(0.3 * s, 0.44 * s);
  shape.lineTo(0.5 * s, 0.4 * s);
  shape.lineTo(0.38 * s, 0.62 * s);
  shape.lineTo(-0.42 * s, 0.62 * s);
  shape.lineTo(-0.52 * s, 0.72 * s);
  shape.lineTo(-0.54 * s, 0.5 * s);
  shape.lineTo(-0.42 * s, 0.4 * s);
  shape.lineTo(-0.42 * s, -0.4 * s);
  shape.lineTo(-0.54 * s, -0.5 * s);
  shape.lineTo(-0.52 * s, -0.72 * s);
  shape.closePath();
  return shape;
}
