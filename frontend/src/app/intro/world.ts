import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { silk } from "./silk";
import { vertexShader, fragmentShader } from "./material";
import { composite } from "./grade";

const smooth = (s: number, a: number, b: number) =>
  T.MathUtils.smoothstep(s, a, b);
const point = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

export function makeWorld(
  canvas: HTMLCanvasElement,
  stamp: HTMLCanvasElement,
  signal: AbortSignal,
  fail: () => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
    premultipliedAlpha: false,
  });
  renderer.debug.onShaderError = () => queueMicrotask(fail);
  renderer.autoClear = false;
  const target = new T.WebGLRenderTarget(1, 1);
  const cam = new T.PerspectiveCamera(45, 1, 0.008, 42);
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const scene = new T.Scene();
  const pass = new T.Scene();
  const weak = (navigator.hardwareConcurrency || 8) <= 4;
  const pixel = new T.Vector2();
  const uniforms = {
    t: { value: 0 },
    ratio: { value: 1 },
    pixel: { value: pixel },
    focus: { value: 4 },
    quality: { value: weak ? 0 : 1 },
  };
  const cloth = silk(weak ? 56 : 110, uniforms);
  const mark = new T.CanvasTexture(stamp);
  const mat = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    side: T.DoubleSide,
  });
  const glow = new T.ShaderMaterial({
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;void main(){float d=length(v-.5);gl_FragColor=vec4(1.,.61,.26,.31*exp(-9.*d)*(1.-smoothstep(.35,.5,d)));}`,
  });
  const post = new T.ShaderMaterial({
    uniforms: {
      ...uniforms,
      mark: { value: mark },
      shot: { value: target.texture },
    },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: composite,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  pass.add(quad);
  const resources = new Set<T.BufferGeometry>([quad.geometry, cloth.geometry]);
  const loader = new GLTFLoader();
  const parts = new Map<string, T.Mesh>();
  let disposed = false;
  async function load(name: string) {
    const res = await fetch("/atelier/" + name + ".glb", { signal });
    if (!res.ok) throw Error("Scene unavailable");
    const file = await loader.parseAsync(await res.arrayBuffer(), "");
    file.scene.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      obj.material.dispose();
      if (disposed) {
        obj.geometry.dispose();
        return;
      }
      resources.add(obj.geometry);
      obj.material = mat;
      parts.set(obj.name, obj);
    });
  }
  let width = 0,
    height = 0,
    scale = weak ? 0.76 : 1;
  function size() {
    const ratio = width / height;
    const dpr =
      Math.min(
        window.devicePixelRatio,
        Math.sqrt(1850000 / (width * height)),
        1.65,
      ) * scale;
    const w = Math.ceil(width * dpr),
      h = Math.ceil(height * dpr);
    renderer.setSize(w, h, false);
    target.setSize(w, h);
    pixel.set(1 / w, 1 / h);
    cam.aspect = uniforms.ratio.value = ratio;
  }
  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    size();
  }
  function place(name: string, x = 0, y = 0, z = 0) {
    const mesh = parts.get(name)!.clone();
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }
  // A moving thread and the silk under the presser foot.
  const yarn = new T.BufferGeometry();
  const linePositions = new T.BufferAttribute(new Float32Array(15 * 3), 3);
  yarn.setAttribute("position", linePositions);
  const line = new T.Line(yarn, new T.LineBasicMaterial({ color: 0xffbe55 }));
  line.frustumCulled = false;
  const ground = new T.PlaneGeometry(5, 26);
  const fabric = new T.PlaneGeometry(0.42, 0.57, 48, 22);
  const swatch = new T.Mesh(fabric, mat);
  function surface(
    g: T.BufferGeometry,
    r: number,
    b: number,
    c: number,
    style: number,
  ) {
    const arr = new Uint8Array(g.attributes.position.count * 4);
    for (let i = 0; i < arr.length; i += 4) arr.set([r, b, c, style], i);
    g.setAttribute("_surface", new T.BufferAttribute(arr, 4, true));
    resources.add(g);
  }
  surface(ground, 66, 32, 22, 10);
  surface(fabric, 133, 20, 47, 2);
  const floor = new T.Mesh(ground, mat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 10;
  swatch.rotation.x = -Math.PI / 2;
  swatch.position.set(-0.017, 0.894, 0.281);
  resources.add(yarn);
  let update: (t: number) => void = () => {};
  async function build() {
    await Promise.all(["salon", "workroom", "couture"].map(load));
    if (disposed || signal.aborted) return;
    const clothes = [
      "saree",
      "sherwani",
      "lehenga",
      "suit",
      "gown",
      "shirt",
      "kurta",
      "anarkali",
    ];
    for (let j = 0; j < 9; j++) {
      const z = 2.3 * j;
      place("arch", 0, 0, z);
      if (j === 0) continue;
      for (const side of [-1, 1]) {
        const x = 1.335 * side;
        const name =
          clothes[
            (2 * (j - 1) + (side > 0 ? 1 : 0) + Math.floor((j - 1) / 4) * 3) % 8
          ];
        for (const key of ["form", name]) {
          const m = place(key, x, 0.065, z);
          m.rotation.y = -side * 0.69;
        }
      }
    }
    scene.add(floor, line, swatch);
    for (const name of ["rear", "tailor", "desk", "machine", "yardage"])
      place(name);
    const face = place("face", 0.122, 1.557, -0.119);
    const left = place("left", -0.119, 0.892, 0.228);
    const right = place("right", 0.146, 0.892, 0.226);
    const wheel = place("wheel", 0.568, 1.096, 0.263);
    const needle = place("needle");
    // Faint pools of diffused light around the pendants and the work lamp.
    const glowQuad = new T.PlaneGeometry(1, 1);
    resources.add(glowQuad);
    for (let j = 0; j <= 8; j++) {
      for (const s of [-1, 1]) {
        if (j === 0 && s > 0) continue;
        const glint = new T.Mesh(glowQuad, glow);
        if (j) glint.position.set(s * 1.31, 2.45, 2.3 * j + 0.02);
        else glint.position.set(-0.286, 1.307, 0.382);
        glint.scale.setScalar(j ? 1.2 : 0.57);
        scene.add(glint);
      }
    }
    const origin = point(0, 0.895, 0.322);
    const points = [
      point(0.3, 1.26, 0.305),
      point(0.175, 1.19, 0.332),
      point(0.089, 1.084, 0.372),
      point(0.044, 1.052, 0.35),
      point(0, 0.945, 0.33),
      origin,
    ];
    update = (t) => {
      const spin = t * 22;
      const stroke =
        0.018 * (1 + Math.cos(spin)) * (1 - smooth(t, 12.45, 13.2));
      const feed = Math.sin(t * 3.3);
      face.rotation.set(0.406 + 0.047 * Math.sin(t * 2.1), -0.22, 0.05);
      wheel.rotation.x = spin;
      needle.position.y = stroke;
      left.position.z = 0.217 + 0.016 * feed;
      right.position.z = 0.221 + 0.017 * feed;
      left.rotation.y = 0.13 + 0.033 * feed;
      right.rotation.y = -0.16 + 0.033 * feed;
      swatch.position.z = 0.281 + 0.015 * feed;
      points[3].y = 1.042 + stroke * 1.4;
      points[4].y = 0.943 + stroke;
      const path = new T.CatmullRomCurve3(points);
      for (let i = 0; i < 15; i++) {
        const { x, y, z } = path.getPoint(i / 14);
        linePositions.setXYZ(i, x, y, z);
      }
      linePositions.needsUpdate = true;
      // The dolly eases out by the desk, then the lens tracks the needle through the last stitch.
      const dolly =
        1 - Math.pow(1 - T.MathUtils.clamp((t - 4.22) / 6.42, 0, 1), 1.57);
      const macro = smooth(t, 9.71, 13.35),
        tight = smooth(t, 11.75, 13.4);
      const door = smooth(t, 7.8, 10.42);
      const portrait = Math.max(0, 1.65 - cam.aspect);
      const z =
        (20.55 - 18.52 * dolly + 0.36 * portrait * door) * (1 - macro) +
        (0.466 - 0.092 * tight) * macro;
      cam.position.set(
        0.32 * Math.sin((t - 4.48) * 1.32) * (1 - door) -
          0.245 * door * (1 - macro) -
          0.021 * macro,
        1.39 +
          0.29 * (1 - door) * Math.cos((t - 4.48) * 0.84) -
          0.068 * dolly +
          0.047 * Math.sin(t) * dolly -
          0.15 * door -
          0.211 * macro -
          0.041 * tight,
        z,
      );
      const lookY = 1.32 - 0.121 * door - 0.274 * macro - 0.029 * tight;
      cam.lookAt(0.074 * door * (1 - macro), lookY, 0.316);
      cam.rotateZ(0.037 * Math.sin((t - 4.48) * 1.32) * (1 - door));
      cam.fov = 53 + 7 * portrait - 13 * door - 4 * tight;
      cam.updateProjectionMatrix();
      uniforms.focus.value = T.MathUtils.lerp(
        4.2,
        cam.position.distanceTo(origin),
        door,
      );
    };
  }
  const ready = build();
  function render(t: number) {
    if (disposed) return;
    uniforms.t.value = t;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x030205, 0);
    renderer.clear();
    if (t < 4.48) renderer.render(cloth, screen);
    else if (t < 13.38) {
      update(t);
      renderer.render(scene, cam);
    }
    renderer.setRenderTarget(null);
    renderer.render(pass, screen);
  }
  function release() {
    if (disposed) return;
    disposed = true;
    for (const g of resources) g.dispose();
    for (const m of [
      line.material,
      glow,
      mat,
      post,
      cloth.material,
      mark,
      target,
    ])
      m.dispose();
    scene.clear();
    pass.clear();
    parts.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function reduce() {
    if (scale <= 0.56) return;
    scale *= 0.74;
    uniforms.quality.value = 0;
    size();
  }
  return { render, ready, resize, reduce, release };
}
