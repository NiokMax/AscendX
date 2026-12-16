import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type {
  CameraPreset,
  CosmeticLoadout,
  SkinAnimationMode,
  SkinLayerState,
} from '../../utils/clientLogic';

export type LightingPreset = 'studio' | 'crimson' | 'daylight' | 'midnight';

interface SkinViewer3DProps {
  skinUrl?: string | null;
  capeUrl?: string | null;
  defaultStyle?: 'steve' | 'alex';
  modelType?: 'classic' | 'slim';
  layers?: SkinLayerState;
  cosmetics?: CosmeticLoadout;
  animation?: SkinAnimationMode;
  cameraPreset?: CameraPreset;
  autoRotate?: boolean;
  lighting?: LightingPreset;
  heightClassName?: string;
  showControlsBar?: boolean;
  onChangeAnimation?: (a: SkinAnimationMode) => void;
  onChangeCamera?: (c: CameraPreset) => void;
  onToggleAutoRotate?: () => void;
}

const DEFAULT_LAYERS: SkinLayerState = {
  hat: true,
  jacket: true,
  leftSleeve: true,
  rightSleeve: true,
  leftPants: true,
  rightPants: true,
};

const DEFAULT_COSMETICS: CosmeticLoadout = {
  capeId: 'cape-ascendx-crimson',
  hatId: null,
  wingsId: null,
  accessoryId: null,
  particleId: null,
  emote: 'idle',
};

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const r = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|Software|llvmpipe|Mesa/i.test(r);
  } catch {
    return true;
  }
}

/**
 * Generates an authentic pixel-accurate 64x64 Steve or Alex PNG Data URL.
 */
export function buildDefaultMinecraftSkinDataUrl(slimAlex: boolean): string {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const fill = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  const skin = slimAlex ? '#F4C5A3' : '#C69671';
  const skinDark = slimAlex ? '#DDA988' : '#AD7E5B';
  const hair = slimAlex ? '#C9662B' : '#3E281A';
  const hairDark = slimAlex ? '#A84E1B' : '#2B1B11';
  const iris = slimAlex ? '#32782A' : '#43388A';
  const shirt = slimAlex ? '#4E8E38' : '#00A8A8';
  const shirtDark = slimAlex ? '#3C702A' : '#008284';
  const pants = slimAlex ? '#543D2B' : '#2E3894';
  const pantsDark = slimAlex ? '#402E20' : '#222A72';
  const boots = '#46464C';

  // Head inner (0..32, 0..16)
  fill(0, 8, 32, 8, skin);
  fill(8, 0, 8, 8, hair);
  fill(16, 0, 8, 8, skinDark);
  fill(24, 8, 8, 8, hair);
  fill(0, 8, 8, 3, hair);
  fill(16, 8, 8, 3, hair);
  fill(8, 8, 8, 2, hair);
  if (slimAlex) {
    fill(8, 10, 1, 2, hairDark);
    fill(15, 10, 1, 2, hairDark);
  }
  fill(9, 12, 1, 1, '#FFFFFF');
  fill(10, 12, 1, 1, iris);
  fill(13, 12, 1, 1, iris);
  fill(14, 12, 1, 1, '#FFFFFF');
  fill(11, 13, 2, 1, skinDark);
  if (slimAlex) {
    fill(11, 14, 2, 1, '#C47666');
  } else {
    fill(10, 14, 4, 2, hairDark);
    fill(11, 14, 2, 1, '#9E5C4A');
  }

  // Torso (16,16..40,32)
  fill(16, 16, 24, 16, shirt);
  fill(16, 20, 4, 12, shirtDark);
  fill(28, 20, 4, 12, shirtDark);
  fill(22, 20, 4, 2, skinDark);
  if (slimAlex) fill(20, 30, 8, 2, pants);

  const aw = slimAlex ? 3 : 4;
  const drawArm = (ox: number, oy: number) => {
    fill(ox + aw, oy, aw, 4, shirt);
    fill(ox + aw * 2, oy, aw, 4, skinDark);
    fill(ox, oy + 4, aw, 5, shirtDark);
    fill(ox + aw, oy + 4, aw, 5, shirt);
    fill(ox + aw * 2, oy + 4, aw, 5, shirtDark);
    fill(ox + aw * 3, oy + 4, aw, 5, shirtDark);
    fill(ox, oy + 9, aw, 7, skinDark);
    fill(ox + aw, oy + 9, aw, 7, skin);
    fill(ox + aw * 2, oy + 9, aw, 7, skinDark);
    fill(ox + aw * 3, oy + 9, aw, 7, skinDark);
  };
  drawArm(40, 16);
  drawArm(32, 48);

  const drawLeg = (ox: number, oy: number) => {
    fill(ox, oy + 4, 16, 10, pantsDark);
    fill(ox + 4, oy + 4, 4, 10, pants);
    fill(ox + 4, oy, 4, 4, pants);
    fill(ox, oy + 14, 16, 2, boots);
    fill(ox + 8, oy, 4, 4, boots);
  };
  drawLeg(0, 16);
  drawLeg(16, 48);

  return c.toDataURL('image/png');
}

function buildCapeCanvasTexture(capeId: string | null): THREE.CanvasTexture | null {
  if (!capeId) return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 32;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const palette =
    capeId === 'cape-obsidian-eclipse'
      ? { bg: '#151923', trim: '#64748B', emblem: '#CBD5E1' }
      : capeId === 'cape-cherry-grove'
        ? { bg: '#4C1D3D', trim: '#F472B6', emblem: '#FBCFE8' }
        : capeId === 'cape-emerald-elytra'
          ? { bg: '#083344', trim: '#22D3EE', emblem: '#A5F3FC' }
          : { bg: '#1B1117', trim: '#ED4055', emblem: '#F4F4F5' };

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, 22, 17);
  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 1;
  ctx.strokeRect(1.5, 1.5, 9, 14);
  // AscendX chevron emblem on back of cape (x:1..11, y:1..17)
  ctx.fillStyle = palette.emblem;
  ctx.fillRect(4, 4, 4, 2);
  ctx.fillRect(3, 6, 2, 5);
  ctx.fillRect(7, 6, 2, 5);
  ctx.fillRect(5, 8, 2, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  return tex;
}

function setBoxFaceUVs(
  geom: THREE.BoxGeometry,
  texW: number,
  texH: number,
  ox: number,
  oy: number,
  w: number,
  h: number,
  d: number,
): void {
  // Three.js BoxGeometry face order: +X (left), -X (right), +Y (top), -Y (bottom), +Z (front), -Z (back)
  const rect = (px: number, py: number, pw: number, ph: number): [number, number, number, number] => {
    const u0 = px / texW;
    const u1 = (px + pw) / texW;
    const v1 = 1 - py / texH;
    const v0 = 1 - (py + ph) / texH;
    return [u0, v0, u1, v1];
  };

  const faces: [number, number, number, number][] = [
    rect(ox + d + w, oy + d, d, h), // +X (viewer left / skin left side)
    rect(ox, oy + d, d, h),         // -X (viewer right / skin right side)
    rect(ox + d, oy, w, d),         // +Y (top)
    rect(ox + d + w, oy, w, d),     // -Y (bottom)
    rect(ox + d, oy + d, w, h),     // +Z (front)
    rect(ox + d + w + d, oy + d, w, h), // -Z (back)
  ];

  const uvAttr = geom.attributes.uv as THREE.BufferAttribute;
  for (let f = 0; f < 6; f++) {
    const [u0, v0, u1, v1] = faces[f];
    const base = f * 4;
    uvAttr.setXY(base + 0, u0, v1);
    uvAttr.setXY(base + 1, u1, v1);
    uvAttr.setXY(base + 2, u0, v0);
    uvAttr.setXY(base + 3, u1, v0);
  }
  uvAttr.needsUpdate = true;
}

export function SkinViewer3D({
  skinUrl,
  capeUrl,
  defaultStyle = 'steve',
  modelType = 'classic',
  layers = DEFAULT_LAYERS,
  cosmetics = DEFAULT_COSMETICS,
  animation = 'idle',
  cameraPreset = 'full',
  autoRotate = false,
  lighting = 'studio',
  heightClassName = 'h-[420px]',
  showControlsBar = false,
  onChangeAnimation,
  onChangeCamera,
  onToggleAutoRotate,
}: SkinViewer3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<SkinAnimationMode>(animation);
  const camPresetRef = useRef<CameraPreset>(cameraPreset);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const layersRef = useRef<SkinLayerState>(layers);
  const cosmeticsRef = useRef<CosmeticLoadout>(cosmetics);
  const lightingRef = useRef<LightingPreset>(lighting);

  const yawRef = useRef(0.38);
  const pitchRef = useRef(0.08);
  const zoomRef = useRef(1);
  const pointerLookRef = useRef({ x: 0, y: 0 });
  const dragStateRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const frameRef = useRef(0);

  const rebuildModelRef = useRef<((tex: THREE.Texture, slim: boolean) => void) | null>(null);
  const updateCapeRef = useRef<((tex: THREE.Texture | null) => void) | null>(null);
  const updateCosmeticsRef = useRef<(() => void) | null>(null);
  const updateLightsRef = useRef<(() => void) | null>(null);

  const [statusLabel, setStatusLabel] = useState<'ready' | 'fallback'>('ready');

  animRef.current = animation;
  camPresetRef.current = cameraPreset;
  autoRotateRef.current = autoRotate;
  layersRef.current = layers;
  cosmeticsRef.current = cosmetics;
  lightingRef.current = lighting;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    const isSoftware = detectSoftwareWebGL();
    const width = Math.max(240, container.clientWidth || 360);
    const height = Math.max(260, container.clientHeight || 420);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftware,
        alpha: true,
        powerPreference: isSoftware ? 'low-power' : 'high-performance',
      });
    } catch {
      setStatusLabel('fallback');
      return;
    }

    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.dataset.testid = 'skinview-3d';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 200);
    camera.position.set(0, 0.5, 60);

    const ambient = new THREE.AmbientLight(0xffffff, 1.85);
    const keyLight = new THREE.DirectionalLight(0xfff6f0, 1.35);
    keyLight.position.set(14, 22, 24);
    const rimLight = new THREE.DirectionalLight(0xed4055, 1.15);
    rimLight.position.set(-18, 12, -20);
    scene.add(ambient, keyLight, rimLight);

    const updateLights = () => {
      const preset = lightingRef.current;
      if (preset === 'crimson') {
        ambient.intensity = 1.65;
        keyLight.color.setHex(0xffd6dc);
        keyLight.intensity = 1.3;
        rimLight.color.setHex(0xed4055);
        rimLight.intensity = 1.85;
      } else if (preset === 'daylight') {
        ambient.intensity = 2.1;
        keyLight.color.setHex(0xfffbeb);
        keyLight.intensity = 1.45;
        rimLight.color.setHex(0x93c5fd);
        rimLight.intensity = 0.85;
      } else if (preset === 'midnight') {
        ambient.intensity = 1.15;
        keyLight.color.setHex(0xbfdbfe);
        keyLight.intensity = 1.25;
        rimLight.color.setHex(0x6366f1);
        rimLight.intensity = 1.6;
      } else {
        ambient.intensity = 1.85;
        keyLight.color.setHex(0xfff6f0);
        keyLight.intensity = 1.35;
        rimLight.color.setHex(0xed4055);
        rimLight.intensity = 1.15;
      }
    };
    updateLightsRef.current = updateLights;
    updateLights();

    const playerRoot = new THREE.Group();
    scene.add(playerRoot);

    // Subtle floor ring under the player's feet
    const ringGeo = new THREE.RingGeometry(6.8, 7.6, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xed4055,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(ringGeo, ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = -16.1;
    playerRoot.add(floorRing);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 8, 0);
    const bodyPivot = new THREE.Group();
    bodyPivot.position.set(0, 2, 0);
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(-6, 6, 0);
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(6, 6, 0);
    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(-2, -4, 0);
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(2, -4, 0);
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 8, -2.2);

    const cosmeticsGroup = new THREE.Group();
    const particleGroup = new THREE.Group();
    playerRoot.add(
      headPivot,
      bodyPivot,
      rightArmPivot,
      leftArmPivot,
      rightLegPivot,
      leftLegPivot,
      capePivot,
      particleGroup,
    );

    let layerMeshes: Record<keyof SkinLayerState, THREE.Object3D | null> = {
      hat: null,
      jacket: null,
      leftSleeve: null,
      rightSleeve: null,
      leftPants: null,
      rightPants: null,
    };

    const disposeGroupChildren = (g: THREE.Object3D) => {
      while (g.children.length > 0) {
        const ch = g.children[0];
        g.remove(ch);
        if (ch instanceof THREE.Mesh) {
          ch.geometry.dispose();
          if (Array.isArray(ch.material)) ch.material.forEach((m) => m.dispose());
          else ch.material.dispose();
        }
      }
    };

    const rebuildPlayerRig = (skinTex: THREE.Texture, slim: boolean) => {
      disposeGroupChildren(headPivot);
      disposeGroupChildren(bodyPivot);
      disposeGroupChildren(rightArmPivot);
      disposeGroupChildren(leftArmPivot);
      disposeGroupChildren(rightLegPivot);
      disposeGroupChildren(leftLegPivot);

      const baseMat = new THREE.MeshStandardMaterial({
        map: skinTex,
        roughness: 0.9,
        metalness: 0.04,
      });
      const outerMat = new THREE.MeshStandardMaterial({
        map: skinTex,
        transparent: true,
        alphaTest: 0.1,
        side: THREE.DoubleSide,
        roughness: 0.88,
        metalness: 0.05,
      });

      const legacySkin =
        skinTex.image && (skinTex.image as HTMLImageElement).height === 32;
      const tH = legacySkin ? 32 : 64;

      // Head (8x8x8)
      const headG = new THREE.BoxGeometry(8, 8, 8);
      setBoxFaceUVs(headG, 64, tH, 0, 0, 8, 8, 8);
      const headM = new THREE.Mesh(headG, baseMat);
      headM.position.set(0, 4, 0);
      headPivot.add(headM);

      const hatG = new THREE.BoxGeometry(8.9, 8.9, 8.9);
      setBoxFaceUVs(hatG, 64, tH, 32, 0, 8, 8, 8);
      const hatM = new THREE.Mesh(hatG, outerMat);
      hatM.position.set(0, 4, 0);
      headPivot.add(hatM);
      layerMeshes.hat = hatM;

      // Torso (8x12x4)
      const torsoG = new THREE.BoxGeometry(8, 12, 4);
      setBoxFaceUVs(torsoG, 64, tH, 16, 16, 8, 12, 4);
      const torsoM = new THREE.Mesh(torsoG, baseMat);
      bodyPivot.add(torsoM);

      let jacketM: THREE.Mesh | null = null;
      if (!legacySkin) {
        const jacketG = new THREE.BoxGeometry(8.6, 12.6, 4.6);
        setBoxFaceUVs(jacketG, 64, 64, 16, 32, 8, 12, 4);
        jacketM = new THREE.Mesh(jacketG, outerMat);
        bodyPivot.add(jacketM);
      }
      layerMeshes.jacket = jacketM;

      // Arms (classic 4px vs slim 3px)
      const armW = slim ? 3 : 4;
      rightArmPivot.position.set(slim ? -5.5 : -6, 6, 0);
      leftArmPivot.position.set(slim ? 5.5 : 6, 6, 0);

      const rArmG = new THREE.BoxGeometry(armW, 12, 4);
      setBoxFaceUVs(rArmG, 64, tH, 40, 16, armW, 12, 4);
      const rArmM = new THREE.Mesh(rArmG, baseMat);
      rArmM.position.set(0, -4, 0);
      rightArmPivot.add(rArmM);

      const lArmG = new THREE.BoxGeometry(armW, 12, 4);
      setBoxFaceUVs(lArmG, 64, tH, legacySkin ? 40 : 32, legacySkin ? 16 : 48, armW, 12, 4);
      const lArmM = new THREE.Mesh(lArmG, baseMat);
      lArmM.position.set(0, -4, 0);
      leftArmPivot.add(lArmM);

      let rSleeveM: THREE.Mesh | null = null;
      let lSleeveM: THREE.Mesh | null = null;
      if (!legacySkin) {
        const rsG = new THREE.BoxGeometry(armW + 0.5, 12.5, 4.5);
        setBoxFaceUVs(rsG, 64, 64, 40, 32, armW, 12, 4);
        rSleeveM = new THREE.Mesh(rsG, outerMat);
        rSleeveM.position.set(0, -4, 0);
        rightArmPivot.add(rSleeveM);

        const lsG = new THREE.BoxGeometry(armW + 0.5, 12.5, 4.5);
        setBoxFaceUVs(lsG, 64, 64, 48, 48, armW, 12, 4);
        lSleeveM = new THREE.Mesh(lsG, outerMat);
        lSleeveM.position.set(0, -4, 0);
        leftArmPivot.add(lSleeveM);
      }
      layerMeshes.rightSleeve = rSleeveM;
      layerMeshes.leftSleeve = lSleeveM;

      // Legs (4x12x4)
      const rLegG = new THREE.BoxGeometry(4, 12, 4);
      setBoxFaceUVs(rLegG, 64, tH, 0, 16, 4, 12, 4);
      const rLegM = new THREE.Mesh(rLegG, baseMat);
      rLegM.position.set(0, -6, 0);
      rightLegPivot.add(rLegM);

      const lLegG = new THREE.BoxGeometry(4, 12, 4);
      setBoxFaceUVs(lLegG, 64, tH, legacySkin ? 0 : 16, legacySkin ? 16 : 48, 4, 12, 4);
      const lLegM = new THREE.Mesh(lLegG, baseMat);
      lLegM.position.set(0, -6, 0);
      leftLegPivot.add(lLegM);

      let rPantsM: THREE.Mesh | null = null;
      let lPantsM: THREE.Mesh | null = null;
      if (!legacySkin) {
        const rpG = new THREE.BoxGeometry(4.5, 12.5, 4.5);
        setBoxFaceUVs(rpG, 64, 64, 0, 32, 4, 12, 4);
        rPantsM = new THREE.Mesh(rpG, outerMat);
        rPantsM.position.set(0, -6, 0);
        rightLegPivot.add(rPantsM);

        const lpG = new THREE.BoxGeometry(4.5, 12.5, 4.5);
        setBoxFaceUVs(lpG, 64, 64, 0, 48, 4, 12, 4);
        lPantsM = new THREE.Mesh(lpG, outerMat);
        lPantsM.position.set(0, -6, 0);
        leftLegPivot.add(lPantsM);
      }
      layerMeshes.rightPants = rPantsM;
      layerMeshes.leftPants = lPantsM;

      // Re-attach cosmetics on head / body after rig rebuild
      updateCosmetics();
    };

    const updateCape = (capeTex: THREE.Texture | null) => {
      disposeGroupChildren(capePivot);
      if (!capeTex) return;
      const capeG = new THREE.BoxGeometry(10, 16, 1);
      setBoxFaceUVs(capeG, 64, 32, 0, 0, 10, 16, 1);
      const capeMat = new THREE.MeshStandardMaterial({
        map: capeTex,
        roughness: 0.85,
        metalness: 0.08,
      });
      const capeM = new THREE.Mesh(capeG, capeMat);
      capeM.position.set(0, -8, -0.5);
      capeM.rotation.y = Math.PI;
      capePivot.add(capeM);
    };

    const updateCosmetics = () => {
      headPivot.remove(cosmeticsGroup);
      disposeGroupChildren(cosmeticsGroup);
      disposeGroupChildren(particleGroup);

      const load = cosmeticsRef.current;

      // Hat cosmetic
      if (load.hatId === 'hat-crimson-crown') {
        const crownMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0x78350f,
          emissiveIntensity: 0.35,
          roughness: 0.35,
          metalness: 0.65,
        });
        const band = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.3, 9.2), crownMat);
        band.position.set(0, 8.8, 0);
        cosmeticsGroup.add(band);
        const spikes = [
          [-3.2, 10, 3.8],
          [0, 10.3, 3.8],
          [3.2, 10, 3.8],
          [-3.2, 10, -3.8],
          [3.2, 10, -3.8],
        ];
        for (const [sx, sy, sz] of spikes) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 1.4), crownMat);
          sp.position.set(sx, sy, sz);
          cosmeticsGroup.add(sp);
        }
        headPivot.add(cosmeticsGroup);
      } else if (load.hatId === 'hat-sakura-halo') {
        const haloMat = new THREE.MeshStandardMaterial({
          color: 0xed4055,
          emissive: 0xed4055,
          emissiveIntensity: 0.7,
          roughness: 0.25,
        });
        const halo = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.45, 8, 28), haloMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, 10.6, 0);
        cosmeticsGroup.add(halo);
        headPivot.add(cosmeticsGroup);
      } else if (load.hatId === 'hat-visor-hud') {
        const visorMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.65,
          transparent: true,
          opacity: 0.85,
        });
        const visor = new THREE.Mesh(new THREE.BoxGeometry(8.9, 2.2, 1.2), visorMat);
        visor.position.set(0, 4.1, 4.2);
        cosmeticsGroup.add(visor);
        headPivot.add(cosmeticsGroup);
      }

      // Wings cosmetic on torso back
      if (load.wingsId) {
        const wColor =
          load.wingsId === 'wings-crimson-seraph'
            ? 0xed4055
            : load.wingsId === 'wings-shadow-dragon'
              ? 0x4c1d95
              : 0xf4f4f5;
        const wMat = new THREE.MeshStandardMaterial({
          color: wColor,
          emissive: load.wingsId === 'wings-crimson-seraph' ? 0x881337 : 0x111827,
          emissiveIntensity: 0.45,
          roughness: 0.5,
        });
        const makeWing = (side: -1 | 1) => {
          const g = new THREE.Group();
          const upper = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.2, 0.7), wMat);
          upper.position.set(side * 5.2, 2.6, -2.8);
          upper.rotation.z = side * 0.28;
          upper.rotation.y = -side * 0.35;
          const lower = new THREE.Mesh(new THREE.BoxGeometry(6.8, 6.2, 0.6), wMat);
          lower.position.set(side * 3.8, -2.4, -2.6);
          lower.rotation.z = -side * 0.14;
          lower.rotation.y = -side * 0.35;
          g.add(upper, lower);
          return g;
        };
        bodyPivot.add(makeWing(-1), makeWing(1));
      }

      // Accessory cosmetic
      if (load.accessoryId === 'acc-crimson-scarf') {
        const scarf = new THREE.Mesh(
          new THREE.BoxGeometry(8.9, 2.1, 4.9),
          new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.75 }),
        );
        scarf.position.set(0, 5.2, 0);
        bodyPivot.add(scarf);
      } else if (load.accessoryId === 'acc-shoulder-fox') {
        const foxMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 });
        const fox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 3.0), foxMat);
        fox.position.set(5.4, 7.2, 0.3);
        bodyPivot.add(fox);
      }

      // Floating particle motes
      if (load.particleId) {
        const pColor = load.particleId === 'part-snow-drift' ? 0x93c5fd : 0xed4055;
        const pMat = new THREE.MeshBasicMaterial({ color: pColor });
        for (let i = 0; i < 10; i++) {
          const mote = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), pMat);
          const ang = (i / 10) * Math.PI * 2;
          mote.position.set(Math.cos(ang) * 9.5, -10 + (i * 2.1), Math.sin(ang) * 9.5);
          mote.userData.phase = ang;
          mote.userData.baseY = mote.position.y;
          particleGroup.add(mote);
        }
      }
    };

    rebuildModelRef.current = rebuildPlayerRig;
    updateCapeRef.current = updateCape;
    updateCosmeticsRef.current = updateCosmetics;

    const startMs = performance.now();
    const animate = () => {
      if (disposed) return;
      frameRef.current = requestAnimationFrame(animate);
      const t = (performance.now() - startMs) * 0.001;

      // Apply layer toggles directly
      const ls = layersRef.current;
      if (layerMeshes.hat) layerMeshes.hat.visible = ls.hat;
      if (layerMeshes.jacket) layerMeshes.jacket.visible = ls.jacket;
      if (layerMeshes.leftSleeve) layerMeshes.leftSleeve.visible = ls.leftSleeve;
      if (layerMeshes.rightSleeve) layerMeshes.rightSleeve.visible = ls.rightSleeve;
      if (layerMeshes.leftPants) layerMeshes.leftPants.visible = ls.leftPants;
      if (layerMeshes.rightPants) layerMeshes.rightPants.visible = ls.rightPants;

      // Apply camera preset
      const preset = camPresetRef.current;
      const targetCamY = preset === 'upper' ? 8.2 : 0.4;
      const targetCamZ = (preset === 'upper' ? 34 : 60) / Math.max(0.6, Math.min(1.6, zoomRef.current));
      camera.position.lerp(new THREE.Vector3(0, targetCamY, targetCamZ), 0.14);
      camera.lookAt(0, preset === 'upper' ? 7.6 : 0.2, 0);

      // Base preset angle
      if (autoRotateRef.current && !dragStateRef.current) {
        yawRef.current += 0.008;
      }
      const presetYawOffset =
        preset === 'front' ? 0 : preset === 'back' ? Math.PI : 0;
      playerRoot.rotation.y = yawRef.current + presetYawOffset;
      playerRoot.rotation.x = pitchRef.current;

      // Subtle head cursor tracking
      headPivot.rotation.y = pointerLookRef.current.x * 0.32;
      headPivot.rotation.x = pointerLookRef.current.y * 0.22;

      // Limb animations
      const mode = animRef.current;
      playerRoot.position.y = 0;
      bodyPivot.rotation.x = 0;
      bodyPivot.position.y = 2;
      headPivot.position.y = 8;
      rightArmPivot.position.y = 6;
      leftArmPivot.position.y = 6;

      if (mode === 'walk') {
        const s = Math.sin(t * 4.5);
        rightArmPivot.rotation.set(s * 0.55, 0, 0.05);
        leftArmPivot.rotation.set(-s * 0.55, 0, -0.05);
        rightLegPivot.rotation.set(-s * 0.65, 0, 0);
        leftLegPivot.rotation.set(s * 0.65, 0, 0);
        capePivot.rotation.x = 0.22 + Math.abs(s) * 0.14;
      } else if (mode === 'run') {
        const s = Math.sin(t * 9.5);
        rightArmPivot.rotation.set(s * 1.15, 0, 0.08);
        leftArmPivot.rotation.set(-s * 1.15, 0, -0.08);
        rightLegPivot.rotation.set(-s * 1.15, 0, 0);
        leftLegPivot.rotation.set(s * 1.15, 0, 0);
        playerRoot.position.y = Math.abs(Math.cos(t * 9.5)) * 0.75;
        capePivot.rotation.x = 0.52 + Math.sin(t * 9.5) * 0.12;
      } else if (mode === 'crouch') {
        bodyPivot.rotation.x = 0.42;
        bodyPivot.position.y = 0.8;
        headPivot.position.y = 6.2;
        rightArmPivot.position.y = 4.6;
        leftArmPivot.position.y = 4.6;
        rightArmPivot.rotation.set(0.35, 0, 0.06);
        leftArmPivot.rotation.set(0.35, 0, -0.06);
        rightLegPivot.rotation.set(-0.22, 0, 0);
        leftLegPivot.rotation.set(0.18, 0, 0);
        capePivot.rotation.x = 0.48;
      } else if (mode === 'wave') {
        rightArmPivot.rotation.set(-2.45 + Math.sin(t * 8) * 0.35, 0, 0.35);
        leftArmPivot.rotation.set(Math.sin(t * 2) * 0.06, 0, -0.06);
        rightLegPivot.rotation.set(0, 0, 0);
        leftLegPivot.rotation.set(0, 0, 0);
        capePivot.rotation.x = 0.14 + Math.sin(t * 2) * 0.04;
      } else if (mode === 'jump') {
        const hop = Math.abs(Math.sin(t * 4.2));
        playerRoot.position.y = hop * 3.8;
        rightArmPivot.rotation.set(-hop * 1.3, 0, 0.25);
        leftArmPivot.rotation.set(-hop * 1.3, 0, -0.25);
        rightLegPivot.rotation.set(hop * 0.45, 0, 0);
        leftLegPivot.rotation.set(-hop * 0.45, 0, 0);
        capePivot.rotation.x = 0.28 + hop * 0.38;
      } else {
        // idle
        const b = Math.sin(t * 2.1);
        rightArmPivot.rotation.set(b * 0.04, 0, 0.06 + Math.abs(b) * 0.02);
        leftArmPivot.rotation.set(-b * 0.04, 0, -0.06 - Math.abs(b) * 0.02);
        rightLegPivot.rotation.set(0, 0, 0);
        leftLegPivot.rotation.set(0, 0, 0);
        capePivot.rotation.x = 0.14 + b * 0.04;
      }

      for (let i = 0; i < particleGroup.children.length; i++) {
        const m = particleGroup.children[i];
        const ph = (m.userData.phase as number) || 0;
        const by = (m.userData.baseY as number) || 0;
        m.position.x = Math.cos(t * 1.4 + ph) * 9.5;
        m.position.z = Math.sin(t * 1.4 + ph) * 9.5;
        m.position.y = by + Math.sin(t * 2.5 + ph) * 1.4;
        m.rotation.y = t * 1.8;
      }

      renderer.render(scene, camera);
    };

    frameRef.current = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container || disposed) return;
      const nw = Math.max(240, container.clientWidth);
      const nh = Math.max(260, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameRef.current);
      ro.disconnect();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, []);

  // Load or rebuild skin texture when skinUrl, defaultStyle, or modelType changes
  useEffect(() => {
    const rebuild = rebuildModelRef.current;
    if (!rebuild) return;
    let stale = false;
    const isSlim = modelType === 'slim' || (!skinUrl && defaultStyle === 'alex');
    const src = skinUrl || buildDefaultMinecraftSkinDataUrl(isSlim);
    if (!src) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    img
      .decode()
      .then(() => {
        if (stale) return;
        const tex = new THREE.Texture(img);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        rebuild(tex, isSlim);
      })
      .catch(() => {
        if (stale) return;
        const fallbackImg = new Image();
        fallbackImg.src = buildDefaultMinecraftSkinDataUrl(isSlim);
        fallbackImg.decode().then(() => {
          if (stale) return;
          const tex = new THREE.Texture(fallbackImg);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;
          rebuild(tex, isSlim);
        });
      });

    return () => {
      stale = true;
    };
  }, [skinUrl, defaultStyle, modelType]);

  // Load or update cape
  useEffect(() => {
    const updateCape = updateCapeRef.current;
    if (!updateCape) return;
    let stale = false;
    if (capeUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = capeUrl;
      img
        .decode()
        .then(() => {
          if (stale) return;
          const tex = new THREE.Texture(img);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;
          updateCape(tex);
        })
        .catch(() => {
          updateCape(buildCapeCanvasTexture(cosmetics.capeId));
        });
    } else {
      updateCape(buildCapeCanvasTexture(cosmetics.capeId));
    }
    return () => {
      stale = true;
    };
  }, [capeUrl, cosmetics.capeId]);

  useEffect(() => {
    updateCosmeticsRef.current?.();
  }, [cosmetics]);

  useEffect(() => {
    updateLightsRef.current?.();
  }, [lighting]);

  return (
    <div className="flex flex-col w-full">
      <div
        className={`relative w-full ${heightClassName} select-none cursor-grab active:cursor-grabbing overflow-hidden`}
        onPointerDown={(e) => {
          dragStateRef.current = {
            x: e.clientX,
            y: e.clientY,
            yaw: yawRef.current,
            pitch: pitchRef.current,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
          const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
          pointerLookRef.current = {
            x: Math.max(-1, Math.min(1, nx)),
            y: Math.max(-1, Math.min(1, ny)),
          };
          if (dragStateRef.current) {
            yawRef.current =
              dragStateRef.current.yaw + (e.clientX - dragStateRef.current.x) * 0.015;
            pitchRef.current = Math.max(
              -0.55,
              Math.min(
                0.55,
                dragStateRef.current.pitch + (e.clientY - dragStateRef.current.y) * 0.01,
              ),
            );
          }
        }}
        onLostPointerCapture={() => {
          dragStateRef.current = null;
        }}
        onDoubleClick={() => {
          yawRef.current = 0.38;
          pitchRef.current = 0.08;
          zoomRef.current = 1;
        }}
        onWheel={(e) => {
          e.preventDefault();
          zoomRef.current = Math.max(
            0.7,
            Math.min(1.5, zoomRef.current - Math.sign(e.deltaY) * 0.08),
          );
        }}
      >
        <div ref={containerRef} className="w-full h-full" />
        {statusLabel === 'fallback' && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-[#9298A5]">
            3D WebGL unavailable on this browser
          </div>
        )}
      </div>

      {showControlsBar && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-1">
            {(['idle', 'walk', 'run', 'crouch', 'wave', 'jump'] as const).map((anim) => (
              <button
                key={anim}
                type="button"
                onClick={() => onChangeAnimation?.(anim)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold uppercase tracking-wide border transition-colors cursor-pointer ${
                  animation === anim
                    ? 'bg-[#ED4055]/18 border-[#ED4055] text-[#F4F4F5]'
                    : 'bg-[#15181F] border-white/10 text-[#9298A5] hover:text-[#F4F4F5]'
                }`}
              >
                {anim}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {(['full', 'upper', 'front', 'back'] as const).map((cam) => (
              <button
                key={cam}
                type="button"
                onClick={() => onChangeCamera?.(cam)}
                className={`px-2 py-1 rounded text-[11px] font-semibold capitalize border transition-colors cursor-pointer ${
                  cameraPreset === cam
                    ? 'bg-[#20242D] border-white/25 text-[#F4F4F5]'
                    : 'bg-[#15181F] border-white/10 text-[#9298A5] hover:text-[#F4F4F5]'
                }`}
              >
                {cam}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onToggleAutoRotate?.()}
              className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                autoRotate
                  ? 'bg-[#ED4055]/18 border-[#ED4055] text-[#F4F4F5]'
                  : 'bg-[#15181F] border-white/10 text-[#9298A5] hover:text-[#F4F4F5]'
              }`}
            >
              Spin
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
