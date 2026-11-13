'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * La scène du héros : chaque point est un dossier de candidature.
 * progress = 0 → nuée de dossiers en suspension (le dépôt).
 * progress = 1 → les mêmes points rangés en barres décroissantes (le classement au barème).
 * Les premiers rangs passent à l'ambre : les lauréats.
 */
const vert = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute vec3 aEnd;
  attribute vec3 aRand;
  attribute float aRank;
  varying float vMix;
  varying float vRank;
  varying float vAlpha;

  vec3 swirl(vec3 p, float t) {
    float a = t * (0.06 + aRand.x * 0.05) + aRand.y * 6.2831;
    float c = cos(a), s = sin(a);
    p.xz = mat2(c, -s, s, c) * p.xz;
    p.y += sin(t * 0.4 + aRand.z * 6.2831) * 0.08;
    return p;
  }

  void main() {
    float stagger = aRand.x * 0.35 + aRank * 0.25;
    float m = smoothstep(stagger, stagger + 0.55, uProgress);
    vMix = m;
    vRank = aRank;
    vec3 start = swirl(position, uTime);
    vec3 end = aEnd + vec3(0.0, sin(uTime * 1.3 + aRand.y * 6.0) * 0.004, 0.0);
    // un léger arc pendant le trajet : les dossiers « montent » vers leur rang
    vec3 mid = mix(start, end, 0.5) + vec3(0.0, 0.35 * (1.0 - aRank), 0.25);
    vec3 a = mix(start, mid, m);
    vec3 b = mix(mid, end, m);
    vec3 p = mix(a, b, m);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = uSize * (0.6 + aRand.z * 0.8) * mix(1.0, 0.75, m);
    gl_PointSize = size * uPixelRatio * (1.0 / -mv.z);
    vAlpha = mix(0.3 + aRand.z * 0.55, 0.9, m);
  }
`;
const frag = /* glsl */ `
  varying float vMix;
  varying float vRank;
  varying float vAlpha;
  uniform float uProgress;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float disc = smoothstep(0.5, 0.0, d);
    vec3 royal = vec3(0.24, 0.36, 0.96);
    vec3 pale = vec3(0.78, 0.83, 1.0);
    vec3 amber = vec3(1.0, 0.69, 0.13);
    vec3 col = mix(royal, pale, smoothstep(0.15, 0.0, d));
    float laureat = step(vRank, 0.12) * smoothstep(0.82, 1.0, uProgress);
    col = mix(col, amber, laureat);
    gl_FragColor = vec4(col, disc * vAlpha);
  }
`;

export function HeroScene({ progressRef, reduced }: { progressRef: React.RefObject<number>; reduced: boolean }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    } catch {
      el.dataset.fallback = '1';
      return;
    }
    const small = window.innerWidth < 768;
    const COUNT = small ? 3800 : 7600;
    const dpr = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 6);

    // --- positions de départ : une nuée en coquille, dense au centre
    const start = new Float32Array(COUNT * 3);
    const end = new Float32Array(COUNT * 3);
    const rand = new Float32Array(COUNT * 3);
    const rank = new Float32Array(COUNT);

    // --- positions d'arrivée : 16 barres classées, la première est la plus longue
    const ROWS = 16;
    const weights = Array.from({ length: ROWS }, (_, i) => 1 - (i / ROWS) * 0.78 - (i === 0 ? 0 : 0.02));
    const total = weights.reduce((a, b) => a + b, 0);
    const width = small ? 3.1 : 3.9;
    const rowGap = small ? 0.16 : 0.15;
    const left = small ? -width / 2 : -0.55;
    const top = ((ROWS - 1) * rowGap) / 2 + (small ? 0.55 : 0.25);
    let k = 0;
    for (let r = 0; r < ROWS; r++) {
      const n = r === ROWS - 1 ? COUNT - k : Math.round((weights[r] / total) * COUNT);
      for (let j = 0; j < n && k < COUNT; j++, k++) {
        const u = Math.random();
        end[k * 3] = left + u * width * weights[r];
        end[k * 3 + 1] = top - r * rowGap + (Math.random() - 0.5) * 0.07;
        end[k * 3 + 2] = (Math.random() - 0.5) * 0.08;
        rank[k] = r / (ROWS - 1);
      }
    }
    for (let i = 0; i < COUNT; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const rad = 1.1 + Math.pow(Math.random(), 0.6) * 1.9;
      start[i * 3] = rad * Math.sin(ph) * Math.cos(th) * 1.25 + (small ? 0 : 1.6);
      start[i * 3 + 1] = rad * Math.cos(ph) * 0.8;
      start[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th) - 0.6;
      rand[i * 3] = Math.random();
      rand[i * 3 + 1] = Math.random();
      rand[i * 3 + 2] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(start, 3));
    geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 3));
    geo.setAttribute('aRank', new THREE.BufferAttribute(rank, 1));
    const uniforms = {
      uProgress: { value: reduced ? 1 : 0 },
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uSize: { value: small ? 52 : 64 },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.position.z = w / h < 1 ? 8.2 : 6;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    let raf = 0;
    const timer = new THREE.Timer();
    let p = uniforms.uProgress.value;
    const loop = (now?: number) => {
      raf = requestAnimationFrame(loop);
      timer.update(now);
      if (!visible) return;
      const t = timer.getElapsed();
      uniforms.uTime.value = reduced ? 0 : t;
      const target = reduced ? 1 : progressRef.current ?? 0;
      p += (target - p) * 0.08;
      uniforms.uProgress.value = p;
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      const settle = 1 - p * 0.7;
      points.rotation.y = mouse.x * 0.22 * settle + Math.sin(t * 0.1) * 0.05 * settle;
      points.rotation.x = mouse.y * 0.12 * settle;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [progressRef, reduced]);

  return <div ref={host} className="absolute inset-0" aria-hidden="true" />;
}
