import { useRef, useState } from 'react';
import {
  Check,
  Info,
  RotateCcw,
  Shirt,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  WARDROBE_ITEMS,
  detectSlimModelFromAlpha,
  isValidMinecraftPngDimensions,
  type CameraPreset,
  type CosmeticLoadout,
  type CosmeticSlot,
  type MinecraftAccount,
  type SkinAnimationMode,
  type SkinLayerState,
} from '../../utils/clientLogic';
import { SkinViewer3D, type LightingPreset } from './SkinViewer3D';

interface WardrobeTabProps {
  account: MinecraftAccount;
  layers: SkinLayerState;
  cosmetics: CosmeticLoadout;
  onChangeLayers: (next: SkinLayerState) => void;
  onChangeCosmetics: (updater: (prev: CosmeticLoadout) => CosmeticLoadout) => void;
  onSelectSkinPreset: (preset: 'steve' | 'alex' | 'custom', model: 'classic' | 'slim', dataUrl?: string) => void;
  onToggleModelType: () => void;
}

type WardrobeSection = 'skins' | CosmeticSlot;

const SECTIONS: Array<{ id: WardrobeSection; label: string }> = [
  { id: 'skins', label: 'Skins' },
  { id: 'cape', label: 'Capes' },
  { id: 'hat', label: 'Hats' },
  { id: 'wings', label: 'Wings' },
  { id: 'accessory', label: 'Accessories' },
  { id: 'particle', label: 'Particles' },
  { id: 'emote', label: 'Emotes' },
];

export function WardrobeTab({
  account,
  layers,
  cosmetics,
  onChangeLayers,
  onChangeCosmetics,
  onSelectSkinPreset,
  onToggleModelType,
}: WardrobeTabProps) {
  const [section, setSection] = useState<WardrobeSection>('skins');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('full');
  const [lighting, setLighting] = useState<LightingPreset>('studio');
  const [autoRotate, setAutoRotate] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleUploadPng = async (file: File | undefined) => {
    if (!file) return;
    if (file.type !== 'image/png' || file.size > 1024 * 1024) {
      setUploadNote('Only PNG files up to 1 MB are accepted.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result !== 'string') throw new Error('Read failed');
        const img = new Image();
        img.src = reader.result;
        await img.decode();
        if (!isValidMinecraftPngDimensions(img.width, img.height)) {
          setUploadNote(`Invalid dimensions ${img.width}×${img.height}. Minecraft skins must be 64×64 or 64×32.`);
          return;
        }
        let detectedModel: 'classic' | 'slim' = 'classic';
        if (img.height === 64) {
          const probe = document.createElement('canvas');
          probe.width = 64;
          probe.height = 64;
          const pctx = probe.getContext('2d');
          if (pctx) {
            pctx.drawImage(img, 0, 0);
            const px = pctx.getImageData(0, 0, 64, 64);
            detectedModel = detectSlimModelFromAlpha(px.data, 64, 64);
          }
        }
        onSelectSkinPreset('custom', detectedModel, reader.result);
        setUploadNote(`Applied 64×${img.height} skin (auto-detected ${detectedModel === 'slim' ? 'Alex / Slim' : 'Steve / Classic'}).`);
      } catch {
        setUploadNote('Could not decode PNG skin file.');
      }
    };
    reader.readAsDataURL(file);
  };

  const filteredCatalog = WARDROBE_ITEMS.filter((item) => item.slot === section);

  const isEquipped = (id: string, slot: CosmeticSlot) => {
    if (slot === 'cape') return cosmetics.capeId === id;
    if (slot === 'hat') return cosmetics.hatId === id;
    if (slot === 'wings') return cosmetics.wingsId === id;
    if (slot === 'accessory') return cosmetics.accessoryId === id;
    if (slot === 'particle') return cosmetics.particleId === id;
    return false;
  };

  const toggleCatalogItem = (id: string, slot: CosmeticSlot) => {
    onChangeCosmetics((prev) => {
      if (slot === 'cape') return { ...prev, capeId: prev.capeId === id ? null : id };
      if (slot === 'hat') return { ...prev, hatId: prev.hatId === id ? null : id };
      if (slot === 'wings') return { ...prev, wingsId: prev.wingsId === id ? null : id };
      if (slot === 'accessory') return { ...prev, accessoryId: prev.accessoryId === id ? null : id };
      if (slot === 'particle') return { ...prev, particleId: prev.particleId === id ? null : id };
      return prev;
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left + Center Split Catalog (Essential / FastClient style) */}
      <div className="lg:col-span-7 rounded-xl bg-[#15181F] border border-white/[0.08] overflow-hidden grid grid-cols-1 sm:grid-cols-12 min-h-[540px]">
        {/* Category Rail */}
        <div className="sm:col-span-4 bg-[#11141B] border-b sm:border-b-0 sm:border-r border-white/[0.08] p-3 space-y-1">
          <p className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9298A5]">
            Wardrobe
          </p>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                section === s.id
                  ? 'bg-[#ED4055]/18 text-[#F4F4F5] border-l-2 border-[#ED4055]'
                  : 'text-[#9298A5] hover:bg-white/[0.04] hover:text-[#F4F4F5]'
              }`}
            >
              <span>{s.label}</span>
              {s.id !== 'skins' && s.id !== 'emote' && (
                <span className="text-[10px] font-mono-num text-[#9298A5]">
                  {WARDROBE_ITEMS.filter((w) => w.slot === s.id).length}
                </span>
              )}
            </button>
          ))}

          <div className="pt-4 mt-4 border-t border-white/[0.08] px-2 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9298A5]">
              Layer Toggles
            </p>
            {(
              [
                ['hat', 'Hat Overlay'],
                ['jacket', 'Jacket Layer'],
                ['leftSleeve', 'Left Sleeve'],
                ['rightSleeve', 'Right Sleeve'],
                ['leftPants', 'Left Pants'],
                ['rightPants', 'Right Pants'],
              ] as Array<[keyof SkinLayerState, string]>
            ).map(([k, label]) => (
              <label
                key={k}
                className="flex items-center justify-between text-[11px] text-[#F4F4F5] cursor-pointer py-0.5"
              >
                <span className="text-[#9298A5]">{label}</span>
                <input
                  type="checkbox"
                  checked={layers[k]}
                  onChange={() => onChangeLayers({ ...layers, [k]: !layers[k] })}
                  className="accent-[#ED4055]"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Item Selection Grid */}
        <div className="sm:col-span-8 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#F4F4F5] capitalize">
              {section === 'skins' ? 'Player Skins & Model Rig' : `${section}s`}
            </h3>
            <button
              type="button"
              onClick={() =>
                onChangeCosmetics(() => ({
                  capeId: null,
                  hatId: null,
                  wingsId: null,
                  accessoryId: null,
                  particleId: null,
                  emote: 'idle',
                }))
              }
              className="text-[11px] text-[#9298A5] hover:text-[#F4F4F5] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Clear Cosmetics
            </button>
          </div>

          {section === 'skins' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onSelectSkinPreset('steve', 'classic')}
                  className={`rounded-xl bg-[#0C0E12] border p-4 text-left space-y-1.5 cursor-pointer transition-colors ${
                    account.skinPreset === 'steve' && !account.skinUrl
                      ? 'border-[#ED4055]'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-bold text-[#F4F4F5]">Steve (Default)</p>
                  <p className="text-[11px] text-[#9298A5]">Classic 4px arms · Offline fallback</p>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSkinPreset('alex', 'slim')}
                  className={`rounded-xl bg-[#0C0E12] border p-4 text-left space-y-1.5 cursor-pointer transition-colors ${
                    account.skinPreset === 'alex' && !account.skinUrl
                      ? 'border-[#ED4055]'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-bold text-[#F4F4F5]">Alex (Default)</p>
                  <p className="text-[11px] text-[#9298A5]">Slim 3px arms · Offline fallback</p>
                </button>
              </div>

              <div className="rounded-xl bg-[#0C0E12] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#F4F4F5]">Upload Local Skin PNG</p>
                    <p className="text-[11px] text-[#9298A5]">
                      Supports 64×64 and legacy 64×32 PNG with automatic Classic/Slim arm detection.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg bg-[#ED4055] hover:bg-[#ff5268] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Choose PNG
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png"
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadPng(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
                  <span className="text-[#9298A5]">
                    Active Arm Geometry:{' '}
                    <strong className="text-[#F4F4F5] capitalize">{account.modelType}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={onToggleModelType}
                    className="px-2.5 py-1 rounded bg-[#20242D] border border-white/10 text-[11px] font-semibold text-[#F4F4F5] cursor-pointer"
                  >
                    Switch Classic / Slim
                  </button>
                </div>

                {uploadNote && (
                  <p className="text-[11px] text-[#22C55E]">{uploadNote}</p>
                )}
              </div>
            </div>
          )}

          {section === 'emote' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(['idle', 'walk', 'run', 'crouch', 'wave', 'jump'] as SkinAnimationMode[]).map(
                (em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => onChangeCosmetics((p) => ({ ...p, emote: em }))}
                    className={`rounded-xl bg-[#0C0E12] border p-4 text-left space-y-1 cursor-pointer ${
                      cosmetics.emote === em
                        ? 'border-[#ED4055]'
                        : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#F4F4F5] capitalize">{em}</p>
                    <p className="text-[10px] text-[#9298A5]">3D pose preview</p>
                  </button>
                ),
              )}
            </div>
          )}

          {section !== 'skins' && section !== 'emote' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredCatalog.map((item) => {
                const active = isEquipped(item.id, item.slot);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCatalogItem(item.id, item.slot)}
                    className={`rounded-xl bg-[#0C0E12] border p-3.5 text-left space-y-2 transition-colors cursor-pointer ${
                      active ? 'border-[#ED4055]' : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-4 h-4 rounded shrink-0"
                          style={{ backgroundColor: item.accent }}
                        />
                        <span className="text-xs font-bold text-[#F4F4F5] truncate">
                          {item.name}
                        </span>
                      </div>
                      {active && <Check className="w-3.5 h-3.5 text-[#ED4055] shrink-0" />}
                    </div>
                    <p className="text-[11px] text-[#9298A5] leading-snug">{item.subtitle}</p>
                  </button>
                );
              })}
            </div>
          )}

          <div className="rounded-lg bg-[#0C0E12] border border-white/[0.07] p-3 flex items-start gap-2.5 text-[11px] text-[#9298A5]">
            <Info className="w-4 h-4 text-[#ED4055] shrink-0 mt-0.5" />
            <span>
              Honest Scope: Minecraft skins (Mojang or local PNG) and official Mojang capes appear in multiplayer.
              3D hats, wings, scarves, and particle rings are local studio/cosmetic previews unless paired with an in-game cosmetic server mod.
            </span>
          </div>
        </div>
      </div>

      {/* Right Split: Live 3D Wardrobe Stage */}
      <div className="lg:col-span-5 rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shirt className="w-4 h-4 text-[#ED4055]" />
            <div>
              <h3 className="text-sm font-bold text-[#F4F4F5]">{account.username}</h3>
              <p className="text-[11px] text-[#9298A5]">
                {account.modelType === 'slim' ? 'Slim (Alex 3px)' : 'Classic (Steve 4px)'} ·{' '}
                {account.skinUrl ? 'Verified / Custom PNG' : `Default ${account.skinPreset}`}
              </p>
            </div>
          </div>

          <select
            value={lighting}
            onChange={(e) => setLighting(e.target.value as LightingPreset)}
            aria-label="Wardrobe lighting"
            className="rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-1 text-[11px] text-[#F4F4F5]"
          >
            <option value="studio">Studio Neutral</option>
            <option value="crimson">AscendX Crimson</option>
            <option value="daylight">Daylight</option>
            <option value="midnight">Midnight</option>
          </select>
        </div>

        <div className="rounded-xl bg-[#0C0E12] border border-white/[0.08] p-2">
          <SkinViewer3D
            skinUrl={account.skinUrl}
            capeUrl={account.capeUrl}
            defaultStyle={account.skinPreset === 'alex' ? 'alex' : 'steve'}
            modelType={account.modelType}
            layers={layers}
            cosmetics={cosmetics}
            animation={cosmetics.emote}
            cameraPreset={cameraPreset}
            autoRotate={autoRotate}
            lighting={lighting}
            heightClassName="h-[380px]"
            showControlsBar
            onChangeAnimation={(em) => onChangeCosmetics((p) => ({ ...p, emote: em }))}
            onChangeCamera={setCameraPreset}
            onToggleAutoRotate={() => setAutoRotate((a) => !a)}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#9298A5]">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#ED4055]" />
            Drag to orbit · Scroll to zoom · Double-click to reset
          </span>
        </div>
      </div>
    </div>
  );
}
