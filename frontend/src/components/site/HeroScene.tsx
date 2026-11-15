'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * La scène du héros : chaque point est un dossier de candidature.
 * progress = 0 → nuée de dossiers en suspension (le dépôt).
 * progress = 1 → les mêmes points alignés en UNE seule ligne de lumière qui file vers l'horizon
 *   (l'idée de la marque : des milliers de lumières qui s'alignent en une seule ligne).
 *   Le rang = la place dans la file : la tête (les lauréats, ambre) touche l'horizon.
 *   La file avance doucement : les dossiers circulent le long de la ligne.
 */
const vert = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform vec3 uFar;
  uniform vec3 uNear;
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
    float stagger = aRand.x * 0.22 + aRank * 0.18;
    float m = smoothstep(stagger, stagger + 0.42, uProgress);
    vMix = m;
    // la file avance : chaque point glisse lentement vers l'horizon, puis reprend sa place en bout de file
    float s = fract(aRank - uTime * 0.012 * m);
    vRank = s;
    float q = pow(s, 1.6); // plus dense vers la tête
    vec3 axis = mix(uFar, uNear, q);
    // épaisseur : un fil fin, un peu de halo autour
    float ang = aRand.y * 6.2831;
    float rad = (aRand.z * aRand.z) * 0.05 + step(0.985, aRand.x) * 0.06;
    vec3 start = swirl(position, uTime);
    vec3 end = axis + vec3(cos(ang) * rad, sin(ang) * rad * 0.6, 0.0);
    // un léger arc pendant le trajet : les dossiers « montent » vers leur rang
    vec3 mid = mix(start, end, 0.5) + vec3(0.0, 0.35 * (1.0 - aRank), 0.25);
    vec3 a = mix(start, mid, m);
    vec3 b = mix(mid, end, m);
    vec3 p = mix(a, b, m);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = uSize * (0.6 + aRand.z * 0.8) * mix(1.0, 0.34, m);
    gl_PointSize = max(mix(1.0, 2.2, m) * uPixelRatio, size * uPixelRatio * (1.0 / -mv.z));
    // les points proches de la caméra restent doux (bokeh), la ligne lointaine est nette
    float near = smoothstep(-3.0, 2.6, p.z);
    vAlpha = mix(0.3 + aRand.z * 0.55, mix(0.95, 0.35, near), m);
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
    // la tête de file passe à l'ambre : l'aube des lauréats
    float laureat = smoothstep(0.16, 0.02, vRank) * smoothstep(0.7, 0.95, uProgress) * vMix;
    col = mix(col, amber, laureat);
    gl_FragColor = vec4(col, disc * vAlpha);
  }
`;

export function HeroScene({ progressRef, reduced, markers }: { progressRef: React.RefObject<number>; reduced: boolean; markers?: React.RefObject<(HTMLElement | null)[]> }) {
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

    // --- rang de chaque point dans la file (la ligne elle-même est calculée dans le shader)
    for (let k = 0; k < COUNT; k++) rank[k] = Math.random();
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
      // la ligne : de l'horizon (loin, au-dessus du centre) jusque sous le bord bas de l'écran, à droite
      // calés pour que le point de fuite tombe sur l'aube dessinée en CSS (58 % / 38 %, mobile 50 % / 22 %)
      uFar: { value: new THREE.Vector3(small ? 0 : 3.3, small ? 7.8 : 3.1, -28) },
      uNear: { value: new THREE.Vector3(small ? 0.6 : 1.1, small ? -3.6 : -2.9, 3.6) },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    // --- le fil de lumière : un ruban de l'horizon jusqu'au bord de l'écran (cœur net + halo large)
    const ribbonVert = /* glsl */ `
      attribute float aT;
      attribute float aSide;
      varying float vT;
      varying float vSide;
      void main() {
        vT = aT; vSide = aSide;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`;
    const ribbonFrag = /* glsl */ `
      uniform float uOpacity;
      uniform float uGlow;
      varying float vT;
      varying float vSide;
      void main() {
        float across = 1.0 - abs(vSide);
        float core = pow(across, uGlow);
        vec3 royal = vec3(0.36, 0.48, 1.0);
        vec3 amber = vec3(1.0, 0.72, 0.3);
        vec3 col = mix(amber, royal, smoothstep(0.0, 0.22, vT));
        float fade = smoothstep(0.0, 0.03, vT) * (1.0 - smoothstep(0.8, 1.0, vT) * 0.6);
        gl_FragColor = vec4(col, core * fade * uOpacity);
      }`;
    const SEG = 64;
    const mkRibbon = (width: number, glow: number, alpha: number) => {
      const far = uniforms.uFar.value, near = uniforms.uNear.value;
      const pos: number[] = [], t: number[] = [], side: number[] = [], idx: number[] = [];
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG;
        const q = Math.pow(u, 1.6);
        const x = far.x + (near.x - far.x) * q, y = far.y + (near.y - far.y) * q, z = far.z + (near.z - far.z) * q;
        pos.push(x - width, y, z, x + width, y, z);
        t.push(q, q); side.push(-1, 1);
        if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
      g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
      g.setIndex(idx);
      const m = new THREE.ShaderMaterial({ vertexShader: ribbonVert, fragmentShader: ribbonFrag, uniforms: { uOpacity: { value: 0 }, uGlow: { value: glow } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, m);
      scene.add(mesh);
      return { mesh, g, m, alpha };
    };
    const ribbons = [mkRibbon(0.012, 1.4, 0.95), mkRibbon(0.09, 3.0, 0.35)];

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

    const v3 = new THREE.Vector3();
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
      const lineIn = Math.min(1, Math.max(0, (p - 0.62) / 0.25));
      // étiquettes du classement accrochées à la ligne (projetées en 2D)
      const ms = markers?.current;
      if (ms) {
        const far = uniforms.uFar.value, near = uniforms.uNear.value;
        ms.forEach((m, i) => {
          if (!m) return;
          const q = Number(m.dataset.q || 0);
          v3.set(far.x + (near.x - far.x) * q, far.y + (near.y - far.y) * q, far.z + (near.z - far.z) * q).applyEuler(points.rotation).project(camera);
          const x = (v3.x * 0.5 + 0.5) * el.clientWidth, y = (-v3.y * 0.5 + 0.5) * el.clientHeight;
          const a = Math.min(1, Math.max(0, (p - 0.8 - i * 0.03) / 0.08));
          m.style.transform = `translate3d(${x}px, ${y}px, 0) translate(14px, -50%) scale(${0.94 + a * 0.06})`;
          m.style.opacity = String(a);
        });
      }
      ribbons.forEach((r) => {
        r.mesh.rotation.copy(points.rotation);
        (r.m.uniforms.uOpacity.value as number) = lineIn * r.alpha * (0.9 + Math.sin(t * 1.4) * 0.1);
      });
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
      ribbons.forEach((r) => { r.g.dispose(); r.m.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [progressRef, reduced, markers]);

  return <div ref={host} className="absolute inset-0" aria-hidden="true" />;
}
