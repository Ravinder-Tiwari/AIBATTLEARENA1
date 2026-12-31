import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function BattleArena3D() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.z = 8;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Model A Core (Electric Indigo)
    const geoA = new THREE.IcosahedronGeometry(1.3, 1);
    const matA = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const coreA = new THREE.Mesh(geoA, matA);
    coreA.position.set(-4.5, 1.2, 0);
    scene.add(coreA);

    // Model B Core (Vibranium Violet)
    const geoB = new THREE.IcosahedronGeometry(1.3, 1);
    const matB = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const coreB = new THREE.Mesh(geoB, matB);
    coreB.position.set(4.5, 1.2, 0);
    scene.add(coreB);

    // 3D Energy Particles clashing between the two models
    const particleCount = 140;
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 3;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 3;
      velocities[i] = (Math.random() > 0.5 ? 1 : -1) * (0.015 + Math.random() * 0.025);
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x818cf8,
      size: 0.06,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let animId;
    const startTime = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = (performance.now() - startTime) * 0.001;

      coreA.rotation.x = t * 0.4;
      coreA.rotation.y = t * 0.6;
      coreA.position.y = 1.2 + Math.sin(t * 1.5) * 0.35;

      coreB.rotation.x = -t * 0.4;
      coreB.rotation.y = -t * 0.6;
      coreB.position.y = 1.2 + Math.cos(t * 1.5) * 0.35;

      const posAttr = particleGeo.getAttribute('position');
      for (let i = 0; i < particleCount; i++) {
        let x = posAttr.getX(i) + velocities[i];
        if (x > 3.2) x = -3.2;
        if (x < -3.2) x = 3.2;
        posAttr.setX(i, x);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container || !container.clientWidth || !container.clientHeight) return;
      const aspect = container.clientWidth / container.clientHeight;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);

      const isNarrow = container.clientWidth < 768;
      const spreadX = isNarrow ? 2.1 : aspect < 1.4 ? 3.2 : 4.5;
      const scale = isNarrow ? 0.65 : aspect < 1.4 ? 0.85 : 1;
      coreA.position.x = -spreadX;
      coreB.position.x = spreadX;
      coreA.scale.setScalar(scale);
      coreB.scale.setScalar(scale);
    };
    handleResize();

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      geoA.dispose();
      matA.dispose();
      geoB.dispose();
      matB.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="pointer-events-none absolute inset-0 z-0 opacity-75" />;
}
