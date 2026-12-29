import * as T from "three";
import sample from "./story.json";
export type Shot = (typeof sample)[number] & { duration?: number };
export const cameras = [
  "Tracking",
  "Push in",
  "Wide",
  "Orbit",
  "Crane",
  "Pull back",
];
export const actions = ["Walk", "Run", "Jump", "Idle", "Wave"];
export function town(canvas: HTMLCanvasElement) {
  canvas.width = 540;
  canvas.height = 960;
  const ctx = canvas.getContext("2d")!;
  const r = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  r.setSize(540, 960, false);
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  const s = new T.Scene(),
    cam = new T.PerspectiveCamera(49, 9 / 16, 0.05, 110);
  s.background = new T.Color(0x72caff);
  s.fog = new T.FogExp2(0xbfe7ff, 0.028);
  const sun = new T.DirectionalLight(0xffedcf, 2.35);
  sun.position.set(9, 20, 11);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -18,
    right: 18,
    top: 18,
    bottom: -18,
    far: 60,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.025;
  s.add(sun, new T.HemisphereLight(0xfffaff, 0xffdbcd, 1.85));
  const cube = new T.BoxGeometry(),
    mats = new Map<string, T.MeshLambertMaterial>();
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function b(
    p: T.Object3D,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c }));
    const o = new T.Mesh(cube, mats.get(c));
    p.add(o);
    o.scale.set(w, h, d);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  const white = "#fff9e5",
    dark = "#23223a",
    brown = "#753d26",
    yellow = "#ffc235",
    green = "#68bc38";
  const city = group(s);
  b(city, "#586479", 0, -0.11, 0, 9, 0.2, 100);
  for (let i = -15; i <= 15; i++)
    b(city, yellow, 0, 0.003, i * 3, 0.14, 0.01, 1.6);
  for (const side of [-1, 1]) {
    b(city, "#ded3c4", side * 6, 0.04, 0, 4, 0.16, 84);
    b(city, white, side * 3.65, 0, 0, 0.1, 0.01, 84);
    for (let i = -5; i <= 4; i++) {
      const g = group(city, side * 7, 0, i * 7 + 3);
      g.rotation.y = (-side * Math.PI) / 2;
      const H = 6 + (((i + 6) * 5) % 3) * 1.5;
      b(
        g,
        ["#ff7860", "#47b7ba", "#ffbf42", "#9481df", "#eb8350"][(i + 5) % 5],
        0,
        H / 2,
        -3,
        6.9,
        H,
        6,
      );
      for (const y of [3.3, H]) b(g, white, 0, y, 0, 7, 0.25, 0.5);
      for (let y = 1.6; y < H - 1; y += 3.1)
        for (const x of [-2, 0, 2]) {
          b(g, white, x, y, 0.05, 1.65, 2.4, 0.18);
          b(g, "#356589", x, y, 0.16, 1.4, 2.15, 0.08);
          b(g, "#80d4f4", x, y + 0.44, 0.21, 1.38, 1.18, 0.04);
          b(g, white, x, y, 0.24, 0.08, 2.2, 0.06);
          b(g, white, x, y - 1.2, 0.18, 1.85, 0.16, 0.45);
        }
      for (let j = -6; j <= 6; j++)
        b(
          g,
          j % 2 ? white : i % 2 ? "#147c80" : "#f03832",
          j * 0.49,
          2.88,
          0.67,
          0.49,
          0.32,
          1.3,
        ).rotation.x = 0.32;
      b(g, brown, -2.4, 1.3, 2, 0.34, 2.6, 0.34);
      b(g, "#37954b", -2.4, 2.6, 2, 1.85, 1.7, 1.75);
      b(g, green, -2.55, 3.6, 2, 1.45, 1, 1.4);
      b(g, "#9bdf46", -2, 3, 2.45, 1.2, 1.1, 1.2);
      b(g, dark, 2, 1.95, 2.65, 0.13, 3.9, 0.13);
      b(g, dark, 2, 3.95, 3, 0.2, 0.16, 1);
      b(g, "#fff590", 2, 3.8, 3.3, 0.26, 0.18, 0.5);
      b(g, dark, 2, 0.4, 2.65, 0.33, 0.8, 0.33);
    }
  }
  for (let i = 0; i < 25; i++)
    b(
      city,
      white,
      Math.sin(i * 7) * 23,
      7 + (i % 4),
      -24 + (i % 3) * 4,
      6,
      1,
      3,
    );
  // Batch the fixed town into one draw call.
  city.updateMatrixWorld();
  const batch = new T.InstancedMesh(cube, new T.MeshLambertMaterial(), 2000);
  let count = 0;
  city.traverse((o) => {
    if (o instanceof T.Mesh) {
      batch.setMatrixAt(count, o.matrixWorld);
      batch.setColorAt(count++, o.material.color);
    }
  });
  batch.count = count;
  batch.castShadow = batch.receiveShadow = true;
  s.remove(city);
  s.add(batch);
  function actor(shirt: string, hair: string) {
    const g = group(s),
      skin = "#ffb675";
    b(g, shirt, 0, 1, 0, 0.79, 0.83, 0.46);
    b(g, white, 0, 1, 0.24, 0.18, 0.78, 0.02);
    b(g, skin, 0, 1.84, 0, 0.94, 0.9, 0.86);
    b(g, hair, 0, 2.29, 0, 1.05, 0.28, 1);
    b(g, hair, -0.17, 2.43, 0, 0.68, 0.18, 0.84);
    b(g, hair, -0.31, 2.13, 0.44, 0.38, 0.29, 0.14);
    b(g, hair, 0.11, 2.18, 0.44, 0.46, 0.13, 0.14);
    const eyes: T.Mesh[] = [];
    const legs = [],
      arms = [];
    for (const k of [-1, 1]) {
      b(g, hair, k * 0.47, 2, 0, 0.11, 0.42, 0.88);
      eyes.push(b(g, dark, k * 0.2, 1.87, 0.44, 0.085, 0.16, 0.04));
      b(g, "#ff836a", k * 0.31, 1.73, 0.44, 0.15, 0.06, 0.03);
      b(g, dark, k * 0.118, 1.695, 0.446, 0.04, 0.08, 0.03).rotation.z =
        -k * 0.5;
      const l = group(g, k * 0.21, 0.66);
      legs.push(l);
      b(l, "#263455", 0, -0.29, 0, 0.37, 0.6, 0.4);
      b(l, white, 0, -0.56, 0.05, 0.39, 0.2, 0.53);
      const a = group(g, k * 0.54, 1.34);
      arms.push(a);
      b(a, shirt, 0, -0.27, 0, 0.28, 0.64, 0.45);
      b(a, skin, 0, -0.68, 0, 0.27, 0.21, 0.4);
    }
    b(g, dark, 0, 1.65, 0.445, 0.21, 0.04, 0.03);
    const head = group(g, 0, 1.45);
    for (const part of [...g.children])
      if (part !== head && part.position.y > 1.45) head.attach(part);
    return {
      g,
      pose(action: string, t: number, u: number, travel: number) {
        const running = action === "Run",
          moving = running || action === "Walk";
        const phase = travel
          ? (travel * Math.PI) / (running ? 1.05 : 0.65)
          : t * (running ? 10 : 6);
        const stride = moving ? Math.sin(phase) * (running ? 0.83 : 0.48) : 0;
        const bounce = action === "Jump" ? (u * 2) % 1 : 0;
        const flight = T.MathUtils.clamp((bounce - 0.18) / 0.64, 0, 1);
        const rise = 4 * flight * (1 - flight);
        const crouch =
          action === "Jump"
            ? Math.exp(-((bounce - 0.14) ** 2) / 0.003) +
              Math.exp(-((bounce - 0.85) ** 2) / 0.003)
            : 0;
        const breathe = Math.sin(t * 3) * 0.009;
        g.scale.y = 1 + breathe - 0.095 * crouch;
        g.position.y = rise * 0.74 + Math.abs(stride) * 0.105;
        g.rotation.x = running ? 0.12 : 0.025 * crouch;
        g.rotation.z = stride * 0.05;
        head.rotation.set(
          0.035 * Math.sin(t * 4) - rise * 0.12,
          Math.sin(t * 2) * 0.12 - stride * 0.08,
          action === "Wave" ? 0.1 : 0.03 * Math.sin(t * 2),
        );
        for (const eye of eyes)
          eye.scale.y =
            0.16 * Math.max(0.08, Math.min(1, Math.abs((t % 3.6) - 2.1) * 14));
        const wave =
          action === "Wave"
            ? T.MathUtils.smoothstep(Math.min(u, 1 - u), 0, 0.13)
            : 0;
        legs.forEach((leg, i) => {
          const side = i ? 1 : -1;
          leg.rotation.x = side * stride + rise * 0.28;
          leg.position.y =
            0.66 + 0.1 * Math.max(0, side * Math.cos(phase)) * Math.abs(stride);
          arms[i].rotation.x = -leg.rotation.x * 0.9 - 0.22 * wave;
          arms[i].rotation.z =
            side *
            (0.11 +
              0.04 * Math.sin(t * 3) +
              rise * 2.2 +
              (i ? wave * (2.23 + 0.43 * Math.sin(t * 9)) : 0));
        });
      },
    };
  }
  const leo = actor("#1761ed", "#482823"),
    mia = actor("#f34078", "#b84c1a");
  mia.g.position.set(1.65, 0, 8);
  mia.g.rotation.y = -2;
  const pup = group(s),
    fur = "#e98b28";
  b(pup, fur, 0, 0.43, 0, 0.52, 0.46, 0.85);
  b(pup, fur, 0, 0.78, 0.38, 0.64, 0.63, 0.57);
  b(pup, white, 0, 0.67, 0.69, 0.4, 0.26, 0.18);
  b(pup, dark, 0, 0.75, 0.79, 0.16, 0.1, 0.06);
  b(pup, "#ed1733", 0, 0.52, 0.39, 0.58, 0.12, 0.57);
  const paws: T.Mesh[] = [],
    ears: T.Mesh[] = [];
  const tail = b(pup, white, 0, 0.68, -0.45, 0.14, 0.5, 0.14);
  for (const k of [-1, 1]) {
    ears.push(b(pup, brown, k * 0.34, 0.93, 0.35, 0.19, 0.44, 0.32));
    b(pup, dark, k * 0.16, 0.86, 0.67, 0.07, 0.11, 0.04);
    for (const j of [-1, 1])
      paws.push(b(pup, white, k * 0.17, 0.15, j * 0.28, 0.16, 0.3, 0.19));
  }
  return {
    dispose() {
      cube.dispose();
      batch.dispose();
      batch.material.dispose();
      mats.forEach((m) => m.dispose());
      sun.shadow.dispose();
      r.dispose();
    },
    draw(q: Shot, u: number, t: number) {
      const ease = u * u * (3 - 2 * u),
        motion = 0.7 * u + 0.3 * ease;
      const z = T.MathUtils.lerp(q.start, q.end, motion),
        d = T.MathUtils.lerp(q.dog, q.to, motion);
      leo.g.position.set(-0.85, 0, z);
      leo.g.rotation.y =
        q.action === "Wave" ? 0.8 : q.end < q.start ? Math.PI : 0;
      leo.pose(q.action, t, u, z - q.start);
      mia.pose(
        q.focus === "Mia" || q.action === "Jump" ? "Wave" : "Idle",
        t + 0.6,
        u,
        0,
      );
      const finale = z >= 5 && q.focus === "Both";
      mia.g.rotation.y = finale ? -0.45 : -2;
      const gait = Math.sin((d - q.dog) * 8);
      paws.forEach((paw, i) => {
        paw.rotation.x = (i === 0 || i === 3 ? 1 : -1) * gait * 0.7;
        paw.position.y = 0.15 + 0.08 * Math.max(0, paw.rotation.x);
      });
      ears.forEach(
        (ear, i) =>
          (ear.rotation.z = (i ? 1 : -1) * (0.14 + 0.35 * Math.abs(gait))),
      );
      pup.rotation.x = 0.05 * gait;
      pup.position.set(finale ? 0.26 : 0.68, 0.09 * Math.abs(gait), d);
      pup.rotation.y = finale
        ? 0
        : q.to < q.dog
          ? Math.PI
          : q.to === q.dog
            ? -0.55
            : 0;
      tail.rotation.z = Math.sin(t * 10) * 0.7;
      const dog = q.focus === "Pup",
        both = q.focus === "Both",
        girl = q.focus === "Mia";
      const x = dog
          ? 0.68
          : girl
            ? 1.25
            : both && z >= 5
              ? 0.8
              : both
                ? 0
                : -0.85,
        f = dog ? d : girl ? 7 : both ? (z + d) / 2 : z,
        y = dog ? 0.72 : 1.35;
      const wide = q.camera === "Wide",
        crane = q.camera === "Crane";
      const a =
        q.camera === "Orbit"
          ? -0.67 + ease * 0.94
          : wide
            ? -0.22 + 0.14 * ease
            : dog
              ? -0.39 + 0.22 * ease
              : -0.16 + 0.19 * ease;
      const move =
        q.camera === "Push in"
          ? 1.32 - 0.45 * ease
          : q.camera === "Pull back"
            ? 0.92 + 0.58 * ease
            : crane
              ? 1.3 - 0.32 * ease
              : 1.04 - 0.08 * ease;
      const dist = Math.max(
        ((wide ? 6.4 : dog ? 3.6 : both ? 6 : 4.65) * move) / q.zoom,
        both ? Math.abs(z - d) * 0.5 + 2.8 : 1.8,
      );
      cam.fov = wide ? 66 : crane ? 55 : 49;
      cam.updateProjectionMatrix();
      cam.position.set(
        T.MathUtils.clamp(x + Math.sin(a) * dist, -3.12, 3.12),
        y +
          (crane
            ? 5 - 4.25 * ease
            : both || girl
              ? 2.25 - 0.3 * ease
              : 0.43 - 0.13 * ease),
        f + Math.cos(a) * dist,
      );
      cam.lookAt(x, y + (q.action === "Jump" ? 0.24 : 0), f);
      r.render(s, cam);
      ctx.drawImage(r.domElement, 0, 0);
      if (q.text.trim()) {
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "center";
        const lines: string[] = [];
        let line = "";
        for (const word of q.text.trim().split(/\s+/)) {
          if (line && ctx.measureText(line + " " + word).width > 455) {
            lines.push(line);
            line = "";
          }
          line = (line + " " + word).trim();
        }
        lines.push(line);
        const page = Math.min(
          Math.ceil(lines.length / 3) - 1,
          Math.floor(u * Math.ceil(lines.length / 3)),
        );
        const top = 920 - 32 * Math.min(3, lines.length);
        ctx.fillStyle = "#12121bd9";
        ctx.beginPath();
        ctx.roundRect(20, top - 13, 500, 940 - top, 18);
        ctx.fill();
        ctx.fillStyle = "white";
        lines
          .slice(page * 3, page * 3 + 3)
          .forEach((l, i) => ctx.fillText(l, 270, top + 17 + i * 32, 460));
      }
    },
  };
}
