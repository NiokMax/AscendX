import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  FilePlus2,
  FolderOpen,
  Power,
  Search,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  CURATED_MODRINTH_MODS,
  type BuiltInClientMod,
  type LoaderKind,
  type RendererBackend,
} from '../../utils/clientLogic';

interface ClientModsTabProps {
  selectedVersion: string;
  selectedLoader: LoaderKind;
  renderer: RendererBackend;
  installedModSlugs: string[];
  disabledModSlugs: string[];
  onToggleModInstall: (slug: string) => void;
  onToggleModEnabled: (slug: string) => void;
  onAddLocalJar: (filename: string) => void;
  builtInMods: BuiltInClientMod[];
  onToggleBuiltInMod: (id: string) => void;
  onOpenDiscover: () => void;
}

export function ClientModsTab({
  selectedVersion,
  selectedLoader,
  renderer,
  installedModSlugs,
  disabledModSlugs,
  onToggleModInstall,
  onToggleModEnabled,
  onAddLocalJar,
  builtInMods,
  onToggleBuiltInMod,
  onOpenDiscover,
}: ClientModsTabProps) {
  const [modQuery, setModQuery] = useState('');
  const [builtinCat, setBuiltinCat] = useState<string>('All');
  const [dragOver, setDragOver] = useState(false);

  const activeInstalled = installedModSlugs.filter((s) => !disabledModSlugs.includes(s));

  // Conflict & missing dependency detection
  const warnings: string[] = [];
  if (activeInstalled.includes('vulkanmod') && activeInstalled.includes('sodium')) {
    warnings.push(
      'Conflict detected: VulkanMod and Sodium both replace the Minecraft rendering pipeline. Disable one before launching.',
    );
  }
  if (
    selectedLoader === 'fabric' &&
    activeInstalled.some((s) => s !== 'fabric-api') &&
    !activeInstalled.includes('fabric-api')
  ) {
    warnings.push(
      'Missing dependency: Fabric API is recommended for most Fabric mods on ' + selectedVersion + '.',
    );
  }
  if (renderer === 'vulkan' && selectedLoader === 'fabric' && !activeInstalled.includes('vulkanmod')) {
    warnings.push(
      'Vulkan 1.3 pipeline is selected, but VulkanMod is currently disabled or not installed in this instance.',
    );
  }

  const filteredInstalled = installedModSlugs.filter((slug) =>
    slug.toLowerCase().includes(modQuery.trim().toLowerCase()),
  );

  const filteredBuiltIn = builtInMods.filter(
    (m) => builtinCat === 'All' || m.category === builtinCat,
  );
  const enabledBuiltInCount = builtInMods.filter((m) => m.enabled).length;

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((f) => {
      if (f.name.toLowerCase().endsWith('.jar') || f.name.toLowerCase().endsWith('.zip')) {
        onAddLocalJar(f.name.replace(/\.(jar|zip)$/i, ''));
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Installed Mods Manager */}
      <section className="rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#F4F4F5] tracking-tight">
              Installed Instance Mods
            </h2>
            <p className="text-xs text-[#9298A5]">
              Instance <span className="font-mono-num text-[#F4F4F5]">{selectedVersion}</span> ·{' '}
              <span className="uppercase font-mono-num text-[#ED4055]">{selectedLoader}</span> ·{' '}
              <span className="font-mono-num text-[#22C55E]">
                {activeInstalled.length} active / {installedModSlugs.length} total
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="px-3.5 py-2 rounded-lg bg-[#20242D] hover:bg-[#2a2f3a] border border-white/10 text-xs font-bold text-[#F4F4F5] inline-flex items-center gap-1.5 cursor-pointer">
              <FilePlus2 className="w-3.5 h-3.5 text-[#ED4055]" />
              Add Local .jar
              <input
                type="file"
                accept=".jar,.zip"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
            <button
              type="button"
              onClick={onOpenDiscover}
              className="px-3.5 py-2 rounded-lg bg-[#ED4055] hover:bg-[#ff5268] text-white text-xs font-bold cursor-pointer"
            >
              Browse Modrinth
            </button>
          </div>
        </div>

        {/* Conflict & Dependency Warnings */}
        {warnings.length > 0 && (
          <div className="space-y-2">
            {warnings.map((w) => (
              <div
                key={w}
                className="rounded-lg bg-[#ED4055]/12 border border-[#ED4055]/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#F4F4F5]"
              >
                <AlertTriangle className="w-4 h-4 text-[#ED4055] shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Search & Dropzone */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 relative">
            <Search className="w-3.5 h-3.5 text-[#9298A5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={modQuery}
              onChange={(e) => setModQuery(e.target.value)}
              placeholder="Filter installed mods..."
              className="w-full rounded-lg bg-[#0C0E12] border border-white/10 pl-9 pr-3 py-2 text-xs text-[#F4F4F5]"
            />
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`md:col-span-6 rounded-lg border border-dashed px-3 py-2 text-xs flex items-center gap-2 transition-colors ${
              dragOver
                ? 'border-[#ED4055] bg-[#ED4055]/10 text-[#F4F4F5]'
                : 'border-white/15 bg-[#0C0E12] text-[#9298A5]'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#ED4055] shrink-0" />
            <span className="truncate">Drop local `.jar` files here to add them to this instance</span>
          </div>
        </div>

        {/* Installed List */}
        {filteredInstalled.length === 0 ? (
          <div className="rounded-xl bg-[#0C0E12] border border-white/[0.06] p-8 text-center text-xs text-[#9298A5]">
            No mods in this instance yet. Use Browse Modrinth or drop local `.jar` mods above.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredInstalled.map((slug) => {
              const meta = CURATED_MODRINTH_MODS.find((m) => m.slug === slug);
              const disabled = disabledModSlugs.includes(slug);
              return (
                <div
                  key={slug}
                  className={`rounded-xl bg-[#0C0E12] border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    disabled ? 'border-white/[0.05] opacity-65' : 'border-white/[0.09]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs text-white shrink-0"
                      style={{ backgroundColor: meta?.iconAccent ?? '#334155' }}
                    >
                      {(meta?.title ?? slug).slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-bold text-[#F4F4F5] truncate">
                          {meta?.title ?? slug}
                        </h3>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            disabled
                              ? 'bg-[#20242D] text-[#9298A5]'
                              : 'bg-[#22C55E]/15 text-[#22C55E]'
                          }`}
                        >
                          {disabled ? 'Disabled' : 'Active'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono-num text-[#9298A5] truncate">
                        {slug}.jar{disabled ? '.disabled' : ''} ·{' '}
                        {meta ? `by ${meta.author}` : 'Local / Modrinth artifact'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleModEnabled(slug)}
                      className="px-3 py-1.5 rounded-lg bg-[#20242D] border border-white/10 text-[11px] font-semibold text-[#F4F4F5] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Power className="w-3 h-3 text-[#ED4055]" />
                      {disabled ? 'Enable' : 'Disable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleModInstall(slug)}
                      aria-label={`Remove ${slug}`}
                      className="p-1.5 rounded-lg bg-[#20242D] border border-white/10 text-[#9298A5] hover:text-[#ED4055] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Native AscendX HUD, PvP & Camera Modules */}
      <section className="rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#F4F4F5]">
              AscendX Built-In Client Modules
            </h2>
            <p className="text-xs text-[#9298A5]">
              Exported inside <span className="font-mono-num text-[#F4F4F5]">ascendx-profile.json</span> —{' '}
              <span className="font-mono-num text-[#ED4055] font-bold">
                {enabledBuiltInCount} / {builtInMods.length} enabled
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'HUD', 'PvP', 'Utility', 'Camera'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setBuiltinCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  builtinCat === cat
                    ? 'bg-[#ED4055] border-[#ED4055] text-white'
                    : 'bg-[#0C0E12] border-white/10 text-[#9298A5] hover:text-[#F4F4F5]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredBuiltIn.map((mod) => (
            <div
              key={mod.id}
              className={`rounded-xl bg-[#0C0E12] border p-4 flex flex-col justify-between gap-3 ${
                mod.enabled ? 'border-[#ED4055]/50' : 'border-white/[0.07] opacity-75'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sliders className="w-3.5 h-3.5 text-[#ED4055] shrink-0" />
                    <h3 className="font-bold text-xs text-[#F4F4F5] truncate">{mod.name}</h3>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={mod.enabled}
                    aria-label={`Toggle ${mod.name}`}
                    onClick={() => onToggleBuiltInMod(mod.id)}
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                      mod.enabled ? 'bg-[#ED4055] justify-end' : 'bg-[#20242D] justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white block" />
                  </button>
                </div>
                <p className="text-[11px] text-[#9298A5] leading-relaxed">{mod.description}</p>
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono-num text-[#9298A5] pt-2 border-t border-white/[0.06]">
                <span>{mod.category}</span>
                <span className="inline-flex items-center gap-1">
                  {mod.keybind ? `Key: ${mod.keybind}` : 'HUD'} ·{' '}
                  <strong className={mod.enabled ? 'text-[#22C55E]' : 'text-[#9298A5]'}>
                    {mod.enabled ? (
                      <span className="inline-flex items-center gap-0.5">
                        <Check className="w-2.5 h-2.5" /> ON
                      </span>
                    ) : (
                      'OFF'
                    )}
                  </strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
