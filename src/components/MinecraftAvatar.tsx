import { useEffect, useRef, useState } from 'react';
import { Upload } from '../lib/lucideIcons';
import { MEDIA_ASSETS } from '../data/ascendxData';
import { useAscendX } from '../context/AscendXContext';

export type SkinPresetId = 'rose' | 'violet' | 'frost' | 'custom';

interface MinecraftAvatarProps {
  selectedSkin: SkinPresetId;
  onSelectSkin: (skin: SkinPresetId) => void;
  externalSkinUrl?: string | null;
  externalModelType?: 'classic' | 'slim';
  accountLabel?: string;
  accountMode?: 'online' | 'offline';
  onUploadedSkin?: (dataUrl: string, modelType: 'classic' | 'slim') => void;
}

interface SkinViewerLike {
  pixelRatio: number;
  setSize: (w: number, h: number) => void;
  render: () => void;
  dispose?: () => void;
  loadSkin: (source: HTMLImageElement | string, options?: { model?: string }) => Promise<void> | void;
  loadCape: (source: string) => Promise<void> | void;
  globalLight: { intensity: number };
  cameraLight: {
    intensity: number;
    position: { set: (x: number, y: number, z: number) => void };
    clone: () => {
      color: { set: (hex: number) => void };
      intensity: number;
      position: { set: (x: number, y: number, z: number) => void };
    };
  };
  scene: { add: (obj: unknown) => void };
  playerObject: {
    rotation: { set: (x: number, y: number, z: number) => void };
    position: { y: number };
    cape: { rotation: { x: number } };
    skin: {
      modelType?: string;
      head: { rotation: { set: (x: number, y: number, z: number) => void } };
      body: { scale: { y: number } };
      leftArm: { rotation: { set: (x: number, y: number, z: number) => void } };
      rightArm: { rotation: { set: (x: number, y: number, z: number) => void } };
      leftLeg: { rotation: { x: number } };
      rightLeg: { rotation: { x: number } };
    };
  };
}

declare global {
  interface Window {
    skinview3d?: {
      SkinViewer: new (opts: Record<string, unknown>) => SkinViewerLike;
    };
    axTextures?: string[];
  }
}

const PRESETS: Array<{
  id: 'rose' | 'violet' | 'frost';
  index: number;
  label: string;
  model: 'Classic' | 'Slim';
  standin: string;
  accent: string;
}> = [
  {
    id: 'rose',
    index: 0,
    label: 'Rose',
    model: 'Classic',
    standin: MEDIA_ASSETS.playerRose,
    accent: '#ff87b2',
  },
  {
    id: 'violet',
    index: 1,
    label: 'Violet',
    model: 'Slim',
    standin: MEDIA_ASSETS.playerViolet,
    accent: '#b8a4ff',
  },
  {
    id: 'frost',
    index: 2,
    label: 'Frost',
    model: 'Classic',
    standin: MEDIA_ASSETS.playerFrost,
    accent: '#83bdff',
  },
];

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-ax-src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.dataset.axSrc = src;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

function detectSoftwareWebGL(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|Software|llvmpipe|Mesa/i.test(renderer);
  } catch {
    return true;
  }
}

export function MinecraftAvatar({
  selectedSkin,
  onSelectSkin,
  externalSkinUrl,
  externalModelType = 'classic',
  accountLabel,
  accountMode,
  onUploadedSkin,
}: MinecraftAvatarProps) {
  const { reduceMotion } = useAscendX();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const viewerRef = useRef<SkinViewerLike | null>(null);
  const angleRef = useRef(-0.52);
  const dragRef = useRef<[number, number] | null>(null);
  const frameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const qualityRef = useRef<number>(0);
  const renderOnceRef = useRef<() => void>(() => {});

  const [webglReady, setWebglReady] = useState(false);
  const [quality, setQuality] = useState<0 | 1 | 2>(0);
  const [hint, setHint] = useState('Loading 3D studio...');
  const [customModelLabel, setCustomModelLabel] = useState<'Classic' | 'Slim'>(
    externalModelType === 'slim' ? 'Slim' : 'Classic',
  );

  const activePreset = PRESETS.find((p) => p.id === selectedSkin) ?? PRESETS[0];

  useEffect(() => {
    qualityRef.current = reduceMotion ? 0 : quality;
  }, [quality, reduceMotion]);

  // Mount WebGL SkinViewer once; gracefully fall back to authentic player0/1/2.png stand-ins
  useEffect(() => {
    let cancelled = false;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const isSoftware = detectSoftwareWebGL();
    const initialQuality: 0 | 1 | 2 = reduceMotion || isSoftware ? 0 : 1;
    qualityRef.current = initialQuality;
    setQuality(initialQuality);

    const drawFrame = (time: number) => {
      const viewer = viewerRef.current;
      if (!viewer || cancelled || document.hidden) return;
      const q = qualityRef.current;
      if (q > 0 && time - lastTimeRef.current < (q === 1 ? 32 : 16)) {
        frameRef.current = requestAnimationFrame(drawFrame);
        return;
      }
      lastTimeRef.current = time;
      const t = q > 0 ? time / 1000 : 0;
      const body = viewer.playerObject;
      const skin = body.skin;
      body.rotation.set(0.065, angleRef.current, 0);
      skin.head.rotation.set(0, 0, 0);
      skin.body.scale.y = 1 + 0.006 * Math.sin(t * 2.5);
      skin.leftArm.rotation.set(-0.18, 0.02, 0.06 + 0.026 * Math.sin(t * 2));
      skin.rightArm.rotation.set(0.18, 0, -0.06 - 0.026 * Math.sin(t * 2));
      skin.leftLeg.rotation.x = 0.2;
      skin.rightLeg.rotation.x = -0.2;
      body.position.y = 0.26 * Math.sin(t * 1.9);
      body.cape.rotation.x = 0.22 + 0.045 * Math.sin(t * 2);
      viewer.render();
      if (q > 0) {
        frameRef.current = requestAnimationFrame(drawFrame);
      }
    };

    const scheduleRender = () => {
      cancelAnimationFrame(frameRef.current);
      if (!viewerRef.current || cancelled) return;
      frameRef.current = requestAnimationFrame(drawFrame);
    };
    renderOnceRef.current = scheduleRender;

    const init = async () => {
      try {
        if (!window.WebGL2RenderingContext) {
          setHint('Static render');
          return;
        }
        await Promise.all([
          loadScriptOnce(MEDIA_ASSETS.skinviewScript),
          loadScriptOnce(MEDIA_ASSETS.texturesScript),
        ]);
        if (cancelled || !window.skinview3d || !window.axTextures) {
          setHint('Static render');
          return;
        }

        const w = Math.max(220, stage.clientWidth || 260);
        const h = Math.max(280, stage.clientHeight || 310);

        const viewer = new window.skinview3d.SkinViewer({
          canvas,
          width: w,
          height: h,
          pixelRatio: Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 1.5),
          renderPaused: true,
          enableControls: false,
          fov: 32,
          zoom: 0.9,
        });
        viewer.globalLight.intensity = 2.55;
        viewer.cameraLight.intensity = 1.1;
        viewer.cameraLight.position.set(-10, 16, 12);
        const rim = viewer.cameraLight.clone();
        rim.color.set(0xff84be);
        rim.intensity = 2.8;
        rim.position.set(16, 14, -18);
        viewer.scene.add(rim);

        if (window.axTextures[3]) {
          await viewer.loadCape(window.axTextures[3]);
        }

        const img = new Image();
        img.src = window.axTextures[0];
        await img.decode();
        if (cancelled) {
          viewer.dispose?.();
          return;
        }

        viewer.loadSkin(img, { model: 'default' });
        viewerRef.current = viewer;
        setWebglReady(true);
        setHint('Drag to rotate · Cape equipped');
        scheduleRender();
      } catch {
        setWebglReady(false);
        setHint('Static preview');
      }
    };

    void init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameRef.current);
      viewerRef.current?.dispose?.();
      viewerRef.current = null;
    };
  }, [reduceMotion]);

  // Swap 3D skin when Rose / Violet / Frost or active account's custom skin URL changes
  useEffect(() => {
    const viewer = viewerRef.current;
    const textures = window.axTextures;
    if (!viewer || !webglReady) return;

    let stale = false;
    if (selectedSkin === 'custom' && externalSkinUrl) {
      const img = new Image();
      img.src = externalSkinUrl;
      img
        .decode()
        .then(() => {
          if (stale || !viewerRef.current) return;
          viewerRef.current.loadSkin(img, {
            model: externalModelType === 'slim' ? 'slim' : 'default',
          });
          setCustomModelLabel(externalModelType === 'slim' ? 'Slim' : 'Classic');
          setHint(accountMode === 'online' ? 'Live Mojang skin' : 'Custom account skin');
          renderOnceRef.current();
        })
        .catch(() => {});
      return () => {
        stale = true;
      };
    }

    if (selectedSkin === 'custom' || !textures) return;

    const preset = PRESETS.find((p) => p.id === selectedSkin) ?? PRESETS[0];
    const img = new Image();
    img.src = textures[preset.index];
    img
      .decode()
      .then(() => {
        if (stale || !viewerRef.current) return;
        viewerRef.current.loadSkin(img, {
          model: preset.model === 'Slim' ? 'slim' : 'default',
        });
        setHint('Drag to rotate · Cape equipped');
        renderOnceRef.current();
      })
      .catch(() => {});

    return () => {
      stale = true;
    };
  }, [selectedSkin, externalSkinUrl, externalModelType, accountMode, webglReady]);

  // Re-trigger loop when quality changes
  useEffect(() => {
    if (webglReady) {
      renderOnceRef.current();
    }
  }, [quality, webglReady]);

  const handleUploadSkin = async (file: File | undefined) => {
    if (!file || !viewerRef.current) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (file.type !== 'image/png' || file.size > 1048576 || typeof reader.result !== 'string') {
          throw new Error('Invalid PNG');
        }
        const img = new Image();
        img.src = reader.result;
        await img.decode();
        if (img.width !== 64 || ![32, 64].includes(img.height)) {
          throw new Error('Must be 64x64 or 64x32 PNG');
        }
        viewerRef.current?.loadSkin(img, {
          model: img.height === 32 ? 'default' : 'auto-detect',
        });
        const detected =
          viewerRef.current?.playerObject.skin.modelType === 'slim' ? 'Slim' : 'Classic';
        setCustomModelLabel(detected);
        onSelectSkin('custom');
        onUploadedSkin?.(reader.result, detected === 'Slim' ? 'slim' : 'classic');
        setHint('Local 64×64 PNG applied');
        renderOnceRef.current();
      } catch {
        setHint('Use a 64×64 or 64×32 PNG file');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div
        ref={stageRef}
        tabIndex={0}
        role="img"
        aria-label={`AscendX Client 3D character preview — ${
          accountLabel ? `${accountLabel} (${accountMode || 'offline'})` : activePreset.label
        }`}
        onPointerDown={(e) => {
          dragRef.current = [e.clientX, angleRef.current];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (dragRef.current) {
            angleRef.current = dragRef.current[1] + (e.clientX - dragRef.current[0]) * 0.017;
            renderOnceRef.current();
          }
        }}
        onLostPointerCapture={() => {
          dragRef.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            angleRef.current += e.key === 'ArrowLeft' ? -0.25 : 0.25;
            renderOnceRef.current();
          }
        }}
        className="relative w-64 h-76 flex items-center justify-center cursor-grab active:cursor-grabbing select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8a4ff] rounded-xl"
      >
        <div
          className="absolute bottom-3 w-44 h-12 rounded-full ax-plinth opacity-90 pointer-events-none"
          aria-hidden="true"
        />

        <canvas
          ref={canvasRef}
          data-testid="skinview-canvas"
          className={`relative z-10 w-full h-full ${webglReady ? 'block' : 'hidden'}`}
        />

        {!webglReady && (
          <img
            src={activePreset.standin}
            alt={`${accountLabel || activePreset.label} Minecraft skin`}
            className="relative z-10 h-68 object-contain drop-shadow-[0_18px_24px_rgba(10,6,22,0.88)]"
          />
        )}
      </div>

      <div className="mt-2 flex items-center justify-between w-full px-1 text-[11px]">
        <span className="font-bold text-white truncate">
          {accountLabel || (selectedSkin === 'custom' ? 'Local Skin' : activePreset.label)}{' '}
          <span className="font-mono-num text-[#b8a4ff] font-normal">
            {selectedSkin === 'custom' ? customModelLabel : activePreset.model}
          </span>
        </span>
        <span className="text-[#a99ec0] shrink-0">{hint}</span>
      </div>

      {/* Preset & Upload Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 w-full">
        {PRESETS.map((item) => {
          const active = selectedSkin === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSkin(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'border-[#ff87b2] bg-[#ff87b2]/15 text-white'
                  : 'border-white/12 bg-[#171226] text-[#cfc8de] hover:text-white'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: item.accent }}
                aria-hidden="true"
              />
              {item.label}
            </button>
          );
        })}

        {webglReady && (
          <>
            <button
              type="button"
              onClick={() => setQuality((q) => ((q + 1) % 3) as 0 | 1 | 2)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-mono-num font-bold border border-white/12 bg-[#130e20] text-[#b8a4ff] hover:text-white cursor-pointer"
              title="Cycle 3D animation quality"
            >
              {['Still', 'Auto', 'High'][quality]}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-white/12 bg-[#130e20] text-[#cfc8de] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3 h-3 text-[#ff87b2]" />
              Skin PNG
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png"
              className="hidden"
              onChange={(e) => {
                void handleUploadSkin(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
