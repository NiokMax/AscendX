import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Info,
  Package,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CURATED_MODRINTH_MODS,
  filterModrinthCatalog,
  formatBytesMb,
  formatDownloadCount,
  type DiscoverProjectType,
  type LoaderKind,
  type ModrinthModEntry,
} from '../../utils/clientLogic';
import { buildApiUrl } from '../../utils/apiBase';

interface DiscoverTabProps {
  selectedVersion: string;
  selectedLoader: LoaderKind;
  installedModSlugs: string[];
  onToggleModInstall: (slug: string, deps?: string[]) => void;
}

const PROJECT_TYPES: Array<{ id: DiscoverProjectType; label: string }> = [
  { id: 'mod', label: 'Mods' },
  { id: 'modpack', label: 'Modpacks' },
  { id: 'resourcepack', label: 'Resource Packs' },
  { id: 'shader', label: 'Shaders' },
  { id: 'datapack', label: 'Datapacks' },
];

const SORT_OPTIONS = [
  { id: 'downloads', label: 'Most Downloaded' },
  { id: 'relevance', label: 'Relevance' },
  { id: 'updated', label: 'Recently Updated' },
  { id: 'newest', label: 'Newest' },
] as const;

interface ProjectDetailData {
  project: {
    id: string;
    slug: string;
    title: string;
    description: string;
    bodySnippet: string;
    iconUrl?: string;
    downloads: number;
    followers: number;
    license: string;
    sourceUrl?: string;
  } | null;
  matchedVersion: {
    versionNumber: string;
    dependencies: Array<{ project_id?: string; dependency_type?: string }>;
    file: { filename: string; url: string; size: number } | null;
  } | null;
}

export function DiscoverTab({
  selectedVersion,
  selectedLoader,
  installedModSlugs,
  onToggleModInstall,
}: DiscoverTabProps) {
  const [projectType, setProjectType] = useState<DiscoverProjectType>('mod');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<string>('downloads');
  const [matchInstance, setMatchInstance] = useState(true);
  const [loading, setLoading] = useState(false);
  const [sourceLabel, setSourceLabel] = useState<'live-modrinth' | 'curated-fallback'>('live-modrinth');
  const [results, setResults] = useState<ModrinthModEntry[]>(() =>
    filterModrinthCatalog(CURATED_MODRINTH_MODS, {
      versionId: selectedVersion,
      loader: selectedLoader,
    }),
  );

  const [detailSlug, setDetailSlug] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<ProjectDetailData | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: query.trim(),
          projectType,
          sort: query.trim() && sort === 'downloads' ? 'relevance' : sort,
          version: matchInstance ? selectedVersion : 'all',
          loader: matchInstance ? selectedLoader : 'vanilla',
        });
        const res = await fetch(buildApiUrl(`/api/modrinth/search?${params.toString()}`));
        if (!res.ok) throw new Error('Search unavailable');
        const data = (await res.json()) as {
          source?: 'live-modrinth' | 'curated-fallback';
          hits?: ModrinthModEntry[];
        };
        if (!cancelled && Array.isArray(data.hits)) {
          setResults(data.hits);
          setSourceLabel(data.source === 'live-modrinth' ? 'live-modrinth' : 'curated-fallback');
        }
      } catch {
        if (!cancelled) {
          setSourceLabel('curated-fallback');
          setResults(
            projectType === 'mod'
              ? filterModrinthCatalog(CURATED_MODRINTH_MODS, {
                  query,
                  versionId: matchInstance ? selectedVersion : 'all',
                  loader: matchInstance ? selectedLoader : 'vanilla',
                })
              : [],
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, projectType, sort, matchInstance, selectedVersion, selectedLoader]);

  const openDetails = async (slug: string) => {
    setDetailSlug(slug);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const params = new URLSearchParams({
        version: selectedVersion,
        loader: selectedLoader,
      });
      const res = await fetch(buildApiUrl(`/api/modrinth/project/${encodeURIComponent(slug)}?${params.toString()}`));
      if (res.ok) {
        const data = (await res.json()) as ProjectDetailData;
        setDetailData(data);
      }
    } catch {
      setDetailData(null);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Type Tabs */}
      <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#F4F4F5] tracking-tight">Discover Content</h2>
            <p className="text-xs text-[#9298A5]">
              Target instance: <span className="font-mono-num text-[#F4F4F5]">{selectedVersion}</span> ·{' '}
              <span className="font-mono-num uppercase text-[#ED4055]">{selectedLoader}</span> ·{' '}
              {sourceLabel === 'live-modrinth' ? 'Connected to Modrinth API v2' : 'Verified Modrinth Fallback'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PROJECT_TYPES.map((pt) => (
              <button
                key={pt.id}
                type="button"
                onClick={() => setProjectType(pt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  projectType === pt.id
                    ? 'bg-[#ED4055] border-[#ED4055] text-white'
                    : 'bg-[#0C0E12] border-white/10 text-[#9298A5] hover:text-[#F4F4F5]'
                }`}
              >
                {pt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Sort + Compatibility Switch */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#9298A5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search Modrinth ${projectType}s...`}
              className="w-full rounded-lg bg-[#0C0E12] border border-white/10 pl-9 pr-3 py-2 text-xs text-[#F4F4F5] placeholder-[#9298A5]/70"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort results"
              className="rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-xs text-[#F4F4F5]"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-xs text-[#F4F4F5] bg-[#0C0E12] border border-white/10 px-3 py-2 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={matchInstance}
                onChange={(e) => setMatchInstance(e.target.checked)}
                className="accent-[#ED4055]"
              />
              Compatible with {selectedVersion} ({selectedLoader})
            </label>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-40 rounded-xl bg-[#15181F] border border-white/[0.06] animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-10 text-center space-y-3">
          <Package className="w-8 h-8 text-[#9298A5] mx-auto" />
          <p className="text-sm font-bold text-[#F4F4F5]">
            No {projectType}s matched for {selectedVersion} ({selectedLoader}).
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setMatchInstance(false);
            }}
            className="px-4 py-2 rounded-lg bg-[#20242D] border border-white/10 text-xs font-semibold text-[#F4F4F5] cursor-pointer"
          >
            Browse All Versions
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {results.map((item) => {
            const installed = installedModSlugs.includes(item.slug);
            return (
              <article
                key={item.slug}
                className={`rounded-xl bg-[#15181F] border p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                  installed ? 'border-[#22C55E]/55' : 'border-white/[0.08] hover:border-white/20'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.iconUrl ? (
                        <img
                          src={item.iconUrl}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover bg-[#0C0E12] border border-white/10 shrink-0"
                        />
                      ) : (
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm text-white shrink-0"
                          style={{ backgroundColor: item.iconAccent }}
                        >
                          {item.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#F4F4F5] truncate">{item.title}</h3>
                        <p className="text-[11px] text-[#9298A5] truncate">
                          by {item.author} · {formatDownloadCount(item.downloads)}
                        </p>
                      </div>
                    </div>
                    {item.isVulkanCore && (
                      <Sparkles className="w-4 h-4 text-[#ED4055] shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-[#9298A5] leading-relaxed line-clamp-2">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onToggleModInstall(item.slug)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      installed
                        ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#22C55E] hover:bg-[#ED4055]/15 hover:border-[#ED4055]/50 hover:text-[#ED4055]'
                        : 'bg-[#20242D] border-white/10 text-[#F4F4F5] hover:border-[#ED4055]'
                    }`}
                  >
                    {installed ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Installed
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5 text-[#ED4055]" />
                        Install
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void openDetails(item.slug)}
                    aria-label={`Inspect ${item.title}`}
                    className="p-2 rounded-lg bg-[#0C0E12] border border-white/10 text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Project Detail Modal */}
      {detailSlug && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#15181F] border border-white/15 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#ED4055]">
                  Modrinth Project Details
                </p>
                <h3 className="text-lg font-bold text-[#F4F4F5] truncate">
                  {detailData?.project?.title ?? detailSlug}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailSlug(null)}
                className="p-1.5 rounded-lg bg-[#20242D] text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailLoading ? (
              <p className="text-xs text-[#9298A5]">Loading Modrinth project &amp; version metadata...</p>
            ) : (
              <div className="space-y-3 text-xs">
                <p className="text-[#F4F4F5] leading-relaxed">
                  {detailData?.project?.description || 'Verified Modrinth package.'}
                </p>

                {detailData?.matchedVersion && (
                  <div className="rounded-xl bg-[#0C0E12] border border-white/10 p-3.5 space-y-2">
                    <div className="flex items-center justify-between font-mono-num">
                      <span className="text-[#9298A5]">Matched Release</span>
                      <span className="text-[#F4F4F5] font-bold">
                        {detailData.matchedVersion.versionNumber}
                      </span>
                    </div>
                    {detailData.matchedVersion.file && (
                      <div className="flex items-center justify-between font-mono-num">
                        <span className="text-[#9298A5]">Artifact</span>
                        <span className="text-[#F4F4F5] truncate max-w-[240px]">
                          {detailData.matchedVersion.file.filename} (
                          {formatBytesMb(detailData.matchedVersion.file.size)})
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-[#9298A5]">Required Dependencies</span>
                      <span className="font-mono-num text-[#22C55E]">
                        {
                          detailData.matchedVersion.dependencies.filter(
                            (d) => d.dependency_type === 'required',
                          ).length
                        }{' '}
                        required
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <a
                    href={`https://modrinth.com/${projectType}/${detailSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#9298A5] hover:text-[#F4F4F5]"
                  >
                    View on Modrinth
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      const reqIds =
                        detailData?.matchedVersion?.dependencies
                          .filter((d) => d.dependency_type === 'required' && d.project_id)
                          .map((d) => d.project_id as string) ?? [];
                      onToggleModInstall(detailSlug, reqIds);
                      setDetailSlug(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#ED4055] text-white text-xs font-bold cursor-pointer"
                  >
                    {installedModSlugs.includes(detailSlug)
                      ? 'Remove from Instance'
                      : 'Install to Instance'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
