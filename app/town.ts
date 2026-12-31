import { contact, type Step } from "./movement";
import type { Task, Performance } from "./ensemble";
import * as T from "three";
import { choreography, needsPartner, needsProp } from "./performance";
import sample from "./legacy.json";
export type Reply = {
  parallel?: Task[];
  timing?: string;
  delay?: number;
  interaction?: string;
  target?: string;
  prop?: string;
  speaker: string;
  text: string;
  expression?: string;
  voice?: string;
  gesture?: string;
};
export type Shot = Omit<(typeof sample)[number], "dog" | "to" | "focus"> & {
  parallel?: Task[];
  initial?: [string, string][];
  timing?: string;
  delay?: number;
  gesture?: string;
  duration?: number;
  replies?: Reply[];
  carry?: string[];
  transition?: string;
  reset?: boolean;
  release?: string;
  mirror?: boolean;
  lanes?: string[];
  origins?: Map<string, { x: number; z: number }>;
  carried?: [string, string][];
  expression?: string;
  interaction?: string;
  prop?: string;
  target?: string;
  dog?: number;
  to?: number;
  focus?: string;
  speaker?: string;
  guests?: string[];
  location?: string;
  voice?: string;
};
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
  function batchScene(city: T.Group) {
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
    return batch;
  }
  const sets = new Map([["Town", batchScene(city)]]);
  const skies: Record<string, number> = {
    Town: 0x72caff,
    Park: 0x77d5ff,
    Beach: 0xffbe92,
    Forest: 0x99cec7,
    Snow: 0xa8caff,
  };
  function landscape(name: string) {
    const root = group(s),
      snow = name === "Snow",
      beach = name === "Beach",
      park = name === "Park";
    b(
      root,
      beach ? "#ffdc91" : snow ? "#e6f6ff" : park ? "#88c94e" : "#387852",
      0,
      -0.12,
      0,
      110,
      0.22,
      112,
    );
    if (beach) {
      b(root, "#24b8ce", 24, 0, 0, 40, 0.04, 100);
      b(root, "#24b8ce", 0, 0, -38, 95, 0.04, 20);
      for (let j = -8; j <= 8; j++)
        b(root, white, 4.25 + Math.cos(j) * 0.18, 0.04, 4 * j, 0.45, 0.04, 3.9);
      b(root, "#fff5a6", 4, 5, -38, 6, 6, 1);
    } else
      b(
        root,
        snow ? "#b7d6ee" : park ? "#ffd696" : "#bb8755",
        0,
        0,
        0,
        4,
        0.01,
        96,
      );
    for (const side of [-1, 1])
      for (let i = -8; i <= 8; i++) {
        const z = i * 5 + side * 1.5,
          x = side * (4.4 + Math.sin(i) * 0.6),
          h = 3.4 + Math.cos(i * 11) * 0.85;
        if (beach && side > 0) {
          if (i % 2 === 0) {
            b(root, brown, x, 1, z, 0.1, 2, 0.1);
            for (let j = -2; j <= 2; j++)
              b(
                root,
                j % 2 ? white : "#ff5257",
                x + j * 0.53,
                2 - Math.abs(j) * 0.14,
                z,
                0.55,
                0.2,
                2.2,
              );
          }
          continue;
        }
        b(root, brown, x, h / 2, z, 0.46, h, 0.48);
        if (beach) {
          for (let a = 0; a < 6; a++) {
            const frond = group(root, x, h, z);
            frond.rotation.y = (a * Math.PI) / 3;
            b(frond, "#299953", 1, 0.2, 0, 2.2, 0.28, 0.6).rotation.z = 0.22;
            b(frond, "#68c339", 2.3, 0.12, 0, 1.2, 0.23, 0.55).rotation.z =
              -0.55;
          }
        } else if (park) {
          b(root, i % 2 ? "#ff91ad" : "#65b442", x, h, z, 2.8, 2, 2.8);
          b(root, i % 2 ? "#ffc0ce" : "#9edb44", x, h + 1, z, 2, 1, 2);
          for (let k = 0; k < 6; k++) {
            b(root, green, side * 2.5, 0.2, z + k * 0.52, 0.06, 0.4, 0.06);
            b(
              root,
              [yellow, white, "#ff457c"][k % 3],
              side * 2.5,
              0.42,
              z + k * 0.52,
              0.25,
              0.24,
              0.23,
            );
          }
          if (i % 2 === 0) {
            b(root, brown, side * 3, 0.55, z + 2, 0.85, 0.16, 2);
            b(root, brown, side * 3.4, 0.95, z + 2, 0.15, 0.8, 2);
            for (const j of [-0.7, 0.7])
              b(root, dark, side * 3, 0.25, z + 2 + j, 0.47, 0.55, 0.15);
          }
        } else {
          for (let j = 0; j < 4; j++) {
            const w = 3.2 - 0.65 * j;
            b(
              root,
              j % 2 ? "#23644b" : "#19835e",
              x,
              h - 1 + j * 0.88,
              z,
              w,
              1.25,
              w,
            );
            if (snow)
              b(
                root,
                white,
                x,
                h - 0.45 + j * 0.88,
                z,
                w + 0.07,
                0.4,
                w + 0.07,
              );
          }
          b(root, snow ? "#95b1d6" : "#184940", side * 12, 1, z, 8, h * 3, 6);
          if (snow) b(root, white, side * 12, 1 + h * 1.5, z, 8, 1, 6);
        }
      }
    return batchScene(root);
  }
  function actor(shirt: string, hair: string, skin = "#ffb675", style = 0) {
    const g = group(s);
    if (style === 1) {
      b(g, shirt, 0, 2.52, 0, 1.1, 0.29, 1.05);
      b(g, shirt, 0, 2.4, 0.54, 1.12, 0.09, 0.5);
    }
    if (style === 2)
      for (const k of [-1, 1])
        b(g, hair, 0.49 * k, 2.37, -0.15, 0.43, 0.47, 0.52);
    if (style === 3) b(g, hair, 0, 1.79, -0.43, 1.08, 1.19, 0.35);

    b(g, shirt, 0, 1, 0, 0.79, 0.83, 0.46);
    b(g, white, 0, 1, 0.24, 0.18, 0.78, 0.02);
    b(g, skin, 0, 1.84, 0, 0.94, 0.9, 0.86);
    b(g, hair, 0, 2.29, 0, 1.05, 0.28, 1);
    b(g, hair, -0.17, 2.43, 0, 0.68, 0.18, 0.84);
    b(g, hair, -0.31, 2.13, 0.44, 0.38, 0.29, 0.14);
    b(g, hair, 0.11, 2.18, 0.44, 0.46, 0.13, 0.14);
    const eyes: T.Mesh[] = [];
    const brows: T.Mesh[] = [],
      corners: T.Mesh[] = [],
      shins: T.Group[] = [];
    const legs = [],
      arms = [];
    for (const k of [-1, 1]) {
      b(g, hair, k * 0.47, 2, 0, 0.11, 0.42, 0.88);
      eyes.push(b(g, dark, k * 0.2, 1.87, 0.44, 0.085, 0.16, 0.04));
      b(g, "#ff836a", k * 0.31, 1.73, 0.44, 0.15, 0.06, 0.03);
      brows.push(b(g, hair, k * 0.2, 2.01, 0.458, 0.16, 0.038, 0.032));
      corners.push(b(g, dark, k * 0.118, 1.695, 0.446, 0.038, 0.072, 0.03));
      const l = group(g, k * 0.21, 0.66);
      legs.push(l);
      b(l, "#263455", 0, -0.15, 0, 0.37, 0.35, 0.4);
      const shin = group(l, 0, -0.3);
      shins.push(shin);
      b(shin, "#263455", 0, -0.13, 0, 0.36, 0.32, 0.39);
      b(shin, white, 0, -0.26, 0.05, 0.39, 0.2, 0.53);
      const a = group(g, k * 0.54, 1.34);
      arms.push(a);
      b(a, shirt, 0, -0.27, 0, 0.28, 0.64, 0.45);
      b(a, skin, 0, -0.68, 0, 0.27, 0.21, 0.4);
    }
    const mouth = b(g, dark, 0, 1.65, 0.445, 0.21, 0.04, 0.03);
    const head = group(g, 0, 1.45);
    for (const part of [...g.children])
      if (part !== head && part.position.y > 1.45) head.attach(part);
    const reachRig = group(s);
    reachRig.visible = false;
    const upper = b(reachRig, shirt, 0, 0, 0, 0.27, 1, 0.29),
      fore = b(reachRig, shirt, 0, 0, 0, 0.24, 1, 0.26),
      hand = b(reachRig, skin, 0, 0, 0, 0.255, 0.25, 0.27);
    const axis = new T.Vector3(0, 1, 0);
    function segment(mesh: T.Mesh, a: T.Vector3, c: T.Vector3) {
      const dir = c.clone().sub(a);
      mesh.position.lerpVectors(a, c, 0.5);
      mesh.scale.y = dir.length() + 0.07;
      mesh.quaternion.setFromUnitVectors(axis, dir.normalize());
    }
    return {
      g,
      head,
      reachRig,
      freeHand() {
        const arm = arms.find((a) => a.visible);
        arm.rotation.x = -1.04;
        arm.rotation.z = 0;
        return arm.localToWorld(new T.Vector3(0, -0.68, 0));
      },
      reach(i: number, point: T.Vector3) {
        arms[i].visible = false;
        reachRig.visible = true;
        const shoulder = arms[i].getWorldPosition(new T.Vector3());
        const dir = point.clone().sub(shoulder),
          distance = dir.length();
        dir.normalize();
        const flex = new T.Vector3(i ? 0.32 : -0.32, -1, -0.32);
        flex.addScaledVector(dir, -flex.dot(dir)).normalize();
        const elbow = shoulder
          .clone()
          .lerp(point, 0.5)
          .addScaledVector(
            flex,
            Math.sqrt(Math.max(0, 0.43 ** 2 - (distance / 2) ** 2)),
          );
        segment(upper, shoulder, elbow);
        segment(fore, elbow, point);
        hand.position.copy(point);
      },
      pose(
        action: string,
        t: number,
        u: number,
        travel: number,
        jaw = 0,
        spread = 0,
        emotion = "Happy",
      ) {
        reachRig.visible = false;
        arms.forEach((a) => (a.visible = true));
        const smile = emotion === "Happy",
          sad = emotion === "Sad",
          worried = emotion === "Worried",
          angry = emotion === "Angry",
          shock = emotion === "Surprised";
        mouth.scale.y = (shock ? 0.085 : 0.035) + 0.155 * jaw;
        mouth.scale.x =
          (shock ? 0.125 : smile ? 0.24 : 0.19) + 0.085 * spread - 0.03 * jaw;
        mouth.position.y = 0.205 - 0.032 * jaw;
        for (let i = 0; i < 2; i++) {
          const side = i ? 1 : -1;
          brows[i].rotation.z =
            side * (angry ? 0.48 : sad || worried ? -0.4 : smile ? 0.09 : 0);
          brows[i].position.y =
            0.56 +
            (shock ? 0.067 : angry ? -0.035 : worried ? 0.026 : 0) +
            jaw * 0.018;
          corners[i].visible = smile || sad || worried;
          corners[i].position.set(
            side * (mouth.scale.x / 2 + 0.008),
            0.205 + (smile ? 0.033 : -0.033),
            0.45,
          );
          corners[i].rotation.z = side * (smile ? -0.52 : 0.52);
        }
        const running = action === "Run",
          moving = running || action === "Walk";
        const phase = travel
          ? (travel * Math.PI) / (running ? 1.05 : 0.65)
          : t * (running ? 10 : 6);
        const stride = moving ? Math.sin(phase) * (running ? 0.83 : 0.48) : 0;
        const bounce = action === "Jump" ? u : 0;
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
          0.035 * Math.sin(t * 4) -
            rise * 0.12 +
            (sad ? 0.17 : shock ? -0.1 : angry ? 0.07 : 0) +
            jaw * 0.043,
          Math.sin(t * 2) * 0.12 - stride * 0.08,
          action === "Wave" ? 0.1 : 0.03 * Math.sin(t * 2),
        );
        for (const eye of eyes)
          eye.scale.y =
            (shock ? 0.21 : angry ? 0.105 : smile ? 0.14 : 0.16) *
            Math.max(0.08, Math.min(1, Math.abs((t % 3.6) - 2.1) * 14));
        const wave =
          action === "Wave"
            ? T.MathUtils.smoothstep(Math.min(u, 1 - u), 0, 0.13)
            : 0;
        legs.forEach((leg, i) => {
          const side = i ? 1 : -1;
          const knee =
            Math.max(0, -side * Math.cos(phase)) *
              (running ? 0.91 : 0.42) *
              Number(moving) +
            0.45 * rise +
            0.46 * crouch;
          shins[i].rotation.x = knee;
          leg.rotation.x = side * stride - knee * 0.55 - rise * 0.22;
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
  const cast = new Map<string, ReturnType<typeof actor>>();
  function person(name: string) {
    if (!cast.has(name)) {
      let h = 2166136261;
      for (const ch of name)
        h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
      const shirt = [
        "#08a986",
        "#e63968",
        "#793bec",
        "#e97814",
        "#156ed8",
        "#dc2740",
        "#178597",
        "#ffa817",
      ][h % 8];
      const hair = ["#39212b", "#73331f", "#302d44", "#d67529", "#592b37"][
        (h >>> 4) % 5
      ];
      const skin = ["#ffb675", "#bd724c", "#f4bc96", "#96513a", "#e19a63"][
        (h >>> 8) % 5
      ];
      cast.set(name, actor(shirt, hair, skin, (h >>> 16) % 4));
    }
    return cast.get(name)!;
  }
  const ball = group(s),
    gift = group(s),
    book = group(s),
    apple = group(s);
  const objects = new Map([
    ["Ball", ball],
    ["Gift", gift],
    ["Book", book],
    ["Apple", apple],
  ]);
  function instance(id: string) {
    if (!objects.has(id)) {
      const clone = objects.get(id.split("#")[0])!.clone();
      clone.scale.setScalar(1);
      s.add(clone);
      objects.set(id, clone);
    }
    return objects.get(id)!;
  }
  const sphere = new T.DodecahedronGeometry(0.25, 1);
  const shell = new T.Mesh(
    sphere,
    new T.MeshLambertMaterial({ color: "#ff5326", flatShading: true }),
  );
  shell.castShadow = true;
  ball.add(shell);
  const band = new T.TorusGeometry(0.244, 0.015, 6, 24);
  for (const a of [0, Math.PI / 2]) {
    const ring = new T.Mesh(band, mats.get(white));
    ring.rotation.y = a;
    ball.add(ring);
  }
  b(gift, "#a52ecd", 0, 0, 0, 0.44, 0.4, 0.42);
  b(gift, "#ef68ed", 0, 0.16, 0, 0.49, 0.11, 0.46);
  b(gift, yellow, 0, 0, 0, 0.09, 0.44, 0.48);
  b(gift, yellow, 0, 0, 0, 0.5, 0.44, 0.08);
  for (const side of [-1, 1])
    b(gift, yellow, side * 0.08, 0.255, 0, 0.16, 0.08, 0.1).rotation.z =
      side * 0.5;
  b(book, white, 0, 0, 0, 0.38, 0.49, 0.1);
  b(book, "#1168c2", -0.19, 0, 0, 0.05, 0.52, 0.14);
  for (const side of [-1, 1])
    b(book, "#11aac9", 0, 0, side * 0.065, 0.41, 0.52, 0.035);
  b(book, yellow, 0, 0.1, 0.09, 0.26, 0.08, 0.02);
  b(apple, "#e32e33", 0, 0, 0, 0.34, 0.34, 0.32);
  b(apple, brown, 0, 0.21, 0, 0.04, 0.11, 0.04);
  b(apple, green, 0.08, 0.24, 0, 0.15, 0.07, 0.08).rotation.z = 0.35;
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
      sphere.dispose();
      band.dispose();
      shell.material.dispose();
      sets.forEach((batch) => {
        batch.dispose();
        batch.material.dispose();
      });
      mats.forEach((m) => m.dispose());
      sun.shadow.dispose();
      r.dispose();
    },
    draw(
      q: Shot,
      u: number,
      t: number,
      jaw = 0,
      spread = 0,
      seconds = 2,
      captions = true,
      line: Reply | Shot = q,
      progress = u,
      firstSeconds = seconds,
      live = new Map<
        string,
        { line: Reply | Shot; phase?: number; jaw: number; width: number }
      >(),
      actionTime = u * seconds,
      tasks = new Map<string, Performance>(),
      steps = new Map<string, Step>(),
      framing?: ReturnType<typeof import("./movement").groupFrame>,
    ) {
      const ease = u * u * (3 - 2 * u),
        motion = 0.7 * u + 0.3 * ease;
      const z = T.MathUtils.lerp(q.start, q.end, motion),
        d = T.MathUtils.lerp(q.dog ?? 0, q.to ?? 0, motion);
      const location = q.location ?? "Town";
      if (!sets.has(location)) sets.set(location, landscape(location));
      sets.forEach((set, key) => (set.visible = key === location));
      (s.background as T.Color).setHex(skies[location]);
      (s.fog as T.FogExp2).color.setHex(
        location === "Town" ? 0xbfe7ff : skies[location],
      );
      cast.forEach((model) => {
        model.g.visible = false;
        model.reachRig.visible = false;
      });
      objects.forEach((o) => {
        o.visible = false;
        o.scale.setScalar(1);
      });
      leo.g.visible = mia.g.visible = pup.visible = !q.speaker;

      let x = 0,
        f = z,
        y = 1.35,
        dog = false,
        both = false,
        girl = false;
      if (q.speaker) {
        const mode = q.interaction ?? "None",
          pair = needsPartner(mode),
          guests = [...(q.guests ?? [])];
        if (q.target && guests.includes(q.target))
          guests.sort(
            (a, b) => Number(b === q.target) - Number(a === q.target),
          );
        const names = [q.speaker, ...guests],
          gesture =
            steps.get(q.speaker)?.contactPhase ??
            contact(actionTime / firstSeconds);
        const leadStep = steps.get(q.speaker);
        const depth = (name: string) => q.start + (steps.get(name)?.z ?? 0);
        const stage = choreography(q, gesture, depth(q.speaker));
        const pairs = new Map<
          string,
          {
            left: boolean;
            source: boolean;
            pose: ReturnType<typeof choreography>;
          }
        >();
        function stagePair(
          a: string,
          b: string,
          interaction: string,
          prop: string,
          u: number,
        ) {
          const left = steps.get(a),
            right = steps.get(b);
          if (!left || !right) return;
          const pose = choreography({ ...q, interaction }, u, depth(a));
          // Move the hand anchors with their actors while they approach.
          const direction = left.goal.x < right.goal.x ? 1 : -1;
          const center = (left.x + right.x) / 2;
          const atLeft = left.x + direction * 0.95;
          const atRight = right.x - direction * 0.95;
          const split = u === 0 || u === 1;
          pose.source.x = direction * pose.source.x + (split ? atLeft : center);
          pose.recipient.x =
            direction * pose.recipient.x + (split ? atRight : center);
          pose.recipient.z += right.z - left.z;
          pairs.set(a, { left: direction > 0, source: true, pose });
          pairs.set(b, { left: direction < 0, source: false, pose });
          if (needsProp(interaction)) {
            const obj = instance(prop);
            obj.visible = true;
            obj.position.copy(pose.object);
            obj.position.x =
              direction * pose.object.x +
              (u === 0 ? atLeft : u === 1 ? atRight : center);
            if (u === 1) obj.position.z += right.z - left.z;
            obj.rotation.set(
              0,
              0.18,
              interaction === "Toss" ? Math.PI * 2 * u : 0,
            );
          }
        }
        if (pair) stagePair(names[0], names[1], mode, q.prop, gesture);
        for (const task of tasks.values())
          if (task.target)
            stagePair(
              task.actor,
              task.target,
              task.interaction,
              task.prop,
              steps.get(task.actor)?.contactPhase ?? contact(task.progress),
            );
        both = names.length > 1;
        const speakerIndex = names.indexOf(line.speaker);
        const laneOf = (n: string) => steps.get(n)?.x ?? 0;
        names.forEach((name, i) => {
          const task = tasks.get(name);
          const own = live.get(name),
            talking = !!own || i === speakerIndex,
            feel = own?.line.expression ?? line.expression ?? "Happy";
          const concern = ["Sad", "Worried", "Angry"].includes(feel);
          const lag = 0.06 + i * 0.047;
          const response = T.MathUtils.clamp(
            (progress - lag) / (1 - lag),
            0,
            1,
          );
          const respond = T.MathUtils.smoothstep(response, 0, 0.18);
          const listener = concern
            ? "Worried"
            : feel === "Surprised"
              ? "Surprised"
              : feel === "Happy"
                ? "Happy"
                : "Neutral";

          const model = person(name),
            lead = i === 0,
            partner = pair && i === 1;
          const duo = pairs.get(name),
            step = steps.get(name),
            offset = step?.x ?? 0,
            moving = step?.walking;
          model.g.visible = true;
          model.g.position.set(offset, 0, depth(name));
          model.g.rotation.y = moving
            ? step.heading
            : duo
              ? duo.left
                ? 0.38
                : -0.38
              : -offset * 0.09;
          const reaction =
            partner && gesture > 0.48
              ? mode === "Toss" && gesture < 0.68
                ? "Surprised"
                : "Happy"
              : "Neutral";
          model.pose(
            moving
              ? task?.action === "Run" || (lead && q.action === "Run")
                ? "Run"
                : "Walk"
              : (task?.action ?? (lead ? q.action : "Idle")),
            t + i * 0.45,
            task?.progress ?? u,
            step?.travel ?? 0,
            own?.jaw ?? (talking ? jaw : 0),
            own?.width ?? (talking ? spread : 0),
            talking
              ? feel
              : respond > 0.45 && listener !== "Neutral"
                ? listener
                : reaction,
          );
          if (both && !moving) {
            const other = talking
              ? names.find((n) => n !== name)
              : line.speaker;
            const gaze = Math.sign(laneOf(other) - laneOf(name));
            const pulse = Math.sin(Math.PI * progress);
            model.head.rotation.y += gaze * (talking ? 0.15 : 0.31) * pulse;
            const phase = talking ? (own?.phase ?? progress) : response;
            const nod =
              Math.sin(Math.PI * (concern ? 2 : 4) * phase) *
              Math.sin(Math.PI * phase);
            if (!talking)
              model.head.rotation.y +=
                gaze * 0.08 * respond * Math.sin(phase * Math.PI);
            if (!talking) {
              model.head.rotation.x += respond * nod * (concern ? 0.065 : 0.15);
              model.head.rotation.z += gaze * pulse * (concern ? 0.13 : 0.05);
              model.g.rotation.x +=
                pulse * (feel === "Surprised" ? -0.075 : 0.045);
            } else if ((own?.line ?? line).gesture === "Shake")
              model.head.rotation.y += 0.29 * nod;
            else if ((own?.line ?? line).gesture === "Nod")
              model.head.rotation.x += 0.21 * nod;
            else model.head.rotation.x += 0.045 * nod;
          }
          if (line.timing === "Interrupt" && !own) {
            const startle = Math.sin(Math.PI * Math.min(1, progress * 3));
            model.head.rotation.x -= 0.21 * startle;
            model.g.rotation.x -= 0.08 * startle;
          }
          if (!duo && task?.prop && needsProp(task.interaction)) {
            const pose = choreography(
              { ...q, interaction: task.interaction },
              step?.contactPhase ?? contact(task.progress),
              model.g.position.z,
            );
            const side = offset > 0 ? 1 : -1;
            model.g.scale.y *= 1 - 0.26 * pose.bend;
            model.head.rotation.x += 0.42 * pose.bend;
            const point = pose.source.clone();
            point.x = offset + side * 0.5;
            point.y += model.g.position.y;
            if (
              task.interaction !== "Pick up" ||
              (step?.contactPhase ?? contact(task.progress)) > 0
            )
              model.reach(side > 0 ? 1 : 0, point);
            const obj = instance(task.prop);
            obj.visible = true;
            obj.position.copy(point);
            obj.position.y =
              task.interaction === "Pick up" &&
              (step?.contactPhase ?? contact(task.progress)) < 0.3
                ? 0.28
                : point.y + 0.08;
            if (
              task.interaction === "Pick up" &&
              (step?.contactPhase ?? contact(task.progress)) < 0.3
            ) {
              obj.position.x = step.goal.x + side * 0.5;
              obj.position.z = q.start + step.goal.z + 0.53;
            }
            obj.rotation.set(0, side * 0.14, 0);
          }
          if (lead && stage.bend) {
            model.g.scale.y *= 1 - 0.27 * stage.bend;
            model.g.rotation.x += 0.28 * stage.bend;
            model.head.rotation.x += 0.27 * stage.bend;
          }
          if (duo) {
            if (!moving || duo.source)
              model.reach(
                duo.left ? 1 : 0,
                duo.source ? duo.pose.source : duo.pose.recipient,
              );
          } else if (lead && needsProp(mode)) {
            const hand = stage.source.clone();
            hand.x += offset;
            stage.object.x += offset;
            if (mode === "Hold") hand.y += model.g.position.y;
            if (mode !== "Pick up" || gesture > 0) model.reach(1, hand);
            stage.object.y += hand.y - stage.source.y;
          }
        });
        const used = new Map<string, number>();
        for (const [prop, name] of q.carried ?? []) {
          const model = person(name),
            obj = instance(prop);
          const side = model.g.position.x > 0 ? 1 : -1;
          const slot = used.get(name) ?? Number(model.reachRig.visible);
          used.set(name, slot + 1);
          const hand =
            slot >= 2
              ? model.g.localToWorld(
                  new T.Vector3(slot === 2 ? -0.42 : 0.42, 0.63, 0.32),
                )
              : model.reachRig.visible
                ? model.freeHand()
                : model.g.localToWorld(new T.Vector3(side * 0.55, 0.99, 0.57));
          if (!model.reachRig.visible) model.reach(side > 0 ? 1 : 0, hand);
          obj.visible = true;
          obj.rotation.set(0, 0.18, 0);
          obj.position.copy(hand);
          obj.position.y += slot >= 2 ? 0 : 0.19;
          obj.scale.setScalar(slot >= 2 ? 0.72 : 1);
        }
        if (!pair && needsProp(mode)) {
          const obj = instance(q.prop);
          obj.visible = true;
          obj.position.copy(stage.object);
          if (mode === "Pick up" && gesture < 0.3 && leadStep) {
            obj.position.x = leadStep.goal.x + 0.7;
            obj.position.z = q.start + leadStep.goal.z + 0.53;
          }
          obj.rotation.set(
            0,
            0.18,
            mode === "Toss"
              ? 2 * Math.PI * T.MathUtils.smoothstep(gesture, 0.32, 0.68)
              : 0,
          );
        }
        if (framing) {
          x = framing.x;
          f = q.start + framing.z;
        } else if (steps.size) {
          const points = [...steps.values()];
          const xs = points.map((p) => p.x),
            zs = points.map((p) => p.z);
          x = (Math.min(...xs) + Math.max(...xs)) / 2;
          f = q.start + (Math.min(...zs) + Math.max(...zs)) / 2;
        }
        if (names.length === 3) y = 1.52;
        if (framing) y = 1.55;
        else if (mode === "Toss") y = 1.67;
      } else {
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
        ((dog = q.focus === "Pup"),
          (both = q.focus === "Both"),
          (girl = q.focus === "Mia"));
        ((x = dog
          ? 0.68
          : girl
            ? 1.25
            : both && z >= 5
              ? 0.8
              : both
                ? 0
                : -0.85),
          (f = dog ? d : girl ? 7 : both ? (z + d) / 2 : z),
          (y = dog ? 0.72 : 1.35));
      }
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
      const crowd = !!framing;
      sets.get(location)!.scale.x = crowd
        ? Math.max(1.6, q.guests.length * 0.56)
        : 1;
      (s.fog as T.FogExp2).density = crowd ? 0.014 : 0.028;
      const fit =
        framing?.distance ??
        Math.max(
          0,
          ...[...steps.values()].map(
            (p) => (Math.abs(p.x - x) + 1.08) / 0.237 + q.start + p.z - f + 0.5,
          ),
        );
      const dist = Math.max(
        fit,
        crowd ? fit * Math.max(1, (move * 0.88) / q.zoom) : 0,
        ((q.guests?.length === 2
          ? 10.6
          : q.speaker && both
            ? 7.4
            : wide
              ? 6.4
              : dog
                ? 3.6
                : both
                  ? 6
                  : 4.65) *
          move) /
          q.zoom,
        q.speaker
          ? q.guests?.length === 2
            ? 10.1
            : q.interaction === "Toss"
              ? 8.45
              : both
                ? 7.1
                : 3.85
          : both
            ? Math.abs(z - d) * 0.5 + 2.8
            : 1.8,
      );
      cam.fov = framing?.fov ?? (wide ? 66 : crane ? 55 : 49);
      cam.updateProjectionMatrix();
      cam.position.set(
        crowd
          ? x + Math.sin(a) * 2
          : T.MathUtils.clamp(x + Math.sin(a) * dist, -3.12, 3.12),
        y +
          (crane
            ? 5 - 4.25 * ease
            : both || girl
              ? 2.25 - 0.3 * ease
              : 0.43 - 0.13 * ease),
        f +
          (crowd
            ? dist
            : q.speaker
              ? Math.sqrt(
                  dist ** 2 - Math.min(3.12, Math.abs(Math.sin(a) * dist)) ** 2,
                )
              : Math.cos(a) * dist),
      );
      cam.lookAt(x, y + (q.action === "Jump" ? 0.24 : 0), f);
      r.render(s, cam);
      ctx.drawImage(r.domElement, 0, 0);
      if (captions && live.size > 1) {
        let top = 36;
        for (const [name, entry] of live)
          if (name !== line.speaker) {
            ctx.fillStyle = "#171427dc";
            ctx.fillRect(20, top, 500, 45);
            ctx.fillStyle = "white";
            ctx.font = "bold 21px Arial";
            ctx.textAlign = "center";
            ctx.fillText(name + " · " + entry.line.text, 270, top + 30, 470);
            top += 50;
          }
      }
      if (line.text.trim() && captions) {
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "center";
        const lines: string[] = [];
        let row = "";
        for (const word of line.text.trim().split(/\s+/)) {
          if (row && ctx.measureText(row + " " + word).width > 455) {
            lines.push(row);
            row = "";
          }
          row = (row + " " + word).trim();
        }
        lines.push(row);
        const page = Math.min(
          Math.ceil(lines.length / 3) - 1,
          Math.floor(progress * Math.ceil(lines.length / 3)),
        );
        const top = 920 - 32 * Math.min(3, lines.length);
        ctx.fillStyle = "#12121bd9";
        ctx.beginPath();
        ctx.roundRect(20, top - 13, 500, 940 - top, 18);
        ctx.fill();
        if (line.speaker) {
          ctx.font = "bold 21px Arial";
          ctx.fillStyle = "#25193d";
          const width = Math.min(440, ctx.measureText(line.speaker).width + 40);
          ctx.beginPath();
          ctx.roundRect(270 - width / 2, top - 48, width, 41, 14);
          ctx.fill();
          ctx.fillStyle = "#dfcaff";
          ctx.fillText(line.speaker, 270, top - 20, 410);
          ctx.font = "bold 24px Arial";
        }
        ctx.fillStyle = "white";
        lines
          .slice(page * 3, page * 3 + 3)
          .forEach((l, i) => ctx.fillText(l, 270, top + 17 + i * 32, 460));
      }
    },
  };
}
