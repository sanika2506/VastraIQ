import * as THREE from "three";
import type { Preview } from "./garment-preview";

const { sin, cos, PI, abs, sqrt } = Math;
type Surface = (u: number, v: number) => THREE.Vector3;
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, -y, z);
const blend = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;

// Ring surfaces use a duplicated UV seam. Average its normals so the fabric
// remains smooth as the wearer turns their back to the camera.
function panel(at: Surface, cols = 96, rows = 48, closed = true) {
  const xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows;
      const a = j * (cols + 1) + i,
        b = a + cols + 1;
      xyz.push(...at(u, v).toArray());
      uv.push(u, 1 - v);
      if (i < cols && j < rows) indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  if (closed) {
    const normal = geometry.getAttribute("normal");
    for (let j = 0; j <= rows; j++) {
      const a = j * (cols + 1);
      const n = new THREE.Vector3()
        .fromBufferAttribute(normal, a)
        .add(new THREE.Vector3().fromBufferAttribute(normal, a + cols))
        .normalize();
      for (const i of [a, a + cols]) normal.setXYZ(i, n.x, n.y, n.z);
    }
  }
  return geometry;
}

function textile(pattern: Preview["pattern"]) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = "#fafafa";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#1510231c";
  for (let j = 0; j < 128; j += 3) ctx.fillRect(0, j, 128, 1);
  for (let i = 0; i < 128; i += 4) ctx.fillRect(i, 0, 1, 128);
  ctx.fillStyle = "#16102988";
  if (pattern === "stripes") {
    ctx.fillRect(6, 0, 9, 128);
    ctx.fillRect(23, 0, 3, 128);
  }
  if (pattern === "dots") {
    for (const n of [32, 96]) {
      ctx.beginPath();
      ctx.arc(n, n, 10, 0, 2 * PI);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(tile);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

// Shoulder-to-hem length and hem radius in the sketch's tailoring units.
const cuts: Record<string, [number, number]> = {
  Kurti: [292, 84],
  Blouse: [137, 53],
  Shirt: [220, 63],
  Kurta: [277, 71],
  Dress: [311, 115],
  Lehenga: [105, 50],
  "Salwar suit": [217, 72],
  Sherwani: [254, 74],
  Suit: [174, 61],
};

function makeGarment(garment: string, p: Preview) {
  const body = new THREE.Group();
  const festive = [
    "Kurti",
    "Kurta",
    "Sherwani",
    "Lehenga",
    "Salwar suit",
  ].includes(garment);
  const trim = new THREE.MeshStandardMaterial({
    color: festive ? 0xf4c375 : 0xe4d7bc,
    metalness: 0.48,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });
  const base = new THREE.Color(p.color);
  const solid = new THREE.MeshStandardMaterial({
    color: base,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  const tile = textile(p.pattern);
  const materials = new Set<THREE.MeshStandardMaterial>([solid, trim]);
  function cloth(at: Surface, around: number, length: number) {
    const map = tile.clone();
    map.repeat.set(around, length);
    map.needsUpdate = true;
    const mat = solid.clone();
    mat.map = map;
    materials.add(mat);
    body.add(new THREE.Mesh(panel(at), mat));
  }
  function edge(at: Surface, v: number, width: number) {
    const path = new THREE.CatmullRomCurve3(
      Array.from({ length: 96 }, (_, i) => at(i / 96, v)),
      true,
    );
    body.add(
      new THREE.Mesh(new THREE.TubeGeometry(path, 144, width, 6, true), trim),
    );
  }
  function stud(pos: THREE.Vector3) {
    const button = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 10), trim);
    button.position.copy(pos);
    button.scale.z = 0.65;
    body.add(button);
  }
  const trousers = garment === "Trousers";
  const lehenga = garment === "Lehenga";
  const salwar = garment === "Salwar suit";
  if (trousers || salwar || garment === "Suit" || garment === "Sherwani") {
    const top = trousers ? 20 : 134;
    for (const side of [-1, 1]) {
      const leg: Surface = (u, v) => {
        const a = 2 * PI * u;
        const r =
          blend(28, salwar ? 14 : 19, v) + (salwar ? 11 : 1.6) * sin(v * PI);
        const center = side * (24 + 7 * smooth(v, 0, 0.85));
        return point(
          center + r * sin(a),
          blend(top, 312, v),
          r * 1.1 * cos(a) + 1.5 * cos(6 * a + v * 2),
        );
      };
      cloth(leg, 9, 14);
      edge(leg, 0.98, 0.7);
    }
    if (trousers) {
      const belt: Surface = (u, v) =>
        point((49 + v * 3) * sin(2 * PI * u), v * 23, 30 * cos(2 * PI * u));
      cloth(belt, 17, 1);
      edge(belt, 0.93, 0.7);
      stud(belt(0, 0.5));
    }
  }
  if (lehenga) {
    const skirt: Surface = (u, v) => {
      const a = (u - 0.5) * 2 * PI,
        fold = cos(24 * a + v * 0.5);
      const r = 49 + 78 * v ** 1.18 + (1 + 6 * v) * fold;
      return point(
        r * sin(a),
        113 + 194 * v + v * (2 * fold + 2 * sin(5 * a)),
        0.78 * r * cos(a),
      );
    };
    cloth(skirt, 24, 12);
    for (const k of [0.015, 0.89, 0.92, 0.97])
      edge(skirt, k, k === 0.92 ? 2.1 : 0.98);
  }
  if (!trousers) {
    const [hem, flare] = cuts[garment] ?? cuts.Kurti;
    const sleeveless = p.sleeve === "sleeveless";
    const waist = Math.min(hem - 10, 111);
    const neckDepth = { round: 35, collared: 31, square: 32, v: 53 }[
      p.neckline
    ];
    const torso: Surface = (u, v) => {
      const a = (u - 0.5) * 2 * PI;
      const w = abs(sin(a));
      const f = Math.min(1, w / 0.43);
      const opening =
        cos(a) < 0
          ? 6 * (1 - f * f)
          : neckDepth *
            (p.neckline === "square"
              ? 1 - f ** 14
              : p.neckline === "round"
                ? sqrt(1 - f * f)
                : 1 - f);
      const shoulder = (14 * Math.max(0, w - 0.43)) / 0.57;
      const y =
        hem * v +
        (opening + shoulder) * (1 - smooth(v, 0, Math.min(0.65, 85 / hem)));
      const underarm = smooth(y, 14, 64);
      const taper = smooth(y, 65, waist);
      const skirt = smooth(y, waist, hem);
      const fall = Math.max(0, (y - waist) / (hem - waist));
      const pleat = cos(a * 18 + v * 0.9) + 0.48 * sin(31 * a - v * 2);
      const ripple = (0.48 + fall ** 1.6 * (flare - 46) * 0.065) * pleat;
      const radius =
        blend(sleeveless ? 51 : 63, 54, underarm) -
        8 * taper +
        (flare - 46) * (0.74 * fall + 0.26 * skirt) +
        ripple;
      const depth =
        blend(22, 34, underarm) -
        8 * taper +
        (flare * 0.66 - 26) * fall +
        ripple;
      const seam = blend(1, 1 - smooth(w, 0.43, 0.95), 1 - smooth(v, 0, 0.22));
      return point(
        radius * sin(a),
        y +
          skirt * (cos(a) ** 2 * (garment === "Shirt" ? 11 : 5) + 0.85 * pleat),
        depth * cos(a) * seam,
      );
    };
    cloth(torso, 20, hem / 18);
    edge(torso, 0.001, 0.94);
    edge(torso, 0.982, 1.05);
    if (festive) edge(torso, 0.962, 1.4);
    if (garment === "Dress") edge(torso, waist / hem, 2.1);
    if (!sleeveless) {
      const length = { short: 59, long: 176, "three-quarter": 126 }[
        p.sleeve as Exclude<Preview["sleeve"], "sleeveless">
      ];
      for (const side of [-1, 1]) {
        const sleeve: Surface = (u, v) => {
          const a = 2 * PI * u;
          const r =
            blend(23, length === 59 ? 21 : 14, v) *
              sqrt(1 - (1 - Math.min(v * 3.8, 1)) ** 2) +
            0.65 * sin(10 * a + v) * v;
          const slope = length === 59 ? 0.48 : 0.29;
          return point(
            side * (54 + v * length * slope) + r * sin(a),
            13 + v * length - side * r * sin(a) * slope,
            r * cos(a) + v * v * 7,
          );
        };
        cloth(sleeve, 8, length / 18);
        edge(sleeve, 1 - 4 / length, 1.2);
        if (festive) edge(sleeve, 1 - 10 / length, 1.35);
      }
    }
    if (p.neckline === "collared" || garment === "Suit") {
      for (const side of [-1, 1]) {
        const flap: Surface = (u, v) => {
          const lapel = garment === "Suit";
          return point(
            side * blend(24 + 9 * u, lapel ? 2 + 12 * u : 2 + 20 * u, v),
            blend(-6 + 12 * u, lapel ? 86 - 15 * u : 29 + 14 * u, v),
            blend(16, 35 + 4 * sin(u * PI), v) + 6 * sin(v * PI),
          );
        };
        body.add(new THREE.Mesh(panel(flap, 12, 18, false), solid));
      }
    }
    if (
      ["collared"].includes(p.neckline) ||
      ["Suit", "Shirt", "Sherwani", "Kurta", "Kurti"].includes(garment)
    ) {
      const start = garment === "Suit" ? 96 : neckDepth + 11;
      for (
        let y = start;
        y <
        Math.min(
          hem - 5,
          garment === "Shirt" || garment === "Sherwani" ? hem : 112,
        );
        y += 18
      ) {
        let lo = 0,
          hi = 1;
        for (let j = 0; j < 12; j++) {
          const v = (lo + hi) / 2;
          if (-torso(0.5, v).y < y) lo = v;
          else hi = v;
        }
        const pos = torso(0.5, lo);
        pos.z += 0.95;
        stud(pos);
      }
    }
  }
  const bounds = new THREE.Box3().setFromObject(body);
  body.position.sub(bounds.getCenter(new THREE.Vector3()));
  const size = bounds.getSize(new THREE.Vector3());
  const model = new THREE.Group();
  model.add(body);
  return {
    model,
    size,
    dispose() {
      body.children.forEach((child) => {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      });
      materials.forEach((mat) => {
        mat.map?.dispose();
        mat.dispose();
      });
      tile.dispose();
    },
  };
}

export function createViewer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1500);
  camera.position.set(0, 65, 750);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xfffafa, 0xc5c2e4, 1.45));
  const key = new THREE.DirectionalLight(0xfff5e6, 2.18);
  key.position.set(-4, 6, 5);
  const edge = new THREE.DirectionalLight(0xffece5, 2.55);
  edge.position.set(3, 3, -4);
  scene.add(key, edge);
  let item: ReturnType<typeof makeGarment> | undefined;
  let angle = 0;
  function draw() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height || !item) return;
    const aspect = width / height;
    const half = Math.max(
      item.size.y * 0.56,
      ((item.size.x + item.size.z * 0.16) * 0.55) / aspect,
    );
    Object.assign(camera, {
      top: half,
      bottom: -half,
      left: -half * aspect,
      right: half * aspect,
    });
    camera.updateProjectionMatrix();
    item.model.rotation.y = (angle * PI) / 180;
    renderer.render(scene, camera);
  }
  const observer = new ResizeObserver(() => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
  });
  observer.observe(canvas);
  return {
    update(garment: string, preview: Preview) {
      if (item) {
        scene.remove(item.model);
        item.dispose();
      }
      item = makeGarment(garment, preview);
      scene.add(item.model);
      draw();
    },
    turn(degrees: number) {
      angle = degrees;
      draw();
    },
    dispose() {
      observer.disconnect();
      item?.dispose();
      renderer.dispose();
    },
  };
}
