import { useEffect, useState } from 'react';
import { Check, Download, Terminal } from '../../lib/lucideIcons';
import { buildApiUrl } from '../../utils/apiBase';
import { triggerClientInstallerDownload } from '../../utils/clientInstallerDownload';
import {
  resolveEffectiveRenderer,
  type LoaderKind,
  type RendererBackend,
} from '../../utils/clientLogic';
import { CpuIcon, LayersIcon, ZapIcon } from '../ClientIcons';

export type PresentMode = 'mailbox' | 'fifo' | 'immediate';

interface RustFileEntry {
  path: string;
  content: string;
}

interface VulkanRustTabProps {
  selectedVersion: string;
  selectedLoader: LoaderKind;
  renderer: RendererBackend;
  onChangeRenderer: (r: RendererBackend) => void;
  presentMode: PresentMode;
  onChangePresentMode: (m: PresentMode) => void;
  chunkThreads: number;
  onChangeChunkThreads: (n: number) => void;
  spirvCache: boolean;
  onToggleSpirvCache: () => void;
  entityCulling: boolean;
  onToggleEntityCulling: () => void;
  ramMb: number;
}

const FALLBACK_FILES: RustFileEntry[] = [
  {
    path: 'Cargo.toml',
    content: `[package]
name = "ascendx-client"
version = "0.9.5"
edition = "2021"

[dependencies]
eframe = "0.29"
ash = "0.38"
tokio = { version = "1.42", features = ["full"] }
reqwest = { version = "0.12", features = ["json", "rustls-tls"] }
rodio = "0.20"
tokio-tungstenite = "0.26"`,
  },
];

export function VulkanRustTab({
  selectedVersion,
  selectedLoader,
  renderer,
  onChangeRenderer,
  presentMode,
  onChangePresentMode,
  chunkThreads,
  onChangeChunkThreads,
  spirvCache,
  onToggleSpirvCache,
  entityCulling,
  onToggleEntityCulling,
  ramMb,
}: VulkanRustTabProps) {
  const [rustFiles, setRustFiles] = useState<RustFileEntry[]>(FALLBACK_FILES);
  const [activeFile, setActiveFile] = useState('Cargo.toml');

  useEffect(() => {
    let cancelled = false;
    fetch(buildApiUrl('/api/client/rust-files'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { files?: RustFileEntry[] } | null) => {
        if (!cancelled && data?.files && data.files.length > 0) {
          setRustFiles(data.files);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const effective = resolveEffectiveRenderer(selectedVersion, renderer);
  const currentCode =
    rustFiles.find((f) => f.path === activeFile)?.content ?? rustFiles[0]?.content ?? '';

  const generatedConfig = JSON.stringify(
    {
      rendererBackend: effective.activeBackend,
      profileVersion: selectedVersion,
      loader: selectedLoader,
      presentMode:
        presentMode === 'mailbox' ? 'VK_PRESENT_MODE_MAILBOX_KHR' : presentMode === 'fifo' ? 'VK_PRESENT_MODE_FIFO_KHR' : 'VK_PRESENT_MODE_IMMEDIATE_KHR',
      chunkBuilderThreads: chunkThreads,
      spirvPipelineCache: spirvCache,
      asyncEntityCulling: entityCulling,
      memoryAllocationMb: ramMb,
    },
    null,
    2,
  );

  return (
    <div className="space-y-8">
      {/* Vulkan Pipeline & Graphics Tuning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-7 ax-surface rounded-2xl p-6 sm:p-7 space-y-6">
          <div className="space-y-1.5">
            <p className="ax-kicker-violet">ash Vulkan 1.3 &amp; VulkanMod Engine</p>
            <h2 className="font-display text-3xl sm:text-4xl text-white leading-none">
              Graphics Backend &amp; Frame Pacing
            </h2>
            <p className="text-xs sm:text-sm text-[#cfc8de]">
              Tune the native Vulkan command queue and SPIR-V shader pipeline or switch to OpenGL 4.6
              for legacy shader packs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeRenderer('vulkan')}
              className={`rounded-xl border p-4 text-left space-y-1.5 cursor-pointer transition-colors ${
                renderer === 'vulkan'
                  ? 'bg-[#ff87b2]/14 border-[#ff87b2]'
                  : 'bg-[#130e20] border-white/12 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-white inline-flex items-center gap-1.5">
                  <ZapIcon className="w-4 h-4 text-[#ff87b2]" />
                  Vulkan 1.3 Pipeline
                </span>
                {renderer === 'vulkan' && <Check className="w-4 h-4 text-[#ff87b2]" />}
              </div>
              <p className="text-xs text-[#cfc8de]">
                VulkanMod native on 1.18.2+ or Mesa Zink Vulkan bridge on 1.7.10–1.16.5.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangeRenderer('opengl')}
              className={`rounded-xl border p-4 text-left space-y-1.5 cursor-pointer transition-colors ${
                renderer === 'opengl'
                  ? 'bg-[#b8a4ff]/14 border-[#b8a4ff]'
                  : 'bg-[#130e20] border-white/12 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-white inline-flex items-center gap-1.5">
                  <LayersIcon className="w-4 h-4 text-[#b8a4ff]" />
                  OpenGL 4.6 + Sodium/Iris
                </span>
                {renderer === 'opengl' && <Check className="w-4 h-4 text-[#b8a4ff]" />}
              </div>
              <p className="text-xs text-[#cfc8de]">
                Classic compatibility mode with full Iris GLSL shaderpacks.
              </p>
            </button>
          </div>

          <div className="space-y-4 pt-2 border-t border-white/10">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#b8adc9]">
                Swapchain Present Mode
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'mailbox', label: 'Mailbox (Low Latency)' },
                  { id: 'fifo', label: 'FIFO (V-Sync)' },
                  { id: 'immediate', label: 'Immediate (Uncapped)' },
                ] as const).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => onChangePresentMode(pm.id)}
                    className={`py-2 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      presentMode === pm.id
                        ? 'bg-[#b8a4ff]/18 border-[#b8a4ff] text-white'
                        : 'bg-[#130e20] border-white/12 text-[#cfc8de]'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-[#b8adc9]">
                  Async Chunk Meshing Threads
                </span>
                <span className="font-mono-num text-[#80dfbd] font-bold">
                  {chunkThreads} worker threads
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                value={chunkThreads}
                onChange={(e) => onChangeChunkThreads(Number(e.target.value))}
                className="w-full accent-[#ff87b2] cursor-pointer"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center justify-between rounded-xl bg-[#130e20] border border-white/12 px-3.5 py-2.5 cursor-pointer">
                <span className="text-[#e6dff2]">Persistent SPIR-V Cache</span>
                <input
                  type="checkbox"
                  checked={spirvCache}
                  onChange={onToggleSpirvCache}
                  className="accent-[#ff87b2]"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-[#130e20] border border-white/12 px-3.5 py-2.5 cursor-pointer">
                <span className="text-[#e6dff2]">GPU Indirect Entity Culling</span>
                <input
                  type="checkbox"
                  checked={entityCulling}
                  onChange={onToggleEntityCulling}
                  className="accent-[#ff87b2]"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Live Resolved Config Preview */}
        <div className="lg:col-span-5 ax-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#ff87b2] inline-flex items-center gap-1.5">
              <CpuIcon className="w-4 h-4" />
              Active Pipeline Target
            </span>
            <span className="font-mono-num text-xs text-[#80dfbd]">{effective.modeLabel}</span>
          </div>
          <p className="text-xs text-[#cfc8de] leading-relaxed">{effective.reason}</p>
          <pre className="rounded-xl bg-[#0b0813] border border-white/10 p-4 text-[11px] font-mono-num text-[#d8cff0] overflow-x-auto leading-relaxed">
            {generatedConfig}
          </pre>
          <button
            type="button"
            onClick={triggerClientInstallerDownload}
            className="ax-btn-violet w-full py-3 rounded-xl text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Desktop Installer Bundle (.zip)
          </button>
          <p className="text-[11px] text-[#a99ec0] leading-relaxed">
            Includes <span className="font-mono-num text-white">Install-AscendX-Windows.bat</span>,{' '}
            <span className="font-mono-num text-white">installer/ascendx-setup.nsi</span>,{' '}
            <span className="font-mono-num text-white">installer/install-linux.sh</span>, and the full Rust crate.
          </p>
        </div>
      </div>

      {/* Rust Source Architecture Browser */}
      <section className="ax-surface rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="ax-kicker">Rust 2021 Crate Workspace</p>
            <h2 className="font-display text-3xl text-white">
              Inspect Native Rust Client Modules
            </h2>
          </div>
          <span className="font-mono-num text-xs text-[#a99ec0] inline-flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-[#ff87b2]" />
            cargo run --release
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {rustFiles.map((f) => (
            <button
              key={f.path}
              type="button"
              onClick={() => setActiveFile(f.path)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono-num border cursor-pointer ${
                activeFile === f.path
                  ? 'bg-[#ff87b2]/18 border-[#ff87b2] text-white'
                  : 'bg-[#130e20] border-white/12 text-[#cfc8de] hover:text-white'
              }`}
            >
              {f.path}
            </button>
          ))}
        </div>

        <pre className="rounded-xl bg-[#0b0813] border border-white/12 p-4 text-xs font-mono-num text-[#e6dff2] overflow-x-auto max-h-[380px] leading-relaxed">
          {currentCode}
        </pre>
      </section>
    </div>
  );
}
