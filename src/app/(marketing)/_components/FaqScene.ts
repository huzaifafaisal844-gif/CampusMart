// One WebGL renderer draws every FAQ object, then copies each frame onto that card's own 2D canvas.
// Hover turns the object toward the pointer plus a slow spin; leaving returns it along the shortest angle.
import * as THREE from "three";

const INK = { blue: 0x0078bf, pink: 0xff48b0, teal: 0x00838a, yellow: 0xffd400, red: 0xb5301a, ink: 0x15171a, paper: 0xf4f0e4 };
const mat = (color: number, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function hourglass() {
  const g = new THREE.Group();
  const wood = mat(INK.blue, 0.6);
  for (const y of [-0.95, 0.95]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.16, 40), wood); d.position.y = y; g.add(d); }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 12), wood);
    p.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); g.add(p);
  }
  // glass bulbs from one lathe profile, sand as two cones
  const pts = [0, 0.15, 0.3, 0.42, 0.48, 0.42, 0.25, 0.08].map((r, i) => new THREE.Vector2(r + 0.02, i * 0.12));
  const bulb = new THREE.LatheGeometry(pts, 40);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.2, transparent: true, opacity: 0.35 });
  const top = new THREE.Mesh(bulb, glass); top.position.y = 0.02; g.add(top);
  const bottom = new THREE.Mesh(bulb, glass); bottom.rotation.x = Math.PI; bottom.position.y = -0.02; g.add(bottom);
  const sand = mat(INK.yellow, 0.9);
  const s1 = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.38, 32), sand); s1.position.y = -0.66; g.add(s1);
  const s2 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 32), sand); s2.rotation.x = Math.PI; s2.position.y = 0.3; g.add(s2);
  g.scale.setScalar(0.85); // tallest of the set; keeps its frame clear while turning
  return g;
}

function magnifier() {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 20, 60), mat(INK.ink, 0.35, 0.6)); g.add(rim);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.6, 48), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
  g.add(lens);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 20), mat(INK.pink, 0.55));
  handle.position.set(0.72, -0.72, 0); handle.rotation.z = Math.PI / 4; g.add(handle);
  g.rotation.z = 0.15;
  return g;
}

function pin() {
  const g = new THREE.Group();
  const red = mat(INK.red, 0.4);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 40, 24), red); head.position.y = 0.45; g.add(head);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.05, 40), red); tip.rotation.x = Math.PI; tip.position.y = -0.3; g.add(tip);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), mat(INK.paper, 0.6)); dot.position.set(0, 0.5, 0.42); g.add(dot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 12, 48), mat(INK.teal, 0.6)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.86; g.add(ring);
  return g;
}

function coins() {
  const g = new THREE.Group();
  const gold = mat(0xf2c230, 0.35, 0.25), geo = new THREE.CylinderGeometry(0.55, 0.55, 0.13, 48);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(geo, gold); c.position.set(Math.sin(i * 2.1) * 0.05, -0.75 + i * 0.14, Math.cos(i * 1.7) * 0.05); g.add(c); }
  const lone = new THREE.Mesh(geo, gold); lone.position.set(0.15, 0.35, 0.1); lone.rotation.set(1.25, 0, 0.3); g.add(lone);
  const mark = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 40), mat(0xc7961a, 0.4, 0.25)); mark.position.copy(lone.position); mark.rotation.copy(lone.rotation); mark.rotateX(Math.PI / 2); mark.translateZ(0.07); g.add(mark);
  return g;
}

const BUILD: Record<string, () => THREE.Group> = { hourglass, magnifier, pin, coins };

export function mountFaqScene(root: HTMLElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power", preserveDrawingBuffer: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const dpr = Math.min(devicePixelRatio, 2);

  // One lighting recipe for the set: broad warm key, cool edge light, low fill.
  const lights = () => {
    const l = new THREE.Group();
    l.add(new THREE.HemisphereLight(0xfff8ec, 0x8f8878, 1.1));
    const key = new THREE.DirectionalLight(0xfff1de, 2.6); key.position.set(3, 4, 5); l.add(key);
    const rim = new THREE.DirectionalLight(0xcfe3ff, 1.4); rim.position.set(-4, 2, -3); l.add(rim);
    return l;
  };

  const items = [...root.querySelectorAll<HTMLElement>(".faq-art")].map((art) => {
    const canvas = document.createElement("canvas");
    art.append(canvas);
    const scene = new THREE.Scene();
    scene.add(lights());
    const pivot = new THREE.Group(), pose = BUILD[art.dataset.obj ?? "pin"]();
    pose.rotation.y += -0.5; pose.rotation.x += 0.18; // starting three-quarter view
    pivot.add(pose); scene.add(pivot);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0.35, 4.7); camera.lookAt(0, 0, 0);
    const card = art.closest("a")!;
    return { art, canvas, ctx: canvas.getContext("2d")!, scene, camera, pivot, card, yaw: 0, spin: 0, hover: false, px: 0, dirty: true };
  });

  const size = () => {
    for (const it of items) {
      const w = it.art.clientWidth, h = it.art.clientHeight;
      it.canvas.width = Math.round(w * dpr); it.canvas.height = Math.round(h * dpr);
      it.camera.aspect = w / h; it.camera.updateProjectionMatrix(); it.dirty = true;
    }
    kick();
  };

  let raf = 0, last = 0;
  const frame = (t: number) => {
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
    let busy = false;
    for (const it of items) {
      if (!reduced && it.hover) it.spin += 0.58 * dt;
      const target = it.hover ? it.px * 0.7 + it.spin : 0;
      // return along the shortest angle, not a long rewind
      const delta = Math.atan2(Math.sin(target - it.yaw), Math.cos(target - it.yaw));
      it.yaw += reduced ? delta : delta * (1 - Math.exp(-10 * dt));
      if (Math.abs(delta) > 0.001 || it.hover) { busy = true; it.dirty = true; }
      if (!it.dirty) continue;
      const r = it.art.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      it.pivot.rotation.y = it.yaw;
      renderer.setSize(it.canvas.width, it.canvas.height, false);
      renderer.render(it.scene, it.camera);
      it.ctx.clearRect(0, 0, it.canvas.width, it.canvas.height);
      it.ctx.drawImage(renderer.domElement, 0, 0);
      it.dirty = false;
    }
    raf = busy && !reduced ? requestAnimationFrame(frame) : 0;
    if (!raf) last = 0;
  };
  const kick = () => { raf ||= requestAnimationFrame(frame); };

  const offs: (() => void)[] = [];
  for (const it of items) {
    const move = (e: PointerEvent) => { const r = it.art.getBoundingClientRect(); it.px = ((e.clientX - r.left) / r.width - 0.5) * 2; it.hover = true; kick(); };
    const leave = () => { it.hover = false; it.spin = 0; kick(); };
    it.card.addEventListener("pointermove", move); it.card.addEventListener("pointerleave", leave);
    const focus = () => { it.hover = true; kick(); };
    it.card.addEventListener("focus", focus); it.card.addEventListener("blur", leave);
    offs.push(() => {
      it.card.removeEventListener("pointermove", move); it.card.removeEventListener("pointerleave", leave);
      it.card.removeEventListener("focus", focus); it.card.removeEventListener("blur", leave);
    });
  }
  const ro = new ResizeObserver(size); ro.observe(root);
  root.dataset.live = "";
  size();

  return () => {
    cancelAnimationFrame(raf); ro.disconnect(); offs.forEach((f) => f());
    for (const it of items) { it.canvas.remove(); it.scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
    renderer.dispose();
    delete root.dataset.live;
  };
}
