import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Globe, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { cn } from '@/lib/utils';
import type { GeoPoint, SpaceZoomMode } from '@/types';
import { createEarthGlobe, createStarfield, latLngToVec3 } from './space3d';

const SAT_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const REVEAL_LABELS_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

const SAT_START_ZOOM = 5.0;
const SAT_END_ZOOM = 15.0;
// 3-zoom spacing: each tier only fades in once currentSatZoom >= tierZoom,
// so CSS scale is ALWAYS >= 1.0 (fills 100% edge-to-edge, never a shrinking box!).
const ZOOM_TIERS = [5, 8, 11, 14] as const;

const TARGET_PIN_ICON = L.divIcon({
  html: '<div style="width:20px;height:20px;border-radius:9999px;background:#22c55e;border:3px solid #fff;box-shadow:0 0 22px rgba(34,197,94,.95)"></div>',
  className: 'space-zoom-pin',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function formatAltitude(progress: number, satZoom: number): string {
  if (progress < 0.24) {
    const km = Math.round(14000 * (1 - progress / 0.26) + 800);
    return `${(Math.round(km / 100) * 100).toLocaleString()} KM`;
  }
  const km = 40075 / 2 ** satZoom;
  if (km >= 100) return `${(Math.round(km / 10) * 10).toLocaleString()} KM`;
  if (km >= 10) return `${Math.round(km).toLocaleString()} KM`;
  return `${Math.max(0.4, Math.round(km * 10) / 10)} KM`;
}

interface Props {
  geo: GeoPoint;
  totalSec: number;
  timeLeft: number;
  reading?: boolean;
  revealed?: boolean;
  mode?: SpaceZoomMode;
  className?: string;
}

/**
 * Real 3D WebGL Space Zoom:
 * 1) 0% → 42%: Photorealistic 2K NASA Three.js 3D Earth globe in a 3D starfield —
 *    the camera orbits directly over the target [lat, lng] and plunges into the atmosphere.
 * 2) 34% → 100%: Seamless crossfade into 4 pre-warmed Esri World Imagery satellite tiers
 *    (zoom 5 → 8 → 11 → 14 → 15), always rendered at scale >= 1.0 edge-to-edge.
 */
export function SpaceZoomViewer({
  geo,
  totalSec,
  timeLeft,
  reading = false,
  revealed = false,
  mode = 'speed',
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const glHostRef = useRef<HTMLDivElement | null>(null);
  const revealElRef = useRef<HTMLDivElement | null>(null);
  const tierElRefs = useRef<Array<HTMLDivElement | null>>([]);
  const mapsRef = useRef<Array<L.Map | null>>([]);
  const progressRef = useRef(revealed ? 1 : 0);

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

  // Mount Three.js 3D Earth Globe scene (Stage 1 — z-10 above Leaflet!)
  useEffect(() => {
    if (revealed) return;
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
    renderer.setClearColor(0x020617, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 400);

    // Compute exact surface normal for target [lat, lng]
    const targetDir = latLngToVec3(geo.lat, geo.lng, 1).normalize();
    // Start 35° offset from target so you watch the 3D Earth swing into position as you dive!
    const startDir = latLngToVec3(
      Math.max(-65, Math.min(65, geo.lat + 14)),
      geo.lng - 38,
      1,
    ).normalize();

    // Dynamic 3/4 front sunlight aligned to the target continent so it is ALWAYS brightly lit!
    const worldUp =
      Math.abs(targetDir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(worldUp, targetDir).normalize();
    const sunDir = targetDir
      .clone()
      .multiplyScalar(0.82)
      .addScaledVector(side, 0.45)
      .addScaledVector(worldUp, 0.35)
      .normalize();
    const sun = new THREE.DirectionalLight(0xffffff, 2.35);
    sun.position.copy(sunDir.multiplyScalar(24));
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.5));

    const stars = createStarfield(2400, 140);
    scene.add(stars);

    const earthRadius = 2.0;
    const earth = createEarthGlobe(earthRadius);
    scene.add(earth);

    const resize = () => {
      if (!host) return;
      const nw = host.clientWidth || 640;
      const nh = host.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    window.addEventListener('resize', resize);

    let raf = 0;
    const render = () => {
      const prog = progressRef.current;
      if (prog < 0.34) {
        const diveRaw = Math.max(0, Math.min(1, prog / 0.26));
        const dive = diveRaw * diveRaw * (3 - 2 * diveRaw);
        const dir = new THREE.Vector3()
          .lerpVectors(startDir, targetDir, Math.min(1, dive * 1.15))
          .normalize();
        // Fly from distance 6.8 → 2.16 (right down into the atmosphere!)
        const dist = 6.8 - 4.64 * dive;
        camera.position.copy(dir.multiplyScalar(dist));
        camera.lookAt(0, 0, 0);

        const clouds = earth.getObjectByName('clouds');
        if (clouds) clouds.rotation.y += 0.00045;
        stars.rotation.y += 0.00015;
        renderer.render(scene, camera);
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [geo.lat, geo.lng, revealed]);

  // Mount pre-warmed satellite zoom tiers (Stage 2 — live zoom-in only)
  useEffect(() => {
    if (revealed) return;
    const created: Array<L.Map | null> = [];
    ZOOM_TIERS.forEach((z, idx) => {
      const el = tierElRefs.current[idx];
      if (!el) {
        created.push(null);
        return;
      }
      const map = L.map(el, {
        center: [geo.lat, geo.lng],
        zoom: z,
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        touchZoom: false,
        worldCopyJump: true,
      });
      L.tileLayer(SAT_TILE_URL, { maxZoom: 18 }).addTo(map);
      created.push(map);
    });
    mapsRef.current = created;

    const container = containerRef.current;
    const ro = container
      ? new ResizeObserver(() => {
          for (const m of mapsRef.current) m?.invalidateSize(false);
        })
      : null;
    if (container && ro) ro.observe(container);

    return () => {
      ro?.disconnect();
      for (const m of created) m?.remove();
      mapsRef.current = [];
    };
  }, [geo.lat, geo.lng, revealed]);

  // Reveal view: regional/country scale (zoom 6) with borders/labels and green pin locked on the city
  useEffect(() => {
    if (!revealed) return;
    const el = revealElRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: [geo.lat, geo.lng],
      zoom: 6,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      touchZoom: false,
      worldCopyJump: true,
    });
    L.tileLayer(SAT_TILE_URL, { maxZoom: 18 }).addTo(map);
    L.tileLayer(REVEAL_LABELS_URL, { maxZoom: 18 }).addTo(map);
    L.marker([geo.lat, geo.lng], { icon: TARGET_PIN_ICON }).addTo(map);

    const ro = new ResizeObserver(() => map.invalidateSize(false));
    ro.observe(el);

    return () => {
      ro.disconnect();
      map.remove();
    };
  }, [geo.lat, geo.lng, revealed]);

  // Timeline (scales automatically to any question timeSec):
  //   0.00 → 0.26 : 3D Earth globe dive into atmosphere
  //   0.20 → 0.66 : Fast satellite zoom IN (z = 5.0 → 15.0) right into the city
  //   0.66 → 0.72 : Brief hold at city center (z = 15.0)
  //   0.72 → 1.00 : Smooth pull-back OUT (z = 15.0 → 6.0) with pointer pinned on the city
  //                 so players see the surrounding region/country before time runs out!
  let currentSatZoom = 6.0;
  if (!revealed) {
    if (p <= 0.66) {
      const inRaw = Math.max(0, Math.min(1, (p - 0.2) / 0.46));
      const inEased = inRaw < 0.5 ? 2 * inRaw * inRaw : 1 - (-2 * inRaw + 2) ** 2 / 2;
      currentSatZoom = SAT_START_ZOOM + (SAT_END_ZOOM - SAT_START_ZOOM) * inEased;
    } else if (p <= 0.72) {
      currentSatZoom = SAT_END_ZOOM;
    } else {
      const outRaw = Math.max(0, Math.min(1, (p - 0.72) / 0.28));
      const outEased = outRaw * outRaw * (3 - 2 * outRaw);
      currentSatZoom = SAT_END_ZOOM - (SAT_END_ZOOM - 6.0) * outEased;
    }
  }
  const globeOpacity = revealed ? 0 : Math.max(0, Math.min(1, (0.28 - p) / 0.08));
  // Show a crisp location pointer during the pull-back phase (0.68 → 1.0) so players know the exact city
  const pullBackPinOpacity = revealed ? 0 : Math.max(0, Math.min(1, (p - 0.68) / 0.07));

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative h-full w-full overflow-hidden rounded-2xl border border-white/15 bg-[#020617] shadow-2xl',
        className,
      )}
    >
      {/* Reveal map: zooms smoothly out to regional/country context with pin locked on the city */}
      {revealed ? (
        <div
          ref={revealElRef}
          className="pointer-events-none absolute inset-0 z-0 isolate h-full w-full"
        />
      ) : (
        /* Stage 2: Pre-warmed satellite city zoom tiers — isolated at z-0 so Leaflet panes (z-400) never escape! */
        <div className="pointer-events-none absolute inset-0 z-0 isolate overflow-hidden">
          {ZOOM_TIERS.map((tierZoom, idx) => {
            const nextTier = ZOOM_TIERS[idx + 1];
            const prevTier = ZOOM_TIERS[idx - 1];
            let opacity = 1;
            if (prevTier !== undefined) {
              // Only fade in once currentSatZoom >= tierZoom so scale is ALWAYS >= 1.0!
              opacity = Math.max(0, Math.min(1, (currentSatZoom - tierZoom) / 0.65));
            }
            if (nextTier !== undefined && currentSatZoom > nextTier + 0.75) {
              opacity = 0;
            }
            const rawScale = 2 ** (currentSatZoom - tierZoom);
            const safeScale = opacity <= 0.001 ? 1 : Math.max(1, Math.min(14, rawScale));
            return (
              <div
                key={tierZoom}
                ref={(el) => {
                  tierElRefs.current[idx] = el;
                }}
                className="pointer-events-none absolute inset-0 h-full w-full will-change-transform"
                style={{
                  opacity,
                  transform: `scale(${safeScale.toFixed(4)})`,
                  transformOrigin: 'center center',
                }}
              />
            );
          })}
        </div>
      )}

      {/* Stage 1: Real Three.js 3D WebGL Earth Globe in Space (z-10 sits cleanly above isolated Leaflet) */}
      {!revealed && (
        <div
          ref={glHostRef}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          style={{ opacity: globeOpacity }}
        />
      )}

      {/* Subtle vignette */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background:
            'radial-gradient(circle at center, rgba(2,6,23,0) 48%, rgba(2,6,23,0.68) 100%)',
        }}
      />

      {/* Location pin locked onto the city during the regional pull-back phase */}
      {!revealed && pullBackPinOpacity > 0.01 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          style={{ opacity: pullBackPinOpacity }}
        >
          <div className="relative flex items-center justify-center">
            <span className="absolute size-7 animate-ping rounded-full bg-rose-500/45" />
            <span className="relative size-4 rounded-full border-2 border-white bg-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.95)]" />
          </div>
        </div>
      )}

      {/* HUD badges */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/75 px-3 py-1 font-mono text-xs font-bold tracking-wide text-white backdrop-blur-md">
          <Globe className="size-3.5 text-sky-400" />
          {revealed
            ? 'TARGET LOCKED'
            : reading
              ? 'ORBITING EARTH…'
              : `ALT ${formatAltitude(p, currentSatZoom)}`}
        </span>
        {mode === 'first_correct' && !revealed && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-500/90 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-amber-950 uppercase shadow-sm">
            <Zap className="size-3 fill-current" />
            First Correct Wins
          </span>
        )}
      </div>

      <div className="pointer-events-none absolute right-2 bottom-1 z-30 text-[9px] text-white/55 drop-shadow">
        3D WebGL · Esri World Imagery
      </div>
    </div>
  );
}
