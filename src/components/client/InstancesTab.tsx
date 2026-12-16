import { useState } from 'react';
import {
  Archive,
  Copy,
  Download,
  FolderOpen,
  Grid3X3,
  List,
  Play,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  inferJavaMajorForVersion,
  resolveEffectiveLoader,
  supportedLoadersForVersion,
  type ClientInstance,
  type LoaderKind,
  type MinecraftVersionSpec,
  type RendererBackend,
} from '../../utils/clientLogic';

interface InstancesTabProps {
  instances: ClientInstance[];
  activeInstanceId: string;
  versions: MinecraftVersionSpec[];
  onSelectInstance: (id: string) => void;
  onPlayInstance: (id: string) => void;
  onCreateInstance: (inst: Omit<ClientInstance, 'id'>) => void;
  onDuplicateInstance: (id: string) => void;
  onRenameInstance: (id: string, name: string) => void;
  onDeleteInstance: (id: string) => void;
  onBackupInstance: (inst: ClientInstance) => void;
  onImportInstanceJson: (inst: Omit<ClientInstance, 'id'>) => void;
}

const ACCENT_CHIPS = ['#ED4055', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];

export function InstancesTab({
  instances,
  activeInstanceId,
  versions,
  onSelectInstance,
  onPlayInstance,
  onCreateInstance,
  onDuplicateInstance,
  onRenameInstance,
  onDeleteInstance,
  onBackupInstance,
  onImportInstanceJson,
}: InstancesTabProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('All');
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  // Create form state
  const [newName, setNewName] = useState('');
  const [newVersion, setNewVersion] = useState(versions[0]?.id ?? '26.4');
  const [newLoader, setNewLoader] = useState<LoaderKind>('fabric');
  const [newRenderer, setNewRenderer] = useState<RendererBackend>('vulkan');
  const [newRam, setNewRam] = useState(4096);
  const [newTags, setNewTags] = useState('Survival, Performance');
  const [newAccent, setNewAccent] = useState('#ED4055');
  const [feedback, setFeedback] = useState<string | null>(null);

  const allTags = Array.from(
    new Set(instances.flatMap((i) => i.tags)),
  ).sort();

  const filtered = instances.filter((inst) => {
    if (tagFilter !== 'All' && !inst.tags.includes(tagFilter)) return false;
    if (search.trim()) {
      const hay = `${inst.name} ${inst.version} ${inst.loader} ${inst.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(search.trim().toLowerCase())) return false;
    }
    return true;
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = newName.trim() || `AscendX ${newVersion}`;
    const resolvedLoader = resolveEffectiveLoader(newVersion, newLoader);
    const dirSlug = `${safeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${newVersion}`;
    onCreateInstance({
      name: safeName,
      version: newVersion,
      loader: resolvedLoader,
      renderer: newRenderer,
      ramMb: newRam,
      jvmPreset: inferJavaMajorForVersion(newVersion) >= 21 ? 'ZGC Low-Latency' : 'G1GC Balanced',
      customJvmArgs: '',
      directoryName: dirSlug,
      tags: newTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      playtimeMinutes: 0,
      lastPlayedAt: null,
      iconAccent: newAccent,
      modSlugs: resolvedLoader === 'fabric' ? ['fabric-api', ...(newRenderer === 'vulkan' ? ['vulkanmod'] : ['sodium'])] : [],
      disabledModSlugs: [],
    });
    setNewName('');
    setShowCreate(false);
    setFeedback(`Created isolated instance "${safeName}" (${newVersion} · ${resolvedLoader}).`);
  };

  const handleExportInstance = (inst: ClientInstance) => {
    const blob = new Blob([JSON.stringify(inst, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${inst.directoryName || inst.id}.ascendx-instance.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFeedback(`Exported ${inst.name} manifest JSON.`);
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ClientInstance>;
      if (!parsed.name || !parsed.version) throw new Error('Invalid instance manifest');
      onImportInstanceJson({
        name: `${parsed.name} (Imported)`,
        version: parsed.version,
        loader: parsed.loader ?? 'fabric',
        renderer: parsed.renderer ?? 'vulkan',
        ramMb: parsed.ramMb ?? 4096,
        jvmPreset: parsed.jvmPreset ?? 'G1GC Balanced',
        customJvmArgs: parsed.customJvmArgs ?? '',
        directoryName: `${parsed.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-imported`,
        tags: Array.isArray(parsed.tags) ? parsed.tags : ['Imported'],
        playtimeMinutes: parsed.playtimeMinutes ?? 0,
        lastPlayedAt: null,
        iconAccent: parsed.iconAccent ?? '#ED4055',
        modSlugs: Array.isArray(parsed.modSlugs) ? parsed.modSlugs : [],
        disabledModSlugs: Array.isArray(parsed.disabledModSlugs) ? parsed.disabledModSlugs : [],
      });
      setFeedback(`Imported instance "${parsed.name}".`);
    } catch {
      setFeedback('Could not import file — select a valid .ascendx-instance.json file.');
    }
  };

  const validLoaders = supportedLoadersForVersion(newVersion);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#F4F4F5] tracking-tight">Instances Library</h2>
            <p className="text-xs text-[#9298A5]">
              Isolated game directories per version and modpack with per-instance JVM, RAM, and backup control.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="px-3.5 py-2 rounded-lg bg-[#ED4055] hover:bg-[#ff5268] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New Instance
            </button>
            <label className="px-3 py-2 rounded-lg bg-[#20242D] hover:bg-[#272c37] border border-white/10 text-xs font-semibold text-[#F4F4F5] inline-flex items-center gap-1.5 cursor-pointer">
              <Download className="w-3.5 h-3.5 text-[#9298A5]" />
              Import JSON
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  void handleImportFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <div className="flex items-center rounded-lg bg-[#0C0E12] border border-white/10 p-0.5">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[#20242D] text-[#F4F4F5]' : 'text-[#9298A5]'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#20242D] text-[#F4F4F5]' : 'text-[#9298A5]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Search & Tag filter */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#9298A5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search instances, versions, tags..."
              className="w-full rounded-lg bg-[#0C0E12] border border-white/10 pl-9 pr-3 py-2 text-xs text-[#F4F4F5] placeholder-[#9298A5]/70"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', ...allTags].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tag)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                  tagFilter === tag
                    ? 'bg-[#ED4055]/18 border-[#ED4055] text-[#F4F4F5]'
                    : 'bg-[#0C0E12] border-white/10 text-[#9298A5] hover:text-[#F4F4F5]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div className="rounded-lg bg-[#0C0E12] border border-[#22C55E]/40 px-3 py-2 text-xs text-[#F4F4F5]">
            {feedback}
          </div>
        )}
      </div>

      {/* Create Instance Drawer */}
      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl bg-[#15181F] border border-[#ED4055]/45 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#F4F4F5]">Create New Isolated Instance</h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-xs text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[#9298A5] block">Instance Name</span>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="SMP Season 4"
                className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-[#F4F4F5]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#9298A5] block">Minecraft Version</span>
              <select
                value={newVersion}
                onChange={(e) => {
                  const v = e.target.value;
                  setNewVersion(v);
                  setNewLoader((prev) => resolveEffectiveLoader(v, prev));
                }}
                className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-[#F4F4F5] font-mono-num"
              >
                {versions.slice(0, 80).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} ({v.releaseType === 'snapshot' ? 'Snapshot' : `Java ${v.javaRequired}`})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[#9298A5] block">Mod Loader</span>
              <select
                value={resolveEffectiveLoader(newVersion, newLoader)}
                onChange={(e) => setNewLoader(e.target.value as LoaderKind)}
                className="w-full rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-[#F4F4F5] uppercase"
              >
                {validLoaders.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[#9298A5] block">Renderer &amp; RAM</span>
              <div className="flex gap-2">
                <select
                  value={newRenderer}
                  onChange={(e) => setNewRenderer(e.target.value as RendererBackend)}
                  className="flex-1 rounded-lg bg-[#0C0E12] border border-white/10 px-2.5 py-2 text-[#F4F4F5]"
                >
                  <option value="vulkan">Vulkan</option>
                  <option value="opengl">OpenGL</option>
                </select>
                <select
                  value={newRam}
                  onChange={(e) => setNewRam(Number(e.target.value))}
                  className="w-24 rounded-lg bg-[#0C0E12] border border-white/10 px-2 py-2 text-[#F4F4F5] font-mono-num"
                >
                  {[2048, 4096, 6144, 8192, 12288].map((r) => (
                    <option key={r} value={r}>
                      {r / 1024} GB
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs">
              <Tag className="w-3.5 h-3.5 text-[#9298A5]" />
              <input
                type="text"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="Tags (comma separated)"
                className="rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-1.5 text-xs text-[#F4F4F5] w-56"
              />
              <div className="flex items-center gap-1 ml-2">
                {ACCENT_CHIPS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => setNewAccent(c)}
                    className={`w-5 h-5 rounded border cursor-pointer ${
                      newAccent === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#ED4055] text-white text-xs font-bold cursor-pointer"
            >
              Create Instance
            </button>
          </div>
        </form>
      )}

      {/* Instances Grid or List */}
      <div
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
            : 'space-y-2.5'
        }
      >
        {filtered.map((inst) => {
          const isActive = inst.id === activeInstanceId;
          const javaReq = inferJavaMajorForVersion(inst.version);
          return (
            <article
              key={inst.id}
              className={`rounded-xl bg-[#15181F] border p-4 transition-colors flex ${
                viewMode === 'grid' ? 'flex-col justify-between gap-4' : 'flex-col sm:flex-row sm:items-center justify-between gap-4'
              } ${isActive ? 'border-[#ED4055]' : 'border-white/[0.08] hover:border-white/20'}`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
                  style={{ backgroundColor: inst.iconAccent }}
                >
                  {inst.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  {editingId === inst.id ? (
                    <form
                      className="flex items-center gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        onRenameInstance(inst.id, editingName);
                        setEditingId(null);
                      }}
                    >
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="rounded bg-[#0C0E12] border border-[#ED4055] px-2 py-0.5 text-xs text-[#F4F4F5] w-40"
                        autoFocus
                      />
                      <button type="submit" className="text-[11px] font-bold text-[#22C55E] cursor-pointer">
                        Save
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2">
                      <h3
                        onDoubleClick={() => {
                          setEditingId(inst.id);
                          setEditingName(inst.name);
                        }}
                        className="font-bold text-sm text-[#F4F4F5] truncate cursor-text"
                        title="Double-click to rename"
                      >
                        {inst.name}
                      </h3>
                      {isActive && (
                        <span className="px-1.5 py-0.5 rounded bg-[#ED4055]/15 text-[#ED4055] text-[10px] font-bold shrink-0">
                          ACTIVE
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] font-mono-num text-[#9298A5]">
                    {inst.version} · {inst.loader.toUpperCase()} · Java {javaReq} ·{' '}
                    {(inst.ramMb / 1024).toFixed(1)} GB
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#9298A5]">
                    <span className="inline-flex items-center gap-1 font-mono-num">
                      <FolderOpen className="w-3 h-3" />
                      instances/{inst.directoryName}
                    </span>
                    <span>· {inst.modSlugs.length} mods</span>
                    <span>
                      · {inst.playtimeMinutes > 0 ? `${Math.floor(inst.playtimeMinutes / 60)}h ${inst.playtimeMinutes % 60}m played` : 'Not launched yet'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onPlayInstance(inst.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#ED4055] hover:bg-[#ff5268] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Launch
                </button>
                {!isActive && (
                  <button
                    type="button"
                    onClick={() => onSelectInstance(inst.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#20242D] border border-white/10 text-xs font-semibold text-[#F4F4F5] cursor-pointer"
                  >
                    Select
                  </button>
                )}
                <button
                  type="button"
                  title="Duplicate instance"
                  onClick={() => {
                    onDuplicateInstance(inst.id);
                    setFeedback(`Duplicated "${inst.name}".`);
                  }}
                  className="p-1.5 rounded-lg bg-[#20242D] border border-white/10 text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Create backup snapshot"
                  onClick={() => {
                    onBackupInstance(inst);
                    setFeedback(`Created backup task for "${inst.name}".`);
                  }}
                  className="p-1.5 rounded-lg bg-[#20242D] border border-white/10 text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Export instance JSON"
                  onClick={() => handleExportInstance(inst)}
                  className="p-1.5 rounded-lg bg-[#20242D] border border-white/10 text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                {instances.length > 1 && (
                  <button
                    type="button"
                    title="Delete instance"
                    onClick={() => onDeleteInstance(inst.id)}
                    className="p-1.5 rounded-lg bg-[#20242D] border border-white/10 text-[#9298A5] hover:text-[#ED4055] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
