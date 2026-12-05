/* TypeDesk 3D scene
 * Scene lifecycle and renderer/camera/resize approach adapted from:
 * https://github.com/doinel1a/vite-three-js (MIT)
 * The TypeDesk scene itself is an original adaptation for low-power mobile devices.
 */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js";

(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = window.matchMedia("(max-width: 700px)").matches;
  const targets = [
    ".landing-page .hero-visual",
    ".app-shell .research-feature-card",
    ".research-shell .research-hero",
    ".auth-page .auth-hero",
    ".practice-shell .practice-card",
    ".admin-shell",
    ".rewards-wrap"
  ];
  const host = document.querySelector(targets.join(","));
  if (!host || !("WebGLRenderingContext" in window)) return;

  const canvas = document.createElement("canvas");
  canvas.className = "td-3d-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !isMobile,
      powerPreference: "low-power"
    });
  } catch (error) {
    canvas.classList.add("td-3d-fallback");
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 0, 7);
  const group = new THREE.Group();
  scene.add(group);

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.38, 2),
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#4aaef3"),
      metalness: 0.28,
      roughness: 0.2,
      transparent: true,
      opacity: 0.16,
      wireframe: false,
      clearcoat: 0.9
    })
  );
  group.add(core);

  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.4, 2)),
    new THREE.LineBasicMaterial({ color: "#2d91e8", transparent: true, opacity: 0.48 })
  );
  group.add(wire);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: "#43bce9",
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide
  });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.012, 8, 120), ringMaterial);
  ringA.rotation.set(1.0, 0.45, 0.2);
  group.add(ringA);
  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.008, 8, 120),
    new THREE.MeshBasicMaterial({ color: "#6b8ef1", transparent: true, opacity: 0.28 })
  );
  ringB.rotation.set(0.2, 1.15, 0.8);
  group.add(ringB);

  const dotGeometry = new THREE.SphereGeometry(0.035, 8, 8);
  const dotMaterial = new THREE.MeshBasicMaterial({ color: "#2878ed" });
  const dots = new THREE.Group();
  const count = isMobile ? 16 : 30;
  for (let i = 0; i < count; i++) {
    const dot = new THREE.Mesh(dotGeometry, dotMaterial);
    const phi = Math.acos(2 * (i + 0.5) / count - 1);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const radius = 2.5 + (i % 4) * 0.12;
    dot.position.set(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi)
    );
    dots.add(dot);
  }
  group.add(dots);

  scene.add(new THREE.AmbientLight("#ffffff", 1.2));
  const keyLight = new THREE.PointLight("#75cfff", 18, 18);
  keyLight.position.set(3, 3, 4);
  scene.add(keyLight);
  const fillLight = new THREE.PointLight("#648bff", 12, 18);
  fillLight.position.set(-3, -2, 2);
  scene.add(fillLight);

  const resize = () => {
    const rect = host.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.6));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.position.z = width < 500 ? 8.5 : 7;
    renderer.render(scene, camera);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  let pointerX = 0;
  let pointerY = 0;
  const onPointer = (event) => {
    const rect = host.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.3;
    pointerY = ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.25;
  };
  host.addEventListener("pointermove", onPointer, { passive: true });

  let frame = 0;
  const clock = new THREE.Clock();
  const render = () => {
    const t = clock.getElapsedTime();
    if (!reducedMotion) {
      group.rotation.y += (pointerX * 0.12 + 0.0015 - group.rotation.y * 0.0005);
      group.rotation.x += (pointerY * 0.1 - group.rotation.x * 0.0005);
      ringA.rotation.z = Math.sin(t * 0.18) * 0.18;
      ringB.rotation.x += 0.0008;
      core.rotation.y += 0.0018;
      wire.rotation.y = core.rotation.y;
      group.position.y = Math.sin(t * 0.45) * 0.07;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  };

  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !frame) render();
    if (!entry.isIntersecting && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }, { threshold: 0.02 });
  visibility.observe(host);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!document.hidden && !frame && host.getBoundingClientRect().height > 0) {
      render();
    }
  });
  window.addEventListener("pagehide", () => {
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    visibility.disconnect();
    renderer.dispose();
  }, { once: true });
})();
