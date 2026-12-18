// Original parametric models, authored in metres. Meshes share a single shader per shot.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { writeFileSync, mkdirSync } from "node:fs";

export const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos } = Math;
export const vec = (p) => new T.Vector3(...p);
export const brass = 0xd5a05b,
  black = 0x15151c,
  wood = 0x533127,
  ivory = 0xf6e1bd;
export const plain = 0,
  metal = 1,
  silk = 2,
  zari = 3,
  light = 4,
  skin = 5,
  wall = 6,
  polish = 7,
  table = 8,
  hem = 9,
  floor = 10,
  hair = 11,
  nap = 12;
let parts = new Map(),
  batch;
export function group(name) {
  if (!parts.has(name)) parts.set(name, []);
  batch = parts.get(name);
}
export function add(geo, col, kind = 0, p = [0, 0, 0], rot = [0, 0, 0]) {
  geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
  geo.translate(...p);
  batch.push({ geo, col, kind });
}
export function box(p, size, c, k = 0, r = 0, rot) {
  const g = r
    ? new RoundedBoxGeometry(...size, 1, r)
    : new T.BoxGeometry(...size);
  add(g, c, k, p, rot);
}
export function oval(p, size, c, k = 0, rot, n = 16) {
  const g = new T.SphereGeometry(1, n, Math.ceil(0.68 * n));
  g.scale(...size);
  add(g, c, k, p, rot);
}
export function rod(a, b, r, c, k = 0, end = r, n = 12) {
  const u = vec(a),
    v = vec(b),
    d = v.clone().sub(u);
  const g = new T.CylinderGeometry(end, r, d.length(), n);
  g.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      d.normalize(),
    ),
  );
  add(g, c, k, u.lerp(v, 0.5).toArray());
}
export function cord(points, r, c, k = 0, steps = 18, sides = 6, loop = false) {
  const path = new T.CatmullRomCurve3(points.map(vec), loop);
  add(new T.TubeGeometry(path, steps, r, sides, loop), c, k);
}
export function hoop(p, r, t, c, k = metal, rot, n = 32) {
  add(new T.TorusGeometry(r, t, 6, n), c, k, p, rot);
}
export function panel(outline, z, depth, c, k, bevel = 0) {
  const path = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)));
  const g = new T.ExtrudeGeometry(path, {
    depth,
    bevelEnabled: !!bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  add(g, c, k, [0, 0, z]);
}
// Horizontal cross sections, with optional fluting, offset centres and twists.
export function loft(sections, col, kind = 0, flutes = 0, n = 36) {
  const v = [],
    ix = [];
  for (const [
    j,
    [y, w, d, x = 0, z = 0, fold = 0, phase = 0],
  ] of sections.entries()) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      const crinkle =
        fold *
        (0.67 * sin(a * flutes + phase) +
          0.22 * sin(a * (flutes + 2) + phase) +
          0.11 * sin(2 * a * flutes - phase));
      const idx = j * n + i,
        next = j * n + ((i + 1) % n);
      v.push(x + (w + crinkle) * sin(a), y, z + (d + crinkle) * cos(a));
      if (j) ix.push(idx - n, next - n, idx, next - n, next, idx);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  add(g, col, kind);
}

// Quantize each part separately; welding also shares the bevel and sphere seams.
export function save(file) {
  const doc = {
    asset: { version: "2.0", generator: "SilaiAI atelier" },
    extensionsUsed: ["KHR_mesh_quantization"],
    extensionsRequired: ["KHR_mesh_quantization"],
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    accessors: [],
    bufferViews: [],
  };
  let length = 0;
  const buffers = [];
  function accessor(arr, componentType, type, arity, options = {}) {
    const bytes = Buffer.from(arr.buffer);
    const bufferView =
      doc.bufferViews.push({
        buffer: 0,
        byteOffset: length,
        byteLength: bytes.length,
      }) - 1;
    const pad = (4 - (bytes.length % 4)) % 4;
    buffers.push(bytes, Buffer.alloc(pad));
    length += bytes.length + pad;
    return (
      doc.accessors.push({
        bufferView,
        componentType,
        type,
        count: arr.length / arity,
        ...options,
      }) - 1
    );
  }
  let triangles = 0;
  for (const [name, geos] of parts) {
    const scale = Math.max(
      ...geos.map(({ geo }) => {
        geo.computeBoundingBox();
        let { min, max } = geo.boundingBox;
        return Math.max(
          ...min.toArray().map(Math.abs),
          ...max.toArray().map(Math.abs),
        );
      }),
    );
    const positions = [],
      normals = [],
      colors = [],
      idx = [],
      seen = new Map();
    const min = [1, 1, 1].map(() => 32767),
      max = min.map(() => -32767);
    for (const { geo, col, kind } of geos) {
      const { position, normal } = geo.attributes;
      const keys = [];
      const rgb = [col >> 16, (col >> 8) & 255, col & 255, kind];
      for (let j = 0; j < position.count; j++) {
        const p = [0, 1, 2].map((i) =>
          Math.round((position.array[j * 3 + i] * 32767) / scale),
        );
        const n = [0, 1, 2].map((i) =>
          Math.round(normal.array[j * 3 + i] * 127),
        );
        const key = [...p, ...n, col, kind].join();
        if (!seen.has(key)) {
          seen.set(key, seen.size);
          positions.push(...p, 0);
          normals.push(...n, 0);
          colors.push(...rgb);
          for (let i = 0; i < 3; i++) {
            min[i] = Math.min(min[i], p[i]);
            max[i] = Math.max(max[i], p[i]);
          }
        }
        keys.push(seen.get(key));
      }
      if (geo.index) for (const i of geo.index.array) idx.push(keys[i]);
      else idx.push(...keys);
    }
    const POSITION = accessor(new Int16Array(positions), 5122, "VEC3", 4, {
      normalized: true,
      min,
      max,
    });
    doc.bufferViews.at(-1).byteStride = 8;
    const NORMAL = accessor(new Int8Array(normals), 5120, "VEC3", 4, {
      normalized: true,
    });
    doc.bufferViews.at(-1).byteStride = 4;
    const _SURFACE = accessor(new Uint8Array(colors), 5121, "VEC4", 4, {
      normalized: true,
    });
    if (seen.size >= 65536) throw Error(name + " overflow");
    const indices = accessor(new Uint16Array(idx), 5123, "SCALAR", 1);
    const mesh =
      doc.meshes.push({
        primitives: [{ attributes: { POSITION, NORMAL, _SURFACE }, indices }],
      }) - 1;
    doc.scenes[0].nodes.push(
      doc.nodes.push({ mesh, name, scale: [scale, scale, scale] }) - 1,
    );
    triangles += idx.length / 3;
  }
  doc.buffers = [{ byteLength: length }];
  const json = Buffer.from(JSON.stringify(doc));
  const j = Buffer.concat([
    json,
    Buffer.alloc((4 - (json.length % 4)) % 4, 32),
  ]);
  const hdr = Buffer.from(
    new Uint32Array([
      0x46546c67,
      2,
      28 + j.length + length,
      j.length,
      0x4e4f534a,
    ]).buffer,
  );
  const bin = Buffer.from(new Uint32Array([length, 0x004e4942]).buffer);
  mkdirSync("public/atelier", { recursive: true });
  writeFileSync(
    "public/atelier/" + file + ".glb",
    Buffer.concat([hdr, j, bin, ...buffers]),
  );
  console.log(file, triangles, "triangles,", Math.ceil(length / 1024), "KiB");
  parts = new Map();
}
