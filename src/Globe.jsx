import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { LOW } from './shared';
import { EffectComposer, Bloom, Vignette, BrightnessContrast } from '@react-three/postprocessing';
import { CITIES, TURKEY, latLngToVec3 } from './cities';
import { shared } from './shared';

const atmosphereVertex = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const atmosphereFragment = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    float intensity = pow(clamp(0.88 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 9.0);
    gl_FragColor = vec4(0.3, 0.58, 1.0, 1.0) * intensity * 0.5;
  }
`;

const smoothstep = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

function Stars({ count = 1400 }) {
  const ref = useRef();
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1
      ).normalize().multiplyScalar(60 + Math.random() * 40);
      positions.set([v.x, v.y, v.z], i * 3);
      const warm = Math.random();
      const bright = 0.18 + Math.pow(Math.random(), 3.2) * 0.82;
      c.setHSL(warm > 0.9 ? 0.08 : 0.6, warm > 0.9 ? 0.35 : 0.12, bright * 0.62);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    return { positions, colors };
  }, [count]);

  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += (dt || 0.016) * 0.002;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={1.1}
        sizeAttenuation={false}
        vertexColors
        transparent
        opacity={0.9}
        depthWrite={false}
      />
    </points>
  );
}

function CameraRig() {
  const { camera } = useThree();
  const dirA = useMemo(() => new THREE.Vector3(-0.58, 0.32, 1).normalize(), []);
  const dirB = useMemo(() => new THREE.Vector3(0.18, 0.12, 1).normalize(), []);
  const dirC = useMemo(() => latLngToVec3(TURKEY.lat, TURKEY.lng, 1).normalize(), []);
  const lookEnd = useMemo(() => latLngToVec3(TURKEY.lat, TURKEY.lng, 1.0), []);
  const tmp = useRef({ dir: new THREE.Vector3(), look: new THREE.Vector3(), zero: new THREE.Vector3() });

  useFrame((_, dt) => {
    shared.progress = THREE.MathUtils.damp(shared.progress, shared.rawProgress, 4.5, dt || 0.016);
    const p = THREE.MathUtils.clamp(shared.progress, 0, 1);
    const { dir, look, zero } = tmp.current;

    const pA = smoothstep(clamp01(p / 0.42));
    const pB = smoothstep(clamp01((p - 0.42) / 0.58));

    dir.copy(dirA).lerp(dirB, pA).normalize();
    let dist = THREE.MathUtils.lerp(4.9, 3.15, pA);

    dir.lerp(dirC, smoothstep(Math.min(1, pB * 1.2))).normalize();
    dist = THREE.MathUtils.lerp(dist, 1.62, pB);

    camera.position.copy(dir).multiplyScalar(dist);
    look.lerpVectors(zero, lookEnd, pB * pB * 0.92);
    camera.lookAt(look);
  });
  return null;
}

function Marker({ city, index }) {
  const dot = useRef();
  const ring = useRef();
  const pos = useMemo(() => latLngToVec3(city.lat, city.lng, 1.004), [city]);
  const quat = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize()),
    [pos]
  );
  const offset = index * 0.77;
  const delay = index / CITIES.length;

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const reveal = THREE.MathUtils.clamp((shared.progress - 0.55 - delay * 0.28) / 0.1, 0, 1);
    const pop = reveal * (1 + 0.4 * Math.sin(Math.min(reveal, 1) * Math.PI));
    const flash = shared.flashes[city.name];
    const boost = flash ? Math.max(0, 1 - (performance.now() - flash) / 1600) : 0;

    const phase = (t * 0.55 + offset) % 1;
    if (ring.current) {
      ring.current.scale.setScalar(Math.max(phase * (0.026 + boost * 0.015) * reveal, 0.00001));
      ring.current.material.opacity = Math.max((1 - phase) * 0.9 * reveal + boost * 0.35, 0);
    }
    if (dot.current) {
      const pulse = 1 + 0.18 * Math.sin(t * 3 + offset * 5);
      dot.current.scale.setScalar(Math.max(pop * pulse * (1 + boost * 1.8), 0.00001));
      dot.current.material.opacity = reveal * (0.8 + boost * 0.2);
    }
  });

  return (
    <group position={pos} quaternion={quat}>
      <mesh ref={dot}>
        <circleGeometry args={[0.0042, 20]} />
        <meshBasicMaterial color="#f2f7ff" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[0.8, 1, 40]} />
        <meshBasicMaterial color="#cfe0f8" transparent opacity={0} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function Globe() {
  const [day, night, normal, specular, clouds] = useTexture([
    '/textures/earth-day-8k.jpg',
    '/textures/earth-night-8k.jpg',
    '/textures/earth-normal.jpg',
    '/textures/earth-specular.jpg',
    '/textures/earth-clouds.png',
  ]);
  const cloudsRef = useRef();

  const sunDir = useMemo(() => new THREE.Vector3(-1.35, 0.62, 0.55).normalize(), []);

  const timeU = useRef({ value: 0 });

  const material = useMemo(() => {
    [day, night, normal, specular].forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 16;
    });
    normal.colorSpace = THREE.NoColorSpace;
    specular.colorSpace = THREE.NoColorSpace;

    const m = new THREE.MeshPhongMaterial({
      map: day,
      color: new THREE.Color(0x4c5a6e),
      normalMap: normal,
      normalScale: new THREE.Vector2(1.35, 1.35),
      specularMap: specular,
      specular: new THREE.Color(0x4a5c72),
      shininess: 30,
      emissiveMap: night,
      emissive: new THREE.Color(0xffedc9),
      emissiveIntensity: 3.4,
    });

    // sehir isiklarina canli titreme: hucre basina rastgele faz+hizli sinuse
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = timeU.current;
      sh.fragmentShader = ('uniform float uTime;\n' + sh.fragmentShader).replace(
        '#include <emissivemap_fragment>',
        `#ifdef USE_EMISSIVEMAP
          vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
          float cell = floor(vEmissiveMapUv.x * 240.0) + floor(vEmissiveMapUv.y * 120.0) * 531.0;
          float ph = fract(sin(cell * 12.9898) * 43758.5453) * 6.2831;
          float sp = 0.5 + fract(sin(cell * 78.233) * 12543.11) * 2.6;
          float flick = 0.74 + 0.34 * sin(uTime * sp + ph);
          totalEmissiveRadiance *= emissiveColor.rgb * flick;
        #endif`
      );
    };
    return m;
  }, [day, night, normal, specular]);

  useFrame((_, dt) => {
    timeU.current.value += dt || 0.016;
    if (cloudsRef.current) cloudsRef.current.rotation.y += (dt || 0.016) * 0.009;
  });

  return (
    <>
      <CameraRig />
      <Stars count={LOW ? 600 : 1400} />
      <ambientLight intensity={0.16} color={0x33415e} />
      <directionalLight intensity={0.62} color={0xcdd9ee} position={sunDir.clone().multiplyScalar(10)} />
      <hemisphereLight intensity={0.07} color={0x223148} groundColor={0x030509} />
      <mesh material={material}>
        <sphereGeometry args={[1, LOW ? 96 : 128, LOW ? 96 : 128]} />
      </mesh>
      <mesh ref={cloudsRef} scale={1.008}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshPhongMaterial
          map={clouds}
          transparent
          opacity={0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh scale={1.045}>
        <sphereGeometry args={[1, 64, 64]} />
        <shaderMaterial
          vertexShader={atmosphereVertex}
          fragmentShader={atmosphereFragment}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
      {CITIES.map((c, i) => (
        <Marker key={c.name} city={c} index={i} />
      ))}
      <EffectComposer multisampling={8}>
        <Bloom mipmapBlur intensity={1.35} luminanceThreshold={0.42} luminanceSmoothing={0.45} radius={0.6} />
        <BrightnessContrast brightness={0} contrast={0.22} />
        <Vignette eskil={false} offset={0.18} darkness={0.55} />
      </EffectComposer>
    </>
  );
}
