import * as THREE from 'three';

/** Convert geographic lat/lng (degrees) to a 3D point on a sphere of radius `r`. */
export function latLngToVec3(lat: number, lng: number, r: number): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  const x = -r * Math.sin(phi) * Math.cos(theta);
  const z = r * Math.sin(phi) * Math.sin(theta);
  const y = r * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/** Deterministic pseudo-random helper so starfields never flicker. */
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// Shared TextureLoader & cache for local 2K NASA / Hubble textures in /textures/space/
const textureLoader = new THREE.TextureLoader();
const textureCache = new Map<string, THREE.Texture>();

function loadSpaceTexture(filename: string, isColor = true): THREE.Texture {
  const key = `${filename}:${isColor ? 'srgb' : 'lin'}`;
  const cached = textureCache.get(key);
  if (cached) return cached;
  const tex = textureLoader.load(`/textures/space/${filename}`);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  textureCache.set(key, tex);
  return tex;
}

/** Additive Fresnel atmosphere glow halo around a 3D sphere. */
export function createAtmosphereHalo(radius: number, hexColor: number, intensity = 0.85): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 48, 48);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(hexColor) },
      intensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float intensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(clamp(1.0 - abs(dot(vNormal, vViewDir)), 0.0, 1.0), 3.0);
        gl_FragColor = vec4(glowColor, rim * intensity);
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

/** Build a photorealistic 3D Earth group using real 2K NASA Blue Marble & clouds textures. */
export function createEarthGlobe(radius = 2, pinGeo?: { lat: number; lng: number }): THREE.Group {
  const group = new THREE.Group();

  const surfaceTex = loadSpaceTexture('2k_earth_daymap.jpg', true);
  const cloudsTex = loadSpaceTexture('2k_earth_clouds.jpg', true);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 64, 64),
    new THREE.MeshStandardMaterial({
      map: surfaceTex,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  group.add(earth);

  // Additive white cloud layer (2k_earth_clouds.jpg is white clouds on black)
  const cloudMesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.013, 48, 48),
    new THREE.MeshBasicMaterial({
      map: cloudsTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  cloudMesh.name = 'clouds';
  group.add(cloudMesh);

  group.add(createAtmosphereHalo(radius * 1.12, 0x38bdf8, 0.95));

  if (pinGeo) {
    const pos = latLngToVec3(pinGeo.lat, pinGeo.lng, radius * 1.022);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.025, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    );
    beacon.position.copy(pos);
    group.add(beacon);
  }

  return group;
}

/** Build a rich 3D starfield surrounding the camera. */
export function createStarfield(count = 2600, spread = 160): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fde68a'),
    new THREE.Color('#e0e7ff'),
  ];
  for (let i = 0; i < count; i++) {
    const u = hash2(i, 1.1);
    const v = hash2(i, 2.3);
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = spread * (0.45 + 0.55 * hash2(i, 3.7));
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.42,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

export type CosmicTargetKind =
  | 'saturn'
  | 'jupiter'
  | 'mars'
  | 'neptune'
  | 'uranus'
  | 'venus'
  | 'mercury'
  | 'moon'
  | 'iss'
  | 'hubble'
  | 'jwst'
  | 'voyager'
  | 'andromeda'
  | 'whirlpool'
  | 'sombrero'
  | 'crab'
  | 'orion_nebula'
  | 'constellation';

/** Infer which 3D cosmic target to render from the question's imageUrl. */
export function detectCosmicTarget(imageUrl?: string): CosmicTargetKind {
  const s = (imageUrl || '').toLowerCase();
  if (s.startsWith('constellation:')) return 'constellation';
  if (s.includes('saturn')) return 'saturn';
  if (s.includes('jupiter')) return 'jupiter';
  if (s.includes('mars')) return 'mars';
  if (s.includes('neptune')) return 'neptune';
  if (s.includes('uranus')) return 'uranus';
  if (s.includes('venus')) return 'venus';
  if (s.includes('mercury')) return 'mercury';
  if (s.includes('moon')) return 'moon';
  if (s.includes('international_space_station') || s.includes('sts-134') || s.includes('iss')) return 'iss';
  if (s.includes('hst-') || s.includes('hubble')) return 'hubble';
  if (s.includes('james_webb') || s.includes('jwst')) return 'jwst';
  if (s.includes('voyager')) return 'voyager';
  if (s.includes('andromeda')) return 'andromeda';
  if (s.includes('whirlpool') || s.includes('m51')) return 'whirlpool';
  if (s.includes('sombrero') || s.includes('m104')) return 'sombrero';
  if (s.includes('crab')) return 'crab';
  if (s.includes('orion_nebula')) return 'orion_nebula';
  return 'saturn';
}

export function isDeepSpaceBillboard(kind: CosmicTargetKind): boolean {
  return (
    kind === 'andromeda' ||
    kind === 'whirlpool' ||
    kind === 'sombrero' ||
    kind === 'crab' ||
    kind === 'orion_nebula'
  );
}

/** Build a seamless radial-feathered 3D deep-space plane using a real Hubble/Spitzer photograph. */
function createGalaxyOrNebula(
  kind: 'andromeda' | 'whirlpool' | 'sombrero' | 'crab' | 'orion_nebula',
): THREE.Group {
  const group = new THREE.Group();
  const tex = loadSpaceTexture(`${kind}.jpg`, true);

  // Custom radial-feathered shader so the black edges of the NASA photo vanish seamlessly into 3D space
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTex: { value: tex },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTex;
      varying vec2 vUv;
      void main() {
        vec4 col = texture2D(uTex, vUv);
        float d = length((vUv - 0.5) * 2.0);
        float feather = 1.0 - smoothstep(0.58, 0.98, d);
        float luma = dot(col.rgb, vec3(0.299, 0.587, 0.114));
        // Suppress dark background box while keeping stars & nebula filaments vivid
        float alpha = feather * smoothstep(0.03, 0.22, luma);
        gl_FragColor = vec4(col.rgb * 1.18, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const size = kind === 'sombrero' ? 8.2 : 7.6;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.78), mat);
  group.add(plane);

  return group;
}

/** Build detailed 3D spacecraft models (ISS, JWST, Hubble, Voyager 1). */
function createSpacecraft(kind: 'iss' | 'hubble' | 'jwst' | 'voyager'): THREE.Group {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.65,
    roughness: 0.26,
  });
  const goldSolar = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.42,
    metalness: 0.78,
    roughness: 0.2,
  });
  const blueSolar = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.45,
    metalness: 0.6,
    roughness: 0.24,
  });

  if (kind === 'iss') {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.2, 0.2), metal);
    group.add(truss);
    const mainHab = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.7, 24), metal);
    mainHab.rotation.x = Math.PI / 2;
    group.add(mainHab);
    const crossHab = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.65, 20), metal);
    crossHab.rotation.z = Math.PI / 2;
    crossHab.position.z = 0.6;
    group.add(crossHab);
    for (const xPos of [-2.6, -1.8, 1.8, 2.6]) {
      for (const zDir of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 2.0), goldSolar);
        wing.position.set(xPos, 0, zDir * 1.2);
        group.add(wing);
      }
    }
    group.rotation.set(0.45, -0.35, 0.14);
  } else if (kind === 'jwst') {
    for (let i = 0; i < 5; i++) {
      const shield = new THREE.Mesh(
        new THREE.CylinderGeometry(2.4 - i * 0.08, 2.4 - i * 0.08, 0.03, 4),
        new THREE.MeshStandardMaterial({
          color: i === 0 ? 0xf472b6 : 0xe2e8f0,
          metalness: 0.78,
          roughness: 0.2,
        }),
      );
      shield.scale.set(1.45, 1, 0.72);
      shield.position.y = -0.6 - i * 0.09;
      group.add(shield);
    }
    const hexGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.09, 6);
    const goldMirror = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xa16207,
      emissiveIntensity: 0.45,
      metalness: 0.9,
      roughness: 0.12,
    });
    const offsets: Array<[number, number]> = [
      [0, 0.6],
      [0, -0.6],
      [0.54, 0.3],
      [-0.54, 0.3],
      [0.54, -0.3],
      [-0.54, -0.3],
      [0, 1.2],
      [0, -1.2],
      [0.54, 0.9],
      [-0.54, 0.9],
      [0.54, -0.9],
      [-0.54, -0.9],
      [1.08, 0],
      [-1.08, 0],
      [1.08, 0.6],
      [-1.08, 0.6],
      [1.08, -0.6],
      [-1.08, -0.6],
    ];
    for (const [ox, oy] of offsets) {
      const seg = new THREE.Mesh(hexGeo, goldMirror);
      seg.rotation.x = Math.PI / 2;
      seg.position.set(ox, oy + 1.0, 0);
      group.add(seg);
    }
    group.rotation.set(0.3, -0.45, 0.06);
  } else if (kind === 'hubble') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.72, 3.5, 28), metal);
    body.rotation.z = Math.PI / 2;
    group.add(body);
    const front = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.9, 24), metal);
    front.rotation.z = Math.PI / 2;
    front.position.x = 2.05;
    group.add(front);
    for (const zDir of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 2.4), blueSolar);
      panel.position.set(0.1, 0, zDir * 1.85);
      group.add(panel);
    }
    group.rotation.set(0.35, -0.4, 0.18);
  } else {
    const dish = new THREE.Mesh(
      new THREE.ConeGeometry(1.65, 0.6, 36, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.35 }),
    );
    dish.rotation.x = Math.PI;
    dish.position.y = 0.65;
    group.add(dish);
    const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.55, 10), goldSolar);
    group.add(bus);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.5, 8), metal);
    boom.rotation.z = Math.PI / 2;
    boom.position.x = 2.25;
    group.add(boom);
    group.rotation.set(0.38, -0.35, 0.22);
  }
  return group;
}

const PLANET_TEXTURES: Record<string, string> = {
  saturn: '2k_saturn.jpg',
  jupiter: '2k_jupiter.jpg',
  mars: '2k_mars.jpg',
  neptune: '2k_neptune.jpg',
  uranus: '2k_uranus.jpg',
  venus: '2k_venus_atmosphere.jpg',
  mercury: '2k_mercury.jpg',
  moon: '2k_moon.jpg',
};

/** Build any 3D cosmic target object (photorealistic 2K NASA planet, spacecraft, Hubble galaxy/nebula, or constellation). */
export function createCosmicTarget3D(
  kind: CosmicTargetKind,
  constellationDef?: { stars: Array<{ x: number; y: number; mag: number }>; edges: Array<[number, number]> },
  revealed = false,
): THREE.Group {
  if (kind === 'constellation' && constellationDef) {
    const group = new THREE.Group();
    const scale = 2.9;
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
    });
    for (const st of constellationDef.stars) {
      const r = 0.065 + st.mag * 0.048;
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 14), starMat);
      m.position.set(st.x * scale, -st.y * scale, 0);
      group.add(m);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(r * 2.6, 14, 14), glowMat);
      halo.position.copy(m.position);
      group.add(halo);
    }
    if (revealed) {
      const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
      for (const [a, b] of constellationDef.edges) {
        const sa = constellationDef.stars[a];
        const sb = constellationDef.stars[b];
        const pts = [
          new THREE.Vector3(sa.x * scale, -sa.y * scale, 0),
          new THREE.Vector3(sb.x * scale, -sb.y * scale, 0),
        ];
        group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
      }
    }
    return group;
  }

  if (kind === 'iss' || kind === 'hubble' || kind === 'jwst' || kind === 'voyager') {
    return createSpacecraft(kind);
  }
  if (isDeepSpaceBillboard(kind)) {
    return createGalaxyOrNebula(kind as 'andromeda' | 'whirlpool' | 'sombrero' | 'crab' | 'orion_nebula');
  }

  // Photorealistic 2K NASA Planets & Moon!
  const group = new THREE.Group();
  const radius = kind === 'saturn' ? 1.85 : 2.35;
  const texFile = PLANET_TEXTURES[kind] ?? '2k_saturn.jpg';
  const tex = loadSpaceTexture(texFile, true);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 64, 64),
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: kind === 'mercury' || kind === 'mars' || kind === 'moon' ? 0.86 : 0.62,
      metalness: 0.03,
    }),
  );
  // Orient Jupiter so the Great Red Spot faces the approaching camera early!
  if (kind === 'jupiter') {
    sphere.rotation.y = -Math.PI * 0.42;
  }
  group.add(sphere);

  const haloColors: Record<string, number> = {
    mars: 0xf97316,
    jupiter: 0xfbbf24,
    saturn: 0xfde68a,
    neptune: 0x3b82f6,
    uranus: 0x67e8f9,
    venus: 0xfcd34d,
    mercury: 0x94a3b8,
    moon: 0xcbd5e1,
  };
  group.add(createAtmosphereHalo(radius * 1.11, haloColors[kind] ?? 0x94a3b8, 0.58));

  if (kind === 'saturn') {
    const innerR = radius * 1.26;
    const outerR = radius * 2.48;
    const ringGeo = new THREE.RingGeometry(innerR, outerR, 128);
    // Remap ring UVs radially so 2k_saturn_ring_alpha.png runs inner → outer cleanly
    const pos = ringGeo.attributes.position;
    const uv = ringGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, y);
      const t = (r - innerR) / (outerR - innerR);
      uv.setXY(i, t, 0.5);
    }
    const ringTex = loadSpaceTexture('2k_saturn_ring_alpha.png', true);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        map: ringTex,
        color: 0xfef3c7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
      }),
    );
    // Tilt rings so they are dramatically visible right away!
    ring.rotation.x = Math.PI / 2 - 0.36;
    ring.rotation.y = 0.14;
    group.add(ring);
  } else if (kind === 'uranus') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 1.32, radius * 1.54, 96),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.38,
      }),
    );
    ring.rotation.y = Math.PI / 2 - 0.22;
    group.add(ring);
  }

  return group;
}
