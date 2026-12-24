import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { World, Vec3, Body, Plane, Box } from "cannon-es";

const faces = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
function face(n, selected) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = selected ? "#baff2b" : "#f2f3ef";
  g.fillRect(0, 0, 256, 256);
  for (const i of faces[n]) {
    const x = 64 + (i % 3) * 64,
      y = 64 + Math.floor(i / 3) * 64;
    const grad = g.createRadialGradient(x, y + 8, 1, x, y, 23);
    grad.addColorStop(0, "#262836");
    grad.addColorStop(0.79, "#090a0f");
    grad.addColorStop(0.96, "#616364");
    grad.addColorStop(1, "#d1d2cc");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, 22, 0, Math.PI * 2);
    g.fill();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, roughness: 0.32 });
}
// Toss rigid bodies against a floor and four rails, then slide to selection slots.
function simulate(count, width) {
  const world = new World({ gravity: new Vec3(0, 0, -24) });
  world.defaultContactMaterial.restitution = 0.43;
  world.defaultContactMaterial.friction = 0.36;
  function wall(x, y, rx, ry) {
    const body = new Body({
      mass: 0,
      shape: new Plane(),
      position: new Vec3(x, y, 0),
    });
    body.quaternion.setFromEuler(rx, ry, 0);
    world.addBody(body);
  }
  wall(0, 0, 0, 0);
  for (const sign of [-1, 1]) {
    wall((width * sign) / 2, 0, 0, (-sign * Math.PI) / 2);
    wall(0, 2.3 * sign, (sign * Math.PI) / 2, 0);
  }
  const rnd = () => Math.random() - 0.5;
  const dice = Array.from({ length: count }, (_, i) => {
    const body = new Body({
      mass: 1,
      shape: new Box(new Vec3(0.5, 0.5, 0.5)),
      position: new Vec3(
        ((i % 3) - 1) * 1.55,
        Math.floor(i / 3) * 1.5 - 0.8,
        2.5 + Math.random() * 1.5,
      ),
      velocity: new Vec3(11 * rnd(), 8 * rnd(), -2),
      angularVelocity: new Vec3(29 * rnd(), 30 * rnd(), 33 * rnd()),
      angularDamping: 0.3,
    });
    body.quaternion.setFromEuler(5 * rnd(), 6 * rnd(), 6 * rnd());
    world.addBody(body);
    return body;
  });
  const frames = [];
  for (let i = 0; i < 168; i++) {
    world.step(1 / 120);
    frames.push(
      dice.map((body) => ({
        pos: new T.Vector3().copy(body.position),
        rot: new T.Quaternion().copy(body.quaternion),
      })),
    );
  }
  return frames;
}
let renderer, scene, camera, meshes, materials, anim, cache;
function setup() {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-5, 5, 2.3, -2.3, 0.1, 60);
  camera.position.z = 20;
  scene.add(new T.HemisphereLight(0xffffff, 0x77849b, 1.75));
  const light = new T.DirectionalLight(0xfffafa, 2.3);
  light.position.set(-4, 6, 9);
  scene.add(light);
  const geo = new RoundedBoxGeometry(1, 1, 1, 4, 0.11);
  materials = [false, true].map((sel) =>
    faces.map((_, i) => (i ? face(i, sel) : null)),
  );
  meshes = Array.from({ length: 6 }, () => {
    const mesh = new T.Mesh(geo, materials[0][1]);
    scene.add(mesh);
    return mesh;
  });
}
export function showDice(el, nums, selected, animate, locked) {
  if (!el) return;
  const compact = el.clientWidth < 490;
  const columns = compact ? Math.min(3, nums.length) : nums.length;
  const rows = Math.ceil(nums.length / columns);
  const w = compact ? 6.15 : 9.1,
    h = 4.6;
  const stops = nums.map((_, i) => {
    const row = Math.floor(i / columns),
      size = Math.min(columns, nums.length - row * columns);
    return new T.Vector3(
      ((i % columns) - (size - 1) / 2) * (compact ? 1.66 : 1.39),
      ((rows - 1) / 2 - row) * 1.77,
      0.52,
    );
  });
  const targets = stops.map((v, i) => {
    const btn = document.createElement("button");
    btn.dataset.cmd = "die";
    btn.dataset.index = i;
    btn.disabled = locked;
    btn.className = "target";
    btn.setAttribute("aria-label", "Dado " + (i + 1) + ": " + nums[i]);
    btn.setAttribute("aria-pressed", selected.includes(i));
    Object.assign(btn.style, {
      left: 50 + (v.x / w) * 100 + "%",
      top: 50 - (v.y / h) * 100 + "%",
      width: 130 / w + "%",
      height: 132 / h + "%",
    });
    el.append(btn);
    return btn;
  });
  try {
    if (!renderer) setup();
  } catch {
    targets.forEach((btn, i) => {
      btn.textContent = String.fromCodePoint(9855 + nums[i]);
      btn.classList.add("flat");
    });
    return;
  }
  cancelAnimationFrame(anim);
  el.prepend(renderer.domElement);
  camera.left = -w / 2;
  camera.right = w / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(el.clientWidth, el.clientHeight, false);
  const frames =
    animate && !matchMedia("(prefers-reduced-motion: reduce)").matches
      ? simulate(nums.length, w)
      : null;
  const z = new T.Vector3(0, 0, 1);
  const axes = [
    new T.Vector3(1, 0, 0),
    new T.Vector3(-1, 0, 0),
    new T.Vector3(0, 1, 0),
    new T.Vector3(0, -1, 0),
    z,
    new T.Vector3(0, 0, -1),
  ];
  // Orient the numbered faces before the first frame so the top shows the server roll.
  if (
    frames ||
    !cache ||
    cache.length !== nums.length ||
    cache.some((a, i) => a.n !== nums[i])
  ) {
    cache = nums.map((n, i) => {
      const rot = frames?.at(-1)[i].rot || new T.Quaternion();
      const up = axes.map((a) => a.clone().applyQuaternion(rot).z);
      const side = up.indexOf(Math.max(...up));
      const faces = [2, 5, 3, 4, 1, 6];
      const j = faces.indexOf(n);
      const old = faces[side];
      faces[j] = old;
      faces[j ^ 1] = 7 - old;
      faces[side] = n;
      faces[side ^ 1] = 7 - n;
      const end = new T.Quaternion().setFromUnitVectors(axes[side], z);
      return {
        n,
        faces,
        end: new T.Quaternion()
          .setFromEuler(new T.Euler(0.16, -0.1, ((i % 3) - 1) * 0.09))
          .multiply(end),
      };
    });
  }
  meshes.forEach((m, i) => {
    m.visible = i < nums.length;
    if (m.visible)
      m.material = cache[i].faces.map(
        (n) => materials[+selected.includes(i)][n],
      );
  });
  const start = performance.now();
  function draw(t) {
    const time = frames ? Math.min(1, (t - start) / 1130) : 1;
    const frame = frames?.[Math.min(167, Math.floor(time * 215))];
    const settle = T.MathUtils.smoothstep(time, 0.77, 1);
    stops.forEach((v, i) => {
      const m = meshes[i];
      if (frame) {
        m.position.copy(frame[i].pos).lerp(v, settle);
        m.quaternion.copy(frame[i].rot).slerp(cache[i].end, settle);
      } else {
        m.position.copy(v);
        m.quaternion.copy(cache[i].end);
      }
      m.scale.setScalar(
        1 +
          (selected.includes(i) ? 0.09 : 0) +
          Math.max(0, m.position.z - 0.6) * 0.045,
      );
      targets[i].hidden = time < 1;
    });
    renderer.render(scene, camera);
    if (time < 1) anim = requestAnimationFrame(draw);
  }
  draw(start);
}
