import { Rocket, Sparkles, Telescope, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { cn } from '@/lib/utils';
import type { GeoPoint, SpaceZoomMode } from '@/types';
import {
  createCosmicTarget3D,
  createEarthGlobe,
  createStarfield,
  detectCosmicTarget,
  isDeepSpaceBillboard,
  latLngToVec3,
} from './space3d';

const FALLBACK_ORIGIN: GeoPoint = { lat: 45.5017, lng: -73.5673 };
let cachedUserGeo: GeoPoint | null = null;
let geoRequested = false;

function useUserOrigin(explicitGeo?: GeoPoint): GeoPoint {
  const [userGeo, setUserGeo] = useState<GeoPoint | null>(cachedUserGeo);
  useEffect(() => {
    if (explicitGeo || cachedUserGeo || geoRequested) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    geoRequested = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        cachedUserGeo = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserGeo(cachedUserGeo);
      },
      () => {
        /* permission denied or insecure HTTP — use fallback */
      },
      { timeout: 4000, maximumAge: 600_000 },
    );
  }, [explicitGeo]);
  return explicitGeo ?? userGeo ?? FALLBACK_ORIGIN;
}

const CONSTELLATIONS: Record<
  string,
  { stars: Array<{ x: number; y: number; mag: number }>; edges: Array<[number, number]> }
> = {
  orion: {
    stars: [
      { x: -0.35, y: -0.62, mag: 1.7 },
      { x: 0.34, y: -0.56, mag: 1.5 },
      { x: -0.14, y: -0.02, mag: 1.3 },
      { x: 0.0, y: 0.0, mag: 1.4 },
      { x: 0.14, y: 0.02, mag: 1.3 },
      { x: -0.28, y: 0.62, mag: 1.4 },
      { x: 0.38, y: 0.66, mag: 1.8 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [2, 5],
      [4, 6],
      [5, 6],
    ],
  },
  ursa_major: {
    stars: [
      { x: -0.78, y: -0.15, mag: 1.4 },
      { x: -0.45, y: -0.22, mag: 1.4 },
      { x: -0.15, y: -0.05, mag: 1.3 },
      { x: 0.12, y: 0.06, mag: 1.2 },
      { x: 0.16, y: 0.38, mag: 1.3 },
      { x: 0.62, y: 0.36, mag: 1.4 },
      { x: 0.66, y: 0.02, mag: 1.6 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  cassiopeia: {
    stars: [
      { x: -0.72, y: -0.18, mag: 1.4 },
      { x: -0.34, y: 0.25, mag: 1.5 },
      { x: 0.02, y: -0.06, mag: 1.5 },
      { x: 0.38, y: 0.28, mag: 1.4 },
      { x: 0.72, y: -0.22, mag: 1.3 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  cygnus: {
    stars: [
      { x: 0.0, y: -0.68, mag: 1.7 },
      { x: 0.0, y: -0.12, mag: 1.4 },
      { x: 0.0, y: 0.62, mag: 1.3 },
      { x: -0.62, y: -0.08, mag: 1.3 },
      { x: 0.62, y: -0.14, mag: 1.3 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [3, 1],
      [1, 4],
    ],
  },
  scorpius: {
    stars: [
      { x: -0.58, y: -0.55, mag: 1.3 },
      { x: -0.42, y: -0.42, mag: 1.4 },
      { x: -0.25, y: -0.28, mag: 1.8 },
      { x: -0.12, y: 0.04, mag: 1.3 },
      { x: 0.0, y: 0.34, mag: 1.2 },
      { x: 0.22, y: 0.56, mag: 1.3 },
      { x: 0.48, y: 0.54, mag: 1.4 },
      { x: 0.6, y: 0.34, mag: 1.5 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
    ],
  },
  leo: {
    stars: [
      { x: -0.58, y: -0.35, mag: 1.3 },
      { x: -0.4, y: -0.52, mag: 1.4 },
      { x: -0.25, y: -0.26, mag: 1.3 },
      { x: -0.26, y: 0.02, mag: 1.4 },
      { x: -0.18, y: 0.32, mag: 1.8 },
      { x: 0.28, y: 0.22, mag: 1.4 },
      { x: 0.66, y: 0.2, mag: 1.6 },
      { x: 0.32, y: -0.06, mag: 1.3 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 3],
    ],
  },
  lyra: {
    stars: [
      { x: 0.0, y: -0.56, mag: 1.8 },
      { x: -0.22, y: -0.22, mag: 1.2 },
      { x: 0.16, y: -0.18, mag: 1.2 },
      { x: -0.12, y: 0.38, mag: 1.3 },
      { x: 0.24, y: 0.42, mag: 1.3 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
    ],
  },
  crux: {
    stars: [
      { x: 0.0, y: -0.62, mag: 1.5 },
      { x: 0.0, y: 0.62, mag: 1.8 },
      { x: -0.44, y: -0.04, mag: 1.5 },
      { x: 0.42, y: -0.08, mag: 1.6 },
    ],
    edges: [
      [0, 1],
      [2, 3],
    ],
  },
  pegasus: {
    stars: [
      { x: -0.42, y: -0.42, mag: 1.5 },
      { x: 0.42, y: -0.42, mag: 1.5 },
      { x: 0.42, y: 0.42, mag: 1.5 },
      { x: -0.42, y: 0.42, mag: 1.5 },
      { x: -0.78, y: 0.56, mag: 1.2 },
      { x: 0.78, y: -0.54, mag: 1.2 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [3, 4],
      [1, 5],
    ],
  },
  taurus: {
    stars: [
      { x: -0.66, y: -0.48, mag: 1.4 },
      { x: -0.54, y: -0.08, mag: 1.3 },
      { x: -0.18, y: 0.05, mag: 1.8 },
      { x: 0.05, y: 0.16, mag: 1.2 },
      { x: 0.18, y: -0.08, mag: 1.2 },
      { x: 0.62, y: -0.42, mag: 1.3 },
      { x: 0.68, y: 0.36, mag: 1.3 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
      [3, 6],
    ],
  },
  aquila: {
    stars: [
      { x: 0.0, y: -0.52, mag: 1.8 },
      { x: -0.22, y: -0.34, mag: 1.2 },
      { x: 0.22, y: -0.34, mag: 1.2 },
      { x: 0.0, y: 0.06, mag: 1.3 },
      { x: -0.48, y: 0.44, mag: 1.2 },
      { x: 0.48, y: 0.44, mag: 1.2 },
    ],
    edges: [
      [1, 0],
      [0, 2],
      [0, 3],
      [3, 4],
      [3, 5],
    ],
  },
  draco: {
    stars: [
      { x: -0.62, y: 0.42, mag: 1.4 },
      { x: -0.38, y: 0.18, mag: 1.3 },
      { x: -0.18, y: -0.08, mag: 1.3 },
      { x: 0.12, y: -0.22, mag: 1.4 },
      { x: 0.42, y: -0.02, mag: 1.3 },
      { x: 0.56, y: -0.34, mag: 1.5 },
      { x: 0.3, y: -0.52, mag: 1.4 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
};

export function parseConstellationKey(imageUrl?: string): string | null {
  if (!imageUrl?.startsWith('constellation:')) return null;
  const key = imageUrl.slice('constellation:'.length).trim().toLowerCase();
  return key in CONSTELLATIONS ? key : null;
}

interface Props {
  imageUrl?: string;
  geo?: GeoPoint;
  totalSec: number;
  timeLeft: number;
  reading?: boolean;
  revealed?: boolean;
  mode?: SpaceZoomMode;
  className?: string;
}

/**
 * Real Three.js 3D WebGL Reverse Space Zoom:
 * 1) 0% → 16%: Liftoff directly from your [lat, lng] on the 3D Earth globe.
 * 2) 16% → 30%: Real 3D camera flip-around (180° slew from Earth → deep space).
 * 3) 30% → 100%: Real 3D fly-through straight toward the rotating 3D target
 *    (planet with rings, ISS/JWST/Hubble/Voyager spacecraft, 3D spiral galaxy,
 *    volumetric nebula, or 3D star constellation — visible early so players can
 *    spot it and race to answer!).
 */
export function ReverseSpaceZoomViewer({
  imageUrl,
  geo,
  totalSec,
  timeLeft,
  reading = false,
  revealed = false,
  mode = 'speed',
  className,
}: Props) {
  const origin = useUserOrigin(geo);
  const glHostRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(revealed ? 1 : 0);
  const targetKind = detectCosmicTarget(imageUrl);
  const constellationKey = parseConstellationKey(imageUrl);

  const durationSec = Math.max(1, totalSec || 20);
  const [p, setP] = useState(revealed ? 1 : 0);
  const anchorRef = useRef({ wallMs: performance.now(), progress: revealed ? 1 : 0 });

  useEffect(() => {
    if (revealed) {
      anchorRef.current = { wallMs: performance.now(), progress: 1 };
      progressRef.current = 1;
      setP(1);
      return;
    }
    const base = reading ? 0 : Math.max(0, Math.min(1, (durationSec - timeLeft) / durationSec));
    anchorRef.current = { wallMs: performance.now(), progress: base };
  }, [timeLeft, durationSec, reading, revealed]);

  useEffect(() => {
    if (revealed) {
      progressRef.current = 1;
      setP(1);
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      const next = reading
        ? 0
        : Math.max(
            0,
            Math.min(
              1,
              anchorRef.current.progress +
                Math.min(1.15, (now - anchorRef.current.wallMs) / 1000) / durationSec,
            ),
          );
      progressRef.current = next;
      setP(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [durationSec, reading, revealed]);

  // Mount full real-time 3D WebGL scene: Earth at origin, 3D cosmic target ahead along launch normal!
  useEffect(() => {
    const host = glHostRef.current;
    if (!host) return;

    const w = host.clientWidth || 640;
    const h = host.clientHeight || 360;
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0x02040c, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 600);

    // Launch axis points radially straight out from the user's [lat, lng] on Earth!
    const launchDir = latLngToVec3(origin.lat, origin.lng, 1).normalize();
    // Build an orthonormal up vector so the 180° camera flip is buttery smooth
    const worldUp = Math.abs(launchDir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const sideAxis = new THREE.Vector3().crossVectors(worldUp, launchDir).normalize();
    const camUp = new THREE.Vector3().crossVectors(launchDir, sideAxis).normalize();

    // Dynamic front-3/4 sunlight aligned to BOTH Earth's launch face AND the target planet's approaching face!
    const earthSun = new THREE.DirectionalLight(0xffffff, 2.2);
    earthSun.position.copy(
      launchDir.clone().multiplyScalar(18).addScaledVector(sideAxis, 10).addScaledVector(camUp, 8),
    );
    scene.add(earthSun);

    const targetSun = new THREE.DirectionalLight(0xffffff, 2.3);
    targetSun.position.copy(
      launchDir.clone().multiplyScalar(-18).addScaledVector(sideAxis, 14).addScaledVector(camUp, 10),
    );
    scene.add(targetSun);

    scene.add(new THREE.AmbientLight(0xe2e8f0, 0.42));

    const stars = createStarfield(3000, 220);
    scene.add(stars);

    // Earth sits at (0, 0, 0) with radius 2.2
    const earthRadius = 2.2;
    const earth = createEarthGlobe(earthRadius, { lat: origin.lat, lng: origin.lng });
    scene.add(earth);

    // Place the 3D cosmic target 44 units out along the launch ray
    const targetDist = 44;
    const targetPos = launchDir.clone().multiplyScalar(targetDist);

    const targetObj = createCosmicTarget3D(
      targetKind,
      constellationKey ? CONSTELLATIONS[constellationKey] : undefined,
      revealed,
    );
    targetObj.position.copy(targetPos);
    // Orient constellations & deep-space Hubble planes to face the approaching camera
    targetObj.lookAt(0, 0, 0);
    scene.add(targetObj);

    const onResize = () => {
      if (!host) return;
      const nw = host.clientWidth || 640;
      const nh = host.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(host);
    window.addEventListener('resize', onResize);

    let raf = 0;
    const render = () => {
      const prog = progressRef.current;

      // Rotate Earth clouds & gently spin planets/spacecraft (never spin flat galaxies edge-on!)
      const clouds = earth.getObjectByName('clouds');
      if (clouds) clouds.rotation.y += 0.0005;
      if (isDeepSpaceBillboard(targetKind)) {
        targetObj.lookAt(camera.position);
      } else if (targetKind !== 'constellation') {
        targetObj.rotation.y += 0.0045;
      }

      if (revealed) {
        // Reveal view: parked right in front of the 3D cosmic target
        const closePos = launchDir.clone().multiplyScalar(targetDist - 6.8);
        camera.position.copy(closePos);
        camera.up.copy(camUp);
        camera.lookAt(targetPos);
      } else {
        // ── Act 1 (0.00 → 0.12): Liftoff from user's location on Earth ──
        // ── Act 2 (0.11 → 0.24): Real 3D 180° camera flip around! ──
        // ── Act 3 (0.18 → 0.72): Fast flight straight to full close-up of the 3D target ──
        // ── Act 4 (0.72 → 1.00): Gentle close-up showcase orbit so everyone has time to answer! ──
        const liftoff = Math.max(0, Math.min(1, prog / 0.12));
        const flipRaw = Math.max(0, Math.min(1, (prog - 0.11) / 0.13));
        const flip = flipRaw * flipRaw * (3 - 2 * flipRaw);
        const flightRaw = Math.max(0, Math.min(1, (prog - 0.18) / 0.54));
        const flight = 1 - (1 - flightRaw) ** 2.2;
        const orbitRaw = Math.max(0, Math.min(1, (prog - 0.72) / 0.28));

        // Camera position travels smoothly along launchDir: 2.55 → 5.4 (liftoff) → 37.2 (arrive at target by 72%)
        const camDist = 2.55 + 2.85 * liftoff + (targetDist - 6.8 - 5.4) * flight;
        camera.position.copy(launchDir).multiplyScalar(camDist);

        if (orbitRaw > 0) {
          // Subtle cinematic drift around the close-up target during the final 28%
          const drift = Math.sin(orbitRaw * Math.PI * 0.85) * 1.4;
          camera.position.addScaledVector(sideAxis, drift);
          camera.up.copy(camUp);
          camera.lookAt(targetPos);
        } else {
          // Real 3D look-direction: starts looking BACK at Earth (0,0,0), then
          // swings 180° in an arc through `sideAxis` to look FORWARD at `targetPos`!
          const angle = flip * Math.PI;
          const lookDir = launchDir
            .clone()
            .multiplyScalar(-Math.cos(angle))
            .addScaledVector(sideAxis, Math.sin(angle))
            .normalize();
          const lookTarget = camera.position.clone().addScaledVector(lookDir, 10);
          camera.up.copy(camUp);
          camera.lookAt(lookTarget);
        }
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [origin.lat, origin.lng, targetKind, constellationKey, revealed]);

  const stageLabel = revealed
    ? 'TARGET IDENTIFIED'
    : reading
      ? 'PREPARING LAUNCH…'
      : p < 0.12
        ? 'LAUNCHING FROM EARTH'
        : p < 0.24
          ? 'FLIPPING TO DEEP SPACE'
          : p < 0.72
            ? `APPROACHING · ${Math.round(Math.max(0, Math.min(1, (p - 0.18) / 0.54)) * 100)}%`
            : 'IN ORBIT · IDENTIFY TARGET';

  return (
    <div
      className={cn(
        'relative h-full w-full overflow-hidden rounded-2xl border border-white/15 bg-[#02040c] shadow-2xl',
        className,
      )}
    >
      {/* Full Three.js 3D WebGL Canvas */}
      <div ref={glHostRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle cinematic vignette */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(2,6,23,0) 52%, rgba(2,6,23,0.7) 100%)',
        }}
      />

      {/* HUD badges */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/75 px-3 py-1 font-mono text-xs font-bold tracking-wide text-white backdrop-blur-md">
          {p < 0.31 && !revealed ? (
            <Rocket className="size-3.5 text-amber-400" />
          ) : constellationKey ? (
            <Sparkles className="size-3.5 text-sky-400" />
          ) : (
            <Telescope className="size-3.5 text-violet-400" />
          )}
          {stageLabel}
        </span>
        {mode === 'first_correct' && !revealed && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-500/90 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-amber-950 uppercase shadow-sm">
            <Zap className="size-3 fill-current" />
            First Correct Wins
          </span>
        )}
      </div>

      <div className="pointer-events-none absolute right-2 bottom-1 text-[9px] text-white/55 drop-shadow">
        3D WebGL Engine
      </div>
    </div>
  );
}
