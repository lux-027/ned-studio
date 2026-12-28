import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { PRODUCTS } from './products';
import { tunnelShared, LOW } from './shared';

const SCREENS = PRODUCTS.filter((p) => !p.client);
const GAP = 6.4;
const W = 4.4;
const H = 2.475;
const INTRO = 26; // ekranlar başlamadan önceki boşluk (3D yazı alanı)
const START_Z = 7.5;
const END_EXTRA = 7;
const PATH_LEN = START_Z + INTRO + (SCREENS.length - 1) * GAP + END_EXTRA;

const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const fade = (p, a, b, c, d) => clamp01((p - a) / (b - a)) * clamp01((d - p) / (d - c));

// Kamera i. ekranın hizasına geldiğinde progress değeri
const pAt = (i) => (START_Z + INTRO + i * GAP) / PATH_LEN;
const HALF_WIN = (GAP / PATH_LEN) * 0.42;

// dar ekranlarda (mobil/portre) ekranları merkeze topla + küçült
const fits = (aspect) => ({
  xFit: THREE.MathUtils.clamp(aspect / 1.5, 0.5, 1),
  sFit: THREE.MathUtils.clamp(aspect / 0.95, 0.55, 1),
});

function Screen({ product, i }) {
  const tex = useTexture(product.cover);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const { size } = useThree();
  const { xFit, sFit } = fits(size.width / size.height);

  const x = (i % 2 === 0 ? -1 : 1) * 3.55 * xFit;
  const y = ((i % 3) - 1) * 0.35;
  const z = -(INTRO + i * GAP);
  const group = useRef();
  const seed = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.position.y = y + Math.sin(t * 0.5 + seed) * 0.09;
    group.current.rotation.y = -x * 0.045 + Math.sin(t * 0.3 + seed) * 0.02;
  });

  return (
    <group ref={group} position={[x, y, z]} scale={sFit}>
      <mesh position={[0, 0, -0.03]}>
        <planeGeometry args={[W + 0.16, H + 0.16]} />
        <meshBasicMaterial color="#0a0f18" />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[W + 0.05, H + 0.05]} />
        <meshBasicMaterial color="#e8f0ff" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <mesh position={[0, H * 0.28, 0.02]}>
        <planeGeometry args={[W, H * 0.4]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.05} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, -H / 2 - 0.16, 0]}>
        <planeGeometry args={[W * 0.5, 0.035]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function TitleText() {
  const mat = useRef();
  const mesh = useRef();
  const { size } = useThree();
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 2048; cv.height = 640;
    const c = cv.getContext('2d');
    c.textAlign = 'center';
    c.fillStyle = 'rgba(255,255,255,0.95)';
    c.font = '700 150px "Space Grotesk", sans-serif';
    c.fillText('PROJELERİMİZİN', 1024, 250);
    const g = c.createLinearGradient(400, 0, 1650, 0);
    g.addColorStop(0, '#7dd3fc'); g.addColorStop(0.5, '#a78bfa'); g.addColorStop(1, '#f0abfc');
    c.fillStyle = g;
    c.font = '700 190px "Space Grotesk", sans-serif';
    c.fillText('İÇİNDEN GEÇ', 1024, 470);
    c.font = '500 44px "IBM Plex Mono", monospace';
    c.fillStyle = 'rgba(174,189,216,0.85)';
    c.fillText('V İ T R İ N E   G İ R', 1024, 560);
    const t = new THREE.CanvasTexture(cv);
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useFrame(() => {
    if (!mat.current || !mesh.current) return;
    const p = tunnelShared.progress;
    // yazı uzaktan yavaşça bize doğru gelir, tam üstümüzden devasa geçer
    const t = smooth(clamp01(p / 0.31));
    const z = THREE.MathUtils.lerp(-55, 9, t);
    const rise = smooth(clamp01((t - 0.66) / 0.34));
    const { sFit } = fits(size.width / size.height);
    mesh.current.scale.setScalar(sFit);
    mesh.current.position.set(0, 0.3 + rise * 7.5, z);
    mat.current.opacity = fade(p, 0.004, 0.035, 0.27, 0.315);
  });

  return (
    <mesh ref={mesh} position={[0, 0.3, -34]}>
      <planeGeometry args={[11, 3.44]} />
      <meshBasicMaterial ref={mat} map={tex} transparent opacity={0} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

function TunnelRig() {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3());
  const pos = useRef(new THREE.Vector3());

  useFrame((_, dt) => {
    tunnelShared.progress = THREE.MathUtils.damp(tunnelShared.progress, tunnelShared.raw, 4, dt || 0.016);
    const p = clamp01(tunnelShared.progress);

    const distLin = PATH_LEN * p;
    // dwell: her ekranın hizasında kamera yavaşlar, aralarda hızlanır
    const fLin = (distLin - INTRO) / GAP;
    const ripFade = THREE.MathUtils.clamp((SCREENS.length - 0.4 - fLin) / 0.6, 0, 1);
    const DWELL = 0.62;
    const dist = distLin - DWELL * GAP * ripFade * Math.sin(2 * Math.PI * fLin) / (2 * Math.PI);
    const camZ = START_Z - dist;
    const fi = (dist - INTRO) / GAP; // kaçıncı ekran aralığındayız
    const i0 = Math.min(SCREENS.length - 1, Math.max(0, Math.floor(fi)));
    const i1 = Math.min(SCREENS.length - 1, i0 + 1);
    const f = smooth(clamp01(fi - i0));
    // girişten ilk ekrana yumuşak geçiş rampası — ani x sıçraması yok
    const introW = smooth(clamp01(fi / 0.7));
    const { xFit } = fits(size.width / size.height);
    const x0 = (i0 % 2 === 0 ? -1 : 1) * 3.55 * xFit;
    const x1 = (i1 % 2 === 0 ? -1 : 1) * 3.55 * xFit;
    const camX = THREE.MathUtils.lerp(x0 * 0.42, x1 * 0.42, f) * introW + Math.sin(p * Math.PI * 3) * 0.15 * introW;
    const camY = 0.15 + Math.sin(p * Math.PI * 2) * 0.2;

    pos.current.set(camX, camY, camZ);
    camera.position.lerp(pos.current, 0.12);
    // bakış hedefi: en yakın iki ekranın ağırlıklı karışımı — tam dönüş, sıçrama yok
    let wx = 0, wz = 0, wsum = 0;
    for (let s = 0; s < SCREENS.length; s++) {
      const d = fi - s;
      const w = Math.exp(-(d * d) / (2 * 0.55 * 0.55));
      if (w < 0.001) continue;
      wx += ((s % 2 === 0 ? -1 : 1) * 3.55 * xFit) * w;
      wz += (-(INTRO + s * GAP)) * w;
      wsum += w;
    }
    if (wsum > 0) { wx /= wsum; wz /= wsum; }
    else { wx = 0; wz = camZ - 8; }
    // bakış rampası: ilk ekran yaklaşırken kamera erken ve tam dönsün
    const lookW = smooth(clamp01((fi + 0.3) / 0.55));
    look.current.set(wx * lookW, 0, wz);
    camera.lookAt(look.current);
    camera.rotation.z += Math.sin(p * Math.PI * 2) * 0.008;
  });
  return null;
}

export default function Tunnel() {
  const dust = useMemo(() => {
    const n = LOW ? 220 : 500;
    const arr = new Float32Array(n * 3);
    const depth = INTRO + SCREENS.length * GAP + 12;
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 2] = -Math.random() * depth;
    }
    return arr;
  }, []);

  const railLen = INTRO + SCREENS.length * GAP + 30;

  return (
    <>
      <TunnelRig />
      <fog attach="fog" args={['#02040a', 5, 24]} />
      <ambientLight intensity={0.4} />
      <TitleText />
      {SCREENS.map((p, i) => (
        <Screen key={p.name} product={p} i={i} />
      ))}
      {[-3.4, 3.4].map((x) => (
        <mesh key={x} position={[x, -1.8, -railLen * 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.02, railLen]} />
          <meshBasicMaterial color="#7dd3fc" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dust, 3]} />
        </bufferGeometry>
        <pointsMaterial size={1.4} sizeAttenuation={false} color="#aebdd8" transparent opacity={0.5} depthWrite={false} />
      </points>
    </>
  );
}

export { SCREENS, pAt, HALF_WIN };
export const CAP_SHIFT = 5.5 / PATH_LEN; // kart, ekran kadraja oturunca gösterilsin
