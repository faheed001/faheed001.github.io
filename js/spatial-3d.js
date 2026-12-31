/**
 * Global 3D WebGL Spatial Universe & Antigravity Camera Flight Engine
 * Powers the full-page persistent 3D spatial field for The Ayaan Foundation.
 * Built with Three.js:
 *   - Section-Aware 3D Floating Cyber Artifacts & Polyhedral Crystals
 *   - Cinematic Camera Flight linked to Scroll Position & Pointer Inertia
 *   - Interactive Antigravity Force Field & Hologram Wireframe Mode
 *   - 60–120 FPS Rendering with Battery Conservation & Tab Sleep
 */
import * as THREE from 'three';

export function initSpatial3D() {
  const canvas = document.getElementById('spatial3DCanvas');
  if (!canvas) return;

  // Check WebGL availability
  try {
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return;
  } catch (e) {
    return;
  }

  const isReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSaveData = typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData;
  if (isReduce || isSaveData) return;
  const isMobile = window.innerWidth < 768 || (typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  const maxPixelRatio = isMobile ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.5);

  // 1. Scene, Camera, & High-Performance Renderer
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xf5efe6, 0.012);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(0, 0, 32);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isMobile,
    powerPreference: isMobile ? 'low-power' : 'high-performance'
  });
  renderer.setPixelRatio(maxPixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;

  // 2. Lighting Rig for Spatial Field
  const ambientLight = new THREE.AmbientLight(0xf5efe6, 3.2);
  scene.add(ambientLight);

  const mainLight = new THREE.DirectionalLight(0xc99e3d, 3.2);
  mainLight.position.set(20, 30, 25);
  scene.add(mainLight);

  const cyanLight = new THREE.PointLight(0xd4af37, 4.2, 60);
  cyanLight.position.set(-18, -10, 15);
  scene.add(cyanLight);

  const pinkLight = new THREE.PointLight(0x8f6a16, 3.6, 60);
  pinkLight.position.set(18, -25, 10);
  scene.add(pinkLight);

  // Dynamic Theme Synchronization for 3D Spatial Field
  function updateThemeSpatial() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      if (scene.fog) scene.fog.color.setHex(0xf5efe6);
      ambientLight.color.setHex(0xf5efe6);
      ambientLight.intensity = 3.6;
      mainLight.color.setHex(0x8f6a16);
      mainLight.intensity = 3.2;
      cyanLight.color.setHex(0xd4af37);
      cyanLight.intensity = 4.2;
      pinkLight.color.setHex(0x14213d);
      pinkLight.intensity = 3.6;
    } else {
      if (scene.fog) scene.fog.color.setHex(0x0f1624);
      ambientLight.color.setHex(0x172133);
      ambientLight.intensity = 2.8;
      mainLight.color.setHex(0xd4af37);
      mainLight.intensity = 3.2;
      cyanLight.color.setHex(0xf5efe6);
      cyanLight.intensity = 4.0;
      pinkLight.color.setHex(0xe5c56f);
      pinkLight.intensity = 3.6;
    }
  }
  updateThemeSpatial();

  if (typeof MutationObserver !== 'undefined') {
    const themeObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === 'data-theme') {
          updateThemeSpatial();
          break;
        }
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  // 4. Section-Aware 3D Floating Cyber Artifacts & Polyhedra
  const artifactsGroup = new THREE.Group();
  scene.add(artifactsGroup);

  // Lightweight PBR material avoids per-frame full-screen transmission render passes
  function createCrystalMat(colorHex, emissiveHex, opacity = 0.65) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: 0.52,
      metalness: 0.42,
      roughness: 0.2,
      transparent: true,
      opacity: opacity,
      wireframe: false
    });
  }

  // Common wireframe material for hologram transitions
  const wireframeCyanMat = new THREE.MeshBasicMaterial({
    color: 0xd4af37,
    wireframe: true,
    transparent: true,
    opacity: 0.75
  });

  const wireframePurpleMat = new THREE.MeshBasicMaterial({
    color: 0x14213d,
    wireframe: true,
    transparent: true,
    opacity: 0.75
  });

  const wireframePinkMat = new THREE.MeshBasicMaterial({
    color: 0xc99e3d,
    wireframe: true,
    transparent: true,
    opacity: 0.75
  });

  // Array of interactive floating artifacts with individual rotation speeds
  const floatingArtifacts = [];

  function addArtifact(mesh, targetY, targetX, targetZ, rotSpeedX, rotSpeedY, rotSpeedZ, label) {
    mesh.position.set(targetX, targetY, targetZ);
    mesh.userData = {
      baseY: targetY,
      baseX: targetX,
      baseZ: targetZ,
      rotSpeedX,
      rotSpeedY,
      rotSpeedZ,
      label,
      origMaterial: mesh.material
    };
    artifactsGroup.add(mesh);
    floatingArtifacts.push(mesh);
    return mesh;
  }

  // --- Artifact 1: Hero Ambient Cyber Gyro Rings (V16 Portfolio Signature) ---
  const heroGyroGroup = new THREE.Group();
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.04, 12, 56), createCrystalMat(0xd4af37, 0x14213d, 0.55));
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.035, 12, 48), createCrystalMat(0x14213d, 0xd4af37, 0.55));
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.03, 12, 44), createCrystalMat(0xe5c56f, 0xc99e3d, 0.50));
  ring2.rotation.x = Math.PI / 2.5;
  ring3.rotation.y = Math.PI / 3;
  heroGyroGroup.add(ring1);
  heroGyroGroup.add(ring2);
  heroGyroGroup.add(ring3);
  addArtifact(heroGyroGroup, 2, 14, -8, 0.003, 0.006, 0.002, 'HeroGyro');

  // --- Artifact 3: Live Classroom Holographic Data Obelisk & Concentric Rings (Y: -36) ---
  const cockpitHoloGroup = new THREE.Group();
  const obeliskGeo = new THREE.OctahedronGeometry(2.6, 0);
  const obelisk = new THREE.Mesh(obeliskGeo, createCrystalMat(0x14213d, 0x1e2f52, 0.55));
  const obeliskRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.045, 12, 48), createCrystalMat(0xd4af37, 0x14213d, 0.65));
  obeliskRing.rotation.x = Math.PI / 3;
  cockpitHoloGroup.add(obelisk);
  cockpitHoloGroup.add(obeliskRing);
  addArtifact(cockpitHoloGroup, -38, -14, -6, 0.005, 0.008, 0.003, 'CockpitObelisk');

  // --- Artifact 4: Courses Section Floating Icosahedron Crystal & Orbital Satellites (Y: -62) ---
  const coursesCrystalGroup = new THREE.Group();
  const icosaGeo = new THREE.IcosahedronGeometry(2.4, 0);
  const icosaMesh = new THREE.Mesh(icosaGeo, createCrystalMat(0x14213d, 0xd4af37, 0.68));
  coursesCrystalGroup.add(icosaMesh);

  // Tiny orbiting particle prisms
  const miniPrismGeo = new THREE.TetrahedronGeometry(0.35);
  const miniPrismMat = new THREE.MeshStandardMaterial({ color: 0xc99e3d, emissive: 0xe5c56f, emissiveIntensity: 0.72 });
  const miniPrisms = [];
  for (let p = 0; p < 4; p++) {
    const mp = new THREE.Mesh(miniPrismGeo, miniPrismMat);
    coursesCrystalGroup.add(mp);
    miniPrisms.push({ mesh: mp, angle: (p * Math.PI) / 2, radius: 3.4, speed: 0.015 + p * 0.004 });
  }
  addArtifact(coursesCrystalGroup, -64, 15, -5, 0.004, 0.007, 0.002, 'CoursesCrystal');

  // --- Artifact 5: Why Section 4D Tesseract Wireframe Hypercube (Y: -92) ---
  const tesseractGroup = new THREE.Group();
  const outerCube = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 3.6), createCrystalMat(0x14213d, 0xd4af37, 0.35));
  const innerCube = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 2.0), createCrystalMat(0xc99e3d, 0xe5c56f, 0.55));
  outerCube.material.wireframe = true;
  tesseractGroup.add(outerCube);
  tesseractGroup.add(innerCube);
  addArtifact(tesseractGroup, -94, -13, -7, 0.006, 0.009, 0.004, 'WhyTesseract');

  // --- Artifact 6: Stats & How-it-Works Dynamic Gyroscopic Vortex (Y: -122) ---
  const statsVortexGroup = new THREE.Group();
  const gyroA = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.05, 12, 48), createCrystalMat(0xe5c56f, 0xc99e3d, 0.65));
  const gyroB = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.04, 12, 44), createCrystalMat(0xd4af37, 0x14213d, 0.65));
  gyroA.rotation.x = Math.PI / 4;
  gyroB.rotation.y = Math.PI / 3;
  statsVortexGroup.add(gyroA);
  statsVortexGroup.add(gyroB);
  addArtifact(statsVortexGroup, -125, 0, -10, 0.008, 0.012, 0.005, 'StatsGyro');

  // --- Artifact 7: Alumni & Contact Polyhedral Diamond Gemstone (Y: -176) ---
  const diamondGeo = new THREE.OctahedronGeometry(2.5, 1);
  const diamondMesh = new THREE.Mesh(diamondGeo, createCrystalMat(0xc99e3d, 0xe5c56f, 0.68));
  addArtifact(diamondMesh, -176, -14, -6, 0.005, 0.007, 0.003, 'OutcomesDiamond');

  // 5. Scroll Flight & Camera Positioning Engine
  let targetCamY = 0;
  let targetCamZ = 32;
  let currentCamY = 0;
  let currentCamZ = 32;
  let scrollProgress = 0;
  let cachedMaxScroll = 1;

  function updateMaxScroll() {
    cachedMaxScroll = Math.max(1, (document.documentElement.scrollHeight || document.body.scrollHeight) - window.innerHeight);
  }
  window.addEventListener('resize', updateMaxScroll, { passive: true });
  window.addEventListener('load', updateMaxScroll, { passive: true });
  updateMaxScroll();

  function updateScroll() {
    const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    scrollProgress = Math.min(1, Math.max(0, scrollY / cachedMaxScroll));

    // Camera travels smoothly down the Y axis through the 3D space
    // and gently pulls in and out along the Z axis for cinematic breathing
    targetCamY = -scrollProgress * 215;
    targetCamZ = 30 + Math.sin(scrollProgress * Math.PI * 3) * 6;
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  // 6. Interactive Mouse Antigravity Field & Parallax
  const mouse = { x: 0, y: 0 };
  const targetMouse = { x: 0, y: 0 };

  window.addEventListener('pointermove', (e) => {
    targetMouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
    targetMouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  // 7. Responsive Resizing
  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', handleResize, { passive: true });

  // 8. Hologram Mode Stub
  window.setSpatial3DHologram = function() {};

  // 9. 3D Spatial Grid Mode Toggle
  let isGridActive = true;
  window.toggleSpatialGrid = function() {
    isGridActive = !isGridActive;
    canvas.style.opacity = isGridActive ? '1' : '0.15';
    if (isGridActive && isVisible && !rafId && !isReduce && !document.hidden) {
      getDelta();
      tick();
    }
    return isGridActive;
  };

  // 10. High-Performance 60–120 FPS Render Loop with Visibility Caching
  let isVisible = true;
  let rafId = 0;
  const startTime = performance.now();
  let lastTime = performance.now();
  function getDelta() {
    const now = performance.now();
    const d = (now - lastTime) / 1000;
    lastTime = now;
    return Math.min(d, 0.1);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (isVisible && isGridActive && !rafId && !isReduce) {
      getDelta(); // flush delta
      tick();
    }
  });

  let frameCount = 0;
  function tick() {
    if (document.hidden || !isVisible || !isGridActive) {
      rafId = 0;
      return;
    }

    frameCount++;
    if (isMobile && frameCount % 2 !== 0) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const delta = getDelta();
    const elapsedTime = (performance.now() - startTime) / 1000;

    // Smooth Lerp for Camera Flight
    currentCamY += (targetCamY - currentCamY) * 0.055;
    currentCamZ += (targetCamZ - currentCamZ) * 0.055;

    // Smooth Lerp for Mouse Parallax
    mouse.x += (targetMouse.x - mouse.x) * 0.06;
    mouse.y += (targetMouse.y - mouse.y) * 0.06;

    camera.position.y = currentCamY;
    camera.position.z = currentCamZ;
    camera.position.x = mouse.x * 2.8;

    // Camera look target tracks down the spatial spine
    camera.lookAt(mouse.x * 0.8, currentCamY - 1.5, 0);

    // Subtle gentle camera roll for flight immersion
    camera.rotation.z = mouse.x * -0.015;

    // Animate Floating Cyber Artifacts with frustum distance culling & squared distance
    floatingArtifacts.forEach((mesh) => {
      if (Math.abs(mesh.position.y - currentCamY) > 36) return;

      const u = mesh.userData;
      mesh.rotation.x += u.rotSpeedX;
      mesh.rotation.y += u.rotSpeedY;
      mesh.rotation.z += u.rotSpeedZ;

      // Antigravity levitation wave
      mesh.position.y = u.baseY + Math.sin(elapsedTime * 1.4 + u.baseX) * 0.65;
      mesh.position.x = u.baseX + Math.cos(elapsedTime * 0.9 + u.baseY) * 0.35;

      // Mouse repulsion / proximity reaction (using squared distance: 18 * 18 = 324)
      const dx = mouse.x * 12 - mesh.position.x;
      const dy = (currentCamY + mouse.y * 10) - mesh.position.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < 324) {
        mesh.rotation.y += 0.015;
      }
    });

    // Orbit Mini-prisms around Courses crystal
    miniPrisms.forEach((p) => {
      p.angle += p.speed;
      p.mesh.position.x = Math.cos(p.angle) * p.radius;
      p.mesh.position.z = Math.sin(p.angle) * p.radius;
      p.mesh.position.y = Math.sin(p.angle * 2) * 0.8;
      p.mesh.rotation.x += 0.03;
      p.mesh.rotation.y += 0.02;
    });

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }

  if (!isReduce) {
    tick();
  } else {
    renderer.render(scene, camera);
  }
}
