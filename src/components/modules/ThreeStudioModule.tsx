import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';

type ScenePresetId = 'satellite' | 'pavilion' | 'reactor' | 'rover';

function buildProceduralModel(
  preset: ScenePresetId,
  roughness: number,
  metalness: number,
  wireframe: boolean
): THREE.Group {
  const group = new THREE.Group();

  const primaryMat = new THREE.MeshStandardMaterial({
    color: '#4f46e5',
    roughness,
    metalness,
    wireframe,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: Math.max(0.1, roughness * 0.6),
    metalness: Math.min(1, metalness + 0.15),
    wireframe,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: Math.max(0.15, roughness),
    metalness: 0.75,
    wireframe,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.28,
    metalness: 0.85,
    wireframe,
  });

  if (preset === 'satellite') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), goldMat);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.12, 0.35, 24), trimMat);
    dish.position.set(0, 1.05, 0);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 12), trimMat);
    antenna.position.set(0, 1.5, 0);

    const wingLeft = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.9), primaryMat);
    wingLeft.position.set(-1.85, 0, 0);
    const wingRight = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.9), primaryMat);
    wingRight.position.set(1.85, 0, 0);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 12), trimMat);
    strut.rotation.z = Math.PI / 2;

    group.add(core, dish, antenna, wingLeft, wingRight, strut);
  } else if (preset === 'pavilion') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 3.0), trimMat);
    plinth.position.y = -0.8;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.22, 3.2), primaryMat);
    roof.position.y = 1.05;
    const skylight = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 1.4), accentMat);
    skylight.position.y = 1.22;

    const pillarGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.7, 16);
    [
      [-1.55, 0.12, -1.15],
      [1.55, 0.12, -1.15],
      [-1.55, 0.12, 1.15],
      [1.55, 0.12, 1.15],
    ].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(pillarGeo, trimMat);
      p.position.set(px, py, pz);
      group.add(p);
    });

    const sculpture = new THREE.Mesh(new THREE.TorusKnotGeometry(0.45, 0.14, 72, 16), goldMat);
    sculpture.position.y = 0.05;
    group.add(plinth, roof, skylight, sculpture);
  } else if (preset === 'reactor') {
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), accentMat);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 16, 48), primaryMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.07, 16, 48), goldMat);
    ring2.rotation.x = Math.PI / 3;
    const ring3 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.06, 16, 48), trimMat);
    ring3.rotation.y = Math.PI / 2.6;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.3, 28), trimMat);
    base.position.y = -1.75;
    group.add(core, ring1, ring2, ring3, base);
  } else {
    // Modular Rover
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 1.4), trimMat);
    chassis.position.y = 0.15;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.15, 1.15), primaryMat);
    deck.position.set(-0.1, 0.5, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 12), trimMat);
    mast.position.set(0.65, 0.85, 0);
    const sensorHead = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.55), accentMat);
    sensorHead.position.set(0.7, 1.32, 0);

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 20);
    [
      [-0.75, -0.25, -0.82],
      [0, -0.25, -0.82],
      [0.75, -0.25, -0.82],
      [-0.75, -0.25, 0.82],
      [0, -0.25, 0.82],
      [0.75, -0.25, 0.82],
    ].forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, goldMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, wy, wz);
      group.add(wheel);
    });

    group.add(chassis, deck, mast, sensorHead);
  }

  return group;
}

export function ThreeStudioModule() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<ScenePresetId>('satellite');
  const [roughness, setRoughness] = useState(0.28);
  const [metalness, setMetalness] = useState(0.55);
  const [lightIntensity, setLightIntensity] = useState(1.8);
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglFallback, setWebglFallback] = useState<string | null>(null);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const autoRotateRef = useRef(autoRotate);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) {
      setWebglFallback('WebGL2 / WebGL is not available in this browser environment.');
      return;
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090F24');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(4.5, 3.2, 5.4);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.2;
    controls.minDistance = 2.5;
    controls.maxDistance = 14;
    controlsRef.current = controls;

    const keyLight = new THREE.DirectionalLight('#ffffff', lightIntensity);
    keyLight.position.set(6, 9, 6);
    const fillLight = new THREE.DirectionalLight('#818cf8', lightIntensity * 0.45);
    fillLight.position.set(-6, 3, -4);
    scene.add(keyLight, fillLight);

    const grid = new THREE.GridHelper(14, 18, '#334155', '#1e293b');
    grid.position.y = -2.0;
    scene.add(grid);

    const modelGroup = buildProceduralModel(preset, roughness, metalness, wireframe);
    scene.add(modelGroup);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    const renderLoop = () => {
      controls.update();
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(renderLoop);
    };
    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      modelGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [preset, roughness, metalness, lightIntensity, wireframe]);

  const handleResetView = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(4.5, 3.2, 5.4);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1228]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Box className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Three.js Interactive 3D Workspace
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Drag to orbit, scroll/pinch to zoom, and customize PBR materials &amp; lighting.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'satellite', label: 'Solar Satellite' },
              { id: 'pavilion', label: 'Glass Pavilion' },
              { id: 'reactor', label: 'Crystal Reactor' },
              { id: 'rover', label: 'Modular Rover' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreset(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                preset === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Viewport Stage (no backdrop-blur over WebGL canvas) */}
      <div className="relative h-[460px] w-full overflow-hidden rounded-2xl border border-slate-300 bg-[#090F24] dark:border-slate-800">
        {webglFallback ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm text-amber-200">
            {webglFallback}
          </div>
        ) : (
          <div ref={mountRef} className="h-full w-full" />
        )}

        {/* Collapsible Bottom Control Dock (solid surface, zero blur) */}
        <div className="absolute inset-x-3 bottom-3 rounded-xl border border-slate-700 bg-[#0B1228]/95 p-3 text-slate-100 sm:inset-x-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-indigo-300">Scene &amp; Material Controls</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#101A3B] px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset View
              </button>
              <button
                type="button"
                onClick={() => setDockOpen((d) => !d)}
                aria-label={dockOpen ? 'Collapse 3D controls' : 'Expand 3D controls'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-[#101A3B] text-slate-200 cursor-pointer"
              >
                {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {dockOpen && (
            <div className="mt-3 grid gap-4 border-t border-slate-800 pt-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>Roughness</span>
                  <span className="tabular-nums">{roughness.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.05}
                  value={roughness}
                  onChange={(e) => setRoughness(Number(e.target.value))}
                  className="mt-1 w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>Metalness</span>
                  <span className="tabular-nums">{metalness.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={metalness}
                  onChange={(e) => setMetalness(Number(e.target.value))}
                  className="mt-1 w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>Key Light</span>
                  <span className="tabular-nums">{lightIntensity.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={3.5}
                  step={0.1}
                  value={lightIntensity}
                  onChange={(e) => setLightIntensity(Number(e.target.value))}
                  className="mt-1 w-full accent-indigo-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRotate}
                  onChange={(e) => setAutoRotate(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-500"
                />
                <span>Auto-Rotate Orbit</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wireframe}
                  onChange={(e) => setWireframe(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-500"
                />
                <span>Wireframe Mesh</span>
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
