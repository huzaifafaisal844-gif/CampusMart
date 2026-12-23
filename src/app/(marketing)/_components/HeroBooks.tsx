"use client";
// The Three.js scene. Only ever loaded through HeroStage (next/dynamic), never on phones.
import { useEffect, useRef } from "react";
import * as THREE from "three";

// Same spot inks as the catalogue illustrations, so the 3D stack reads as part of the print set.
const SPINES = [0x0078bf, 0xff48b0, 0x00838a, 0xffd400, 0xb5301a, 0xd9d3c3];
const PAGES = 0xf4f0e4;

export default function HeroBooks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 2.2, 7);

    // A stack of textbooks: box per book, spine colour on the long sides, page-block colour on the edges.
    const stack = new THREE.Group();
    stack.scale.setScalar(1.15);
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const pageMat = new THREE.MeshStandardMaterial({ color: PAGES, roughness: 0.9, metalness: 0 });
    mats.push(pageMat);
    let y = -1.2;
    SPINES.forEach((c, i) => {
      const h = 0.26 + ((i * 37) % 5) * 0.04;
      const w = 2.3 - ((i * 53) % 4) * 0.12, d = 1.6 - ((i * 29) % 3) * 0.1;
      const g = new THREE.BoxGeometry(w, h, d);
      const cover = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.05 });
      geos.push(g); mats.push(cover);
      // +x, -x, +y, -y, +z, -z faces: pages show on one long edge and both ends
      const book = new THREE.Mesh(g, [pageMat, cover, cover, cover, pageMat, cover]);
      book.position.y = y + h / 2;
      book.rotation.y = (((i * 71) % 9) - 4) * 0.07;
      book.position.x = (((i * 43) % 5) - 2) * 0.05;
      book.castShadow = book.receiveShadow = true;
      stack.add(book);
      y += h + 0.012;
    });
    scene.add(stack);

    // Spines (the -x faces) turn toward the camera; base rotation ~70°.
    // The red stencil tag that sits on top: the one accent, like the site's.
    const tagGeo = new THREE.BoxGeometry(0.9, 0.04, 0.42);
    const tagMat = new THREE.MeshStandardMaterial({ color: 0xb5301a, roughness: 0.6 });
    geos.push(tagGeo); mats.push(tagMat);
    const tag = new THREE.Mesh(tagGeo, tagMat);
    tag.position.set(0.35, y + 0.02, 0.25); tag.rotation.y = -0.4; tag.castShadow = true;
    stack.add(tag);

    scene.add(new THREE.HemisphereLight(0xfff8ec, 0x8f8878, 1.1));
    const key = new THREE.DirectionalLight(0xfff4e6, 2.8);
    key.position.set(3.5, 6, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -4; key.shadow.camera.right = key.shadow.camera.top = 4;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffd9c9, 0.7);
    rim.position.set(-4, 2, -3);
    scene.add(rim);
    const floorGeo = new THREE.PlaneGeometry(12, 12);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.16 });
    geos.push(floorGeo); mats.push(floorMat);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.21; floor.receiveShadow = true;
    scene.add(floor);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Damped pointer target, split between a small orbit and a lean of the stack.
    const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => { target.x = e.clientX / window.innerWidth - 0.5; target.y = e.clientY / window.innerHeight - 0.5; };
    if (!reduce) window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0, visible = true;
    const resize = () => {
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    const render = (t = 0) => {
      const s = t / 1000;
      cur.x += (target.x - cur.x) * 0.05; cur.y += (target.y - cur.y) * 0.05;
      stack.rotation.y = 1.2 + (reduce ? 0 : Math.sin(s * 0.25) * 0.25 + cur.x * 0.6);
      stack.position.y = reduce ? 0 : Math.sin(s * 0.8) * 0.06;
      camera.position.x = cur.x * 1.2; camera.position.y = 2.2 - cur.y * 0.8;
      camera.lookAt(0, -0.1, 0);
      renderer.render(scene, camera);
      if (!reduce && visible) raf = requestAnimationFrame(render);
    };
    // Stop drawing when the hero scrolls out of view.
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(render);
    });
    io.observe(canvas);
    const onResize = () => { resize(); if (reduce) render(); };
    window.addEventListener("resize", onResize);
    resize(); render();
    canvas.dataset.ready = "1";

    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", onMove);
      geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
