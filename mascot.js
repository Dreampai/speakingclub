/* The 3D parrot in the hero. Drawn entirely in code with three.js (no model file).
   It watches the cursor, blinks, waves when tapped, and says the words under it out loud.
   If 3D isn't available, the logo image stays and the words still work. */
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js";

const btn = document.getElementById("mascot");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const state = { talkUntil: 0, act: "", actStart: -99 };
const now = () => performance.now() / 1000;

/* ---------- speaking (works without 3D too) ---------- */
let voice = null;
const synth = window.speechSynthesis;
function pickVoice() {
  const v = synth ? synth.getVoices().filter((x) => /^en[-_]/i.test(x.lang)) : [];
  voice = v.find((x) => /Google UK English Female|Samantha|Daniel|Karen/i.test(x.name)) || v.find((x) => x.default) || v[0] || null;
}
if (synth) { pickVoice(); synth.addEventListener?.("voiceschanged", pickVoice); }

function say(text, act) {
  window.SCBubble?.say(text);
  state.act = act; state.actStart = now();
  state.talkUntil = now() + 0.35 + text.length * 0.075;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB"; if (voice) { u.voice = voice; u.lang = voice.lang; }
  u.rate = 0.85; u.pitch = 1.35;
  u.onstart = () => { state.talkUntil = now() + 6; };
  u.onend = () => { state.talkUntil = 0; };
  u.onerror = () => { state.talkUntil = Math.min(state.talkUntil, now() + 0.6); };
  synth.speak(u);
}
const greetings = ["Hi!", "Hello, friend!", "Nice to meet you!", "Let's talk!"];
let gi = 0;
btn.addEventListener("click", () => say(greetings[gi++ % greetings.length], "wave"));
const words = [...document.querySelectorAll("#words button")];
words.forEach((b) => b.addEventListener("click", () => {
  words.forEach((x) => x.classList.toggle("on", x === b));
  setTimeout(() => b.classList.remove("on"), 1400);
  say(b.textContent, b.dataset.act);
}));

/* ---------- 3D ---------- */
async function start() {
  const T = await import(THREE_URL);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const C = (h) => new T.Color(h);
  const canvas = btn.querySelector("canvas");
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.NeutralToneMapping;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 40);

  /* soft studio reflections, mainly for the beak and eyes */
  const studio = new T.Scene();
  studio.background = C("#d9d2e6");
  const panel = (c, i, x, y, z, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  panel("#fff6e6", 6, -4, 5, 5, 4, 3); panel("#cfd6ff", 3, 6, 2, 2, 2, 6); panel("#ffd9a0", 1.5, 0, -6, 2, 10, 3);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studio, 0.04).texture;
  scene.environmentIntensity = 0.55;

  const key = new T.DirectionalLight("#fff6e8", 2.1);
  key.position.set(-3, 5.5, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3.5, bottom: -3 });
  const rim = new T.DirectionalLight("#a99bff", 2.2); rim.position.set(5, 3, -4);
  scene.add(key, rim, new T.HemisphereLight("#ffffff", "#ffd486", 0.85));

  /* materials */
  const feather = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const mat = (c, o) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.85, ...o });
  const hoodie = mat("#5f22c2", { sheen: 0.6, sheenColor: C("#a98bff"), sheenRoughness: 0.5 });
  const hoodieDark = mat("#43119a");
  const cream = mat("#fff2d0");
  const beakM = mat("#35107e", { roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const ink = mat("#2a0c66", { roughness: 0.6 });
  const white = mat("#ffffff", { roughness: 0.15, clearcoat: 1 });
  const iris = mat("#5517b4", { roughness: 0.25, clearcoat: 1 });
  const pupilM = mat("#14082e", { roughness: 0.15, clearcoat: 1 });
  const lidM = mat("#f3dcae");
  const tongueM = mat("#ff7d8c", { roughness: 0.5 });

  const add = (parent, geo, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
  };
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  /* a tapered, bendable tube: feathers, beak, brows and sleeves are all made with it */
  function sweep(pts, radius, { flat = 1, seg = 28, rad = 16, up = V(0, 0, 1), from = "#fff2d0", to = from } = {}) {
    const curve = new T.CatmullRomCurve3(pts), pos = [], col = [], idx = [], a = C(from), b = C(to), c = C(from);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, p = curve.getPoint(t), tan = curve.getTangent(t);
      const side = V().crossVectors(up, tan).normalize(), nor = V().crossVectors(tan, side), r = Math.max(radius(t), 0.002);
      c.lerpColors(a, b, T.MathUtils.smoothstep(t, 0.25, 1));
      for (let j = 0; j < rad; j++) {
        const k = (j / rad) * Math.PI * 2, s = Math.cos(k) * r, n = Math.sin(k) * r * flat;
        pos.push(p.x + side.x * s + nor.x * n, p.y + side.y * s + nor.y * n, p.z + side.z * s + nor.z * n);
        col.push(c.r, c.g, c.b);
        if (i < seg) { const q = i * rad + j, w = i * rad + ((j + 1) % rad); idx.push(q, w, q + rad, w, w + rad, q + rad); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const leaf = (w) => (t) => w * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(t * 0.86 + 0.14, 1), 0.8)), 0.75);
  const pill = (w) => (t) => w * Math.pow(Math.max(1 - Math.pow(Math.abs(2 * t - 1), 6), 0), 0.5);

  /* ---- body ---- */
  const bird = group(scene);
  const body = group(bird);
  const torso = add(body, new T.LatheGeometry(new T.SplineCurve([[1.18, -2.6], [1.2, -1.6], [1.13, -0.9], [0.98, -0.4], [0.72, -0.05], [0.4, 0.1]].map((p) => new T.Vector2(...p))).getPoints(30), 56), hoodie);
  torso.scale.z = 0.82;

  /* rolled hood collar with a V at the front, like the logo */
  const ring = (R, r, dip, m, y) => {
    const g = new T.TorusGeometry(R, r, 18, 72); g.rotateX(Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), f = Math.max(Math.cos(Math.atan2(x, z)), 0);
      p.setY(i, p.getY(i) * 1.15 - dip * Math.pow(f, 5) - 0.12 * f * f); p.setZ(i, z * 0.9 + 0.1 * Math.pow(f, 4));
    }
    g.computeVertexNormals(); return add(body, g, m, 0, y, 0);
  };
  ring(0.8, 0.21, 0.4, hoodie, 0.02);
  ring(0.66, 0.15, 0.32, hoodieDark, 0.14);
  const hood = add(body, new T.SphereGeometry(0.85, 40, 28), hoodie, 0, -0.12, -0.62); hood.scale.set(1.08, 0.62, 0.62);

  const strings = [-1, 1].map((s) => {
    const g = group(body, s * 0.36, -0.42, 0.93);
    add(g, new T.SphereGeometry(0.075, 20, 16), cream);
    add(g, new T.CylinderGeometry(0.038, 0.038, 0.5, 14), cream, 0, -0.26, 0);
    add(g, new T.SphereGeometry(0.085, 20, 16), cream, 0, -0.54, 0);
    return g;
  });

  /* wings: sleeve, cuff and three feather fingers */
  const wings = [-1, 1].map((s) => {
    const shoulder = group(body, s * 0.93, -0.42, 0.02);
    add(shoulder, new T.CapsuleGeometry(0.31, 0.62, 14, 32), hoodie, 0, -0.33, 0);
    const elbow = group(shoulder, 0, -0.68, 0);
    add(elbow, new T.CapsuleGeometry(0.285, 0.34, 14, 32), hoodie, 0, -0.17, 0);
    const cuff = add(elbow, new T.TorusGeometry(0.19, 0.09, 14, 32), hoodieDark, 0, -0.45, 0); cuff.rotation.x = Math.PI / 2;
    [-1, 0, 1].forEach((k) => add(elbow, sweep([V(k * 0.07, -0.45, 0), V(k * 0.17, -0.75, 0.03), V(k * 0.27, -1.08 + Math.abs(k) * 0.12, 0.1)], leaf(0.13), { flat: 0.6, to: "#ffd98a" }), feather));
    return { s, shoulder, elbow };
  });

  /* ---- head ---- */
  const neck = group(bird, 0, 0.12, 0);
  const head = group(neck, 0, 0.92, 0);
  const skull = new T.SphereGeometry(1, 64, 48), sp = skull.attributes.position, sc = [];
  for (let i = 0; i < sp.count; i++) {
    const y = sp.getY(i), k = 1 - 0.1 * Math.max(y, 0) + 0.05 * Math.max(-y, 0);
    sp.setXYZ(i, sp.getX(i) * 1.02 * k, y * 1.03, sp.getZ(i) * 0.95 * k);
    const c = C("#fff2d0").lerp(C("#f6dca4"), T.MathUtils.smoothstep(-y, 0.2, 1)); sc.push(c.r, c.g, c.b);
  }
  skull.setAttribute("color", new T.Float32BufferAttribute(sc, 3)); skull.computeVertexNormals();
  add(head, skull, feather);

  /* swept-back crest */
  const crest = [
    [0.40, 0.18, 0.66, 1.16, -0.45, 0.17], [0.28, 0.3, 0.30, 1.42, -0.4, 0.22], [0.14, 0.38, -0.16, 1.52, -0.3, 0.25],
    [-0.02, 0.4, -0.68, 1.42, -0.2, 0.26], [-0.18, 0.36, -1.14, 1.14, -0.12, 0.24], [-0.34, 0.25, -1.36, 0.74, -0.1, 0.2],
  ].map(([x, z, tx, ty, tz, w]) => {
    const g = group(head, x, 0.86 - Math.abs(x) * 0.35, z), dx = tx - x, dy = ty - 0.86, dz = tz - z;
    add(g, sweep([V(0, -0.1, 0), V(dx * 0.2, dy * 0.55 + 0.12, dz * 0.25), V(dx * 0.62, dy * 0.95 + 0.12, dz * 0.65), V(dx, dy, dz)], leaf(w), { flat: 0.45, to: "#ffc845" }), feather);
    return g;
  });

  /* cheek and neck feathers */
  [-1, 1].forEach((s) => {
    [[0.86, 0.2, -0.05, 1.22, -0.12, -0.2, 0.2], [0.88, -0.06, 0.05, 1.24, -0.45, -0.08, 0.2], [0.84, -0.3, 0.14, 1.12, -0.76, 0.06, 0.2], [0.72, -0.5, 0.16, 0.92, -0.98, 0.12, 0.2]]
      .forEach(([x, y, z, tx, ty, tz, w]) => add(head, sweep([V(s * x * 0.86, y + 0.16, z), V(s * (x + 0.14), y - 0.02, z + 0.04), V(s * tx, ty, tz)], leaf(w), { flat: 0.45, up: V(0, 0, 1), to: "#f4cf86" }), feather));
    const blush = add(head, new T.SphereGeometry(0.17, 24, 16), mat("#ffb08a", { roughness: 1 }), s * 0.7, -0.2, 0.655);
    blush.scale.set(1, 0.68, 0.22); blush.rotation.y = s * 0.72; blush.castShadow = false;
  });

  /* eyes with heavy, unimpressed lids */
  const eyes = [-1, 1].map((s) => {
    const socket = group(head, s * 0.45, 0.24, 0.69); socket.rotation.y = s * 0.2;
    const ball = group(socket);
    add(ball, new T.SphereGeometry(0.29, 40, 30), white);
    const cap = (r, a, m) => { const g = new T.SphereGeometry(r, 40, 16, 0, Math.PI * 2, 0, a); g.rotateX(Math.PI / 2); const o = add(ball, g, m); o.castShadow = false; return o; };
    cap(0.294, 0.62, iris); const pupil = cap(0.299, 0.4, pupilM);
    const glint = add(socket, new T.SphereGeometry(0.045, 16, 12), new T.MeshBasicMaterial({ color: "#fff" }), -0.07, 0.05, 0.262); glint.castShadow = false;
    const lid = group(socket);
    add(lid, new T.SphereGeometry(0.325, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), lidM);
    const lash = add(lid, new T.TorusGeometry(0.325, 0.026, 10, 48), ink); lash.rotation.x = Math.PI / 2;
    const brow = group(head, s * 0.45, 0.66, 0.76); brow.rotation.y = s * 0.3;
    add(brow, sweep([V(-0.27, s > 0 ? -0.06 : 0, -0.03), V(0, s > 0 ? 0.08 : 0, 0.05), V(0.27, s > 0 ? -0.04 : 0, -0.03)], pill(0.058), { flat: 0.8 }), ink);
    return { s, ball, lid, brow, glint, pupil };
  });

  /* beak */
  const beak = group(head, 0, -0.17, 0);
  add(beak, sweep([V(0, 0.12, 0.6), V(0, 0.18, 0.98), V(0, 0.04, 1.27), V(0, -0.24, 1.36), V(0, -0.5, 1.25)], (t) => 0.36 * Math.pow(1 - Math.pow(t, 2.3), 0.72) + 0.012, { flat: 0.92, seg: 40, rad: 32, up: V(1, 0, 0) }), beakM);
  const jaw = group(head, 0, -0.34, 0.7);
  add(jaw, sweep([V(0, -0.04, 0), V(0, -0.16, 0.26), V(0, -0.14, 0.46), V(0, -0.06, 0.56)], (t) => 0.25 * Math.pow(1 - Math.pow(t, 2.6), 0.7) + 0.01, { flat: 0.72, seg: 30, rad: 28, up: V(1, 0, 0) }), beakM);
  const tongue = add(jaw, new T.SphereGeometry(0.15, 24, 16), tongueM, 0, 0.1, 0.3); tongue.scale.set(1.05, 0.5, 1.6);

  /* ---------- camera fit ---------- */
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tall = 4.75, wide = 4.25, f = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * 2;
    const d = Math.max(tall / f, wide / (f * camera.aspect));
    camera.position.set(0, 0.95, d); camera.lookAt(0, 0.62, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(() => { resize(); if (!running) frame(); }).observe(canvas);

  /* ---------- behaviour ---------- */
  const look = { x: 0, y: 0, tx: 0, ty: 0, seen: -99 };
  addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    look.tx = T.MathUtils.clamp((e.clientX - r.left - r.width / 2) / (innerWidth * 0.4), -1, 1);
    look.ty = T.MathUtils.clamp(-(e.clientY - r.top - r.height * 0.45) / (innerHeight * 0.5), -1, 1);
    look.seen = now();
  }, { passive: true });

  const v = {}; // smoothed values
  const ease = (k, target, speed, dt) => (v[k] = v[k] === undefined ? target : v[k] + (target - v[k]) * (1 - Math.exp(-speed * dt)));
  let blinkAt = 2, last = now(), glanceAt = 0;

  function pose(t, dt) {
    const a = t - state.actStart, on = (d) => a >= 0 && a < d;
    const talking = t < state.talkUntil, act = on(2.4) ? state.act : "";
    if (t - look.seen > 4 && t > glanceAt) { // nobody is moving the mouse: glance around
      glanceAt = t + 1.8 + Math.random() * 2.5;
      look.tx = (Math.random() - 0.5) * 1.1; look.ty = (Math.random() - 0.4) * 0.5;
    }
    let lx = look.tx, ly = look.ty;
    if (talking && act !== "follow") { lx *= 0.25; ly *= 0.25; }
    if (act === "follow") { lx = Math.sin(a * 4) * 0.95; ly = 0.35 + Math.cos(a * 8) * 0.45; }
    const ex = ease("ex", lx, 14, dt), ey = ease("ey", ly, 14, dt), hx = ease("hx", lx, 5, dt), hy = ease("hy", ly, 5, dt);

    const breathe = calm ? 0 : Math.sin(t * 1.9);
    body.scale.set(1 + breathe * 0.006, 1 + breathe * 0.01, 1 + breathe * 0.01);
    const hop = act === "jump" ? Math.abs(Math.sin(Math.min(a, 1.3) / 1.3 * Math.PI * 2)) * 0.3 : 0;
    bird.position.y = hop + breathe * 0.012;
    neck.rotation.y = hx * 0.5 + (act === "shake" ? Math.sin(a * 16) * 0.2 * Math.max(1 - a / 1.3, 0) : 0);
    neck.rotation.x = -hy * 0.24 + (talking ? Math.sin(t * 9) * 0.025 : 0) + (act === "jump" ? Math.sin(a * 9) * 0.08 : 0);
    neck.rotation.z = -hx * 0.06 + ease("tilt", act === "wave" ? -0.16 : act === "wow" ? 0.12 : 0.03, 7, dt) + breathe * 0.008;
    body.rotation.y = hx * 0.12;

    /* eyes */
    if (t > blinkAt + 0.2) blinkAt = t + 1.8 + Math.random() * 3.5;
    const b = t - blinkAt, blink = !calm && b > 0 && b < 0.2 ? Math.sin(b / 0.2 * Math.PI) : 0;
    const wide = ease("wide", act === "wow" || act === "shake" || act === "follow" ? 1 : act ? 0.55 : 0, 12, dt);
    eyes.forEach((e) => {
      e.ball.rotation.set(-ey * 0.42, ex * 0.5 - e.s * 0.16, 0);
      e.pupil.scale.setScalar(1 + wide * 0.012);
      const open = (e.s < 0 ? -0.22 : -0.42) - wide * 0.65;
      e.lid.rotation.x = T.MathUtils.lerp(open, 1.3, blink);
      e.lid.rotation.z = e.s * 0.05;
      e.brow.position.y = 0.65 + (e.s > 0 ? 0.08 : 0) + wide * 0.12 + ey * 0.03;
      e.brow.rotation.z = e.s > 0 ? -0.1 : -0.04 + wide * 0.12;
    });

    /* beak */
    const mouth = talking ? 0.16 + 0.42 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3 + 1)) : act === "wow" ? 0.55 : window.SCBubble?.typing && !calm ? 0.05 + 0.12 * Math.abs(Math.sin(t * 11)) : 0;
    jaw.rotation.x = ease("jaw", mouth, 26, dt);
    beak.rotation.x = -v.jaw * 0.16;

    /* crest lifts when excited */
    const lift = ease("lift", act ? 1 : talking ? 0.4 : 0, 8, dt);
    crest.forEach((g, i) => { g.rotation.z = -lift * 0.14 * (i / 5) + (calm ? 0 : Math.sin(t * 2.2 + i * 0.7) * 0.02); g.rotation.x = lift * 0.16 + (act ? Math.sin(t * 20 + i) * 0.03 : 0) - hy * 0.05; });

    /* wings */
    const wave = ease("wave", act === "wave" ? 1 : 0, 9, dt), up = ease("up", act === "jump" || act === "wow" ? 1 : 0, 9, dt);
    wings.forEach(({ s, shoulder, elbow }) => {
      const w = s > 0 ? wave : 0;
      shoulder.rotation.z = s * (0.2 + breathe * 0.015 + w * 1.25 + up * 0.3 + (act === "follow" ? 0.35 + Math.sin(a * 22) * 0.2 : 0));
      shoulder.rotation.x = -0.12 - w * 0.25 - up * 0.2;
      elbow.rotation.z = s * (-0.22 + w * (1.65 + Math.sin(t * 11) * 0.36) + up * 2.1);
      elbow.rotation.x = -0.35 * (1 - w);
    });
    strings.forEach((g, i) => { g.rotation.z = Math.sin(t * 2 + i) * 0.03 - hx * 0.08; g.rotation.x = -0.02 + hop * 0.6; });
  }

  let running = false, raf = 0;
  function frame() { const t = now(), dt = Math.min(t - last, 0.05); last = t; pose(t, dt); renderer.render(scene, camera); }
  function loop() { frame(); raf = requestAnimationFrame(loop); }
  function run(on) { if (on === running) return; running = on; if (on) { last = now(); loop(); } else cancelAnimationFrame(raf); }
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(visible && !document.hidden); }).observe(canvas);
  document.addEventListener("visibilitychange", () => run(visible && !document.hidden));
  canvas.addEventListener("webglcontextlost", () => { run(false); btn.classList.remove("ready"); });

  resize(); frame(); btn.classList.add("ready");
  if (!calm) setTimeout(() => { if (!state.act) { state.act = "wave"; state.actStart = now(); } }, 700); // silent hello
  window.SCMascot = { say, state, frame };
}

/* skip 3D on data-saver and very low-memory phones */
const light = navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2);
if (!light) {
  const go = () => start().catch((e) => console.warn("3D parrot unavailable, showing the logo instead:", e));
  if (document.readyState === "complete") go(); else addEventListener("load", go);
}
