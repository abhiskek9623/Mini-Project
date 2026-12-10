"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface ParticleWaveProps {
  className?: string;
}

const VERTEX = /* glsl */ `
  attribute float scale;
  uniform float uTime;
  void main() {
    vec3 p = position;
    float s = scale;
    p.y += (sin(p.x + uTime) * 0.5) + (cos(p.y + uTime) * 0.1) * 2.0;
    p.x += (sin(p.y + uTime) * 0.5);
    s += (sin(p.x + uTime) * 0.5) + (cos(p.y + uTime) * 0.1) * 2.0;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = s * 15.0 * (1.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  void main() {
    gl_FragColor = vec4(uColor, 0.5);
  }
`;

const isDark = () => document.documentElement.classList.contains("dark");
const backgroundFor = (dark: boolean) => new THREE.Color(dark ? 0x000000 : 0xffffff);
const particleColorFor = (dark: boolean) =>
  dark ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(0, 0, 0);

/**
 * Full-viewport animated particle wave. Reads the `dark` class on <html> to
 * pick colours. Place it inside a `fixed inset-0` wrapper.
 */
function ParticleWave({ className = "" }: ParticleWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const getSize = () => ({ w: window.innerWidth, h: window.innerHeight });

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    } catch {
      return; // WebGL unavailable: the page still works without the backdrop
    }

    const { w, h } = getSize();
    const camera = new THREE.PerspectiveCamera(75, w / h, 0.01, 1000);
    camera.position.set(0, 6, 5);
    const scene = new THREE.Scene();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    renderer.setClearColor(backgroundFor(isDark()));

    // Fewer particles on small screens keeps phones smooth.
    const gap = 0.3;
    const amount = w < 768 ? 120 : 200;
    const count = amount * amount;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    let i = 0;
    let j = 0;
    for (let ix = 0; ix < amount; ix++) {
      for (let iy = 0; iy < amount; iy++) {
        positions[i] = ix * gap - (amount * gap) / 2;
        positions[i + 1] = 0;
        positions[i + 2] = iy * gap - (amount * gap) / 2;
        scales[j] = 1;
        i += 3;
        j++;
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("scale", new THREE.BufferAttribute(scales, 1));

    const material = new THREE.ShaderMaterial({
      transparent: true,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: particleColorFor(isDark()) },
      },
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Gentle camera parallax that follows the pointer.
    const target = new THREE.Vector2(0, 0);
    const current = new THREE.Vector2(0, 0);

    const render = () => {
      camera.position.x = current.x * 1.5;
      camera.position.z = 5 + current.y * 0.8;
      camera.lookAt(scene.position);
      renderer.render(scene, camera);
    };

    let frame = 0;
    const tick = () => {
      material.uniforms.uTime.value += 0.05;
      current.lerp(target, 0.04);
      render();
      frame = requestAnimationFrame(tick);
    };

    const syncTheme = () => {
      const dark = isDark();
      material.uniforms.uColor.value = particleColorFor(dark);
      renderer.setClearColor(backgroundFor(dark));
      if (reduceMotion) render();
    };

    const onResize = () => {
      const size = getSize();
      camera.aspect = size.w / size.h;
      camera.updateProjectionMatrix();
      renderer.setSize(size.w, size.h, false);
      if (reduceMotion) render();
    };

    const onMouseMove = (e: MouseEvent) => {
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    window.addEventListener("resize", onResize);

    if (reduceMotion) {
      material.uniforms.uTime.value = 2;
      render();
    } else {
      window.addEventListener("mousemove", onMouseMove);
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      scene.remove(particles);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}

export { ParticleWave };
