import { useEffect, useState } from 'react';
import {
  Activity,
  Play,
  Plus,
  RefreshCw,
  Server,
  Star,
  Trash2,
} from 'lucide-react';
import type {
  LoaderKind,
  ServerEntryConfig,
  ServerStatusResult,
} from '../../utils/clientLogic';
import { buildApiUrl } from '../../utils/apiBase';

interface ServersTabProps {
  servers: ServerEntryConfig[];
  onAddServer: (s: Omit<ServerEntryConfig, 'id'>) => void;
  onRemoveServer: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onQuickPlayServer: (server: ServerEntryConfig) => void;
}

export function ServersTab({
  servers,
  onAddServer,
  onRemoveServer,
  onToggleFavorite,
  onQuickPlayServer,
}: ServersTabProps) {
  const [statuses, setStatuses] = useState<Record<string, ServerStatusResult>>({});
  const [pinging, setPinging] = useState<Record<string, boolean>>({});
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [prefVer, setPrefVer] = useState('1.21.4');
  const [prefLoader, setPrefLoader] = useState<LoaderKind>('fabric');

  const pingOne = async (srv: ServerEntryConfig) => {
    setPinging((p) => ({ ...p, [srv.id]: true }));
    try {
      const res = await fetch(
        buildApiUrl(`/api/minecraft/server-status?address=${encodeURIComponent(srv.address)}`),
      );
      if (res.ok) {
        const data = (await res.json()) as ServerStatusResult;
        setStatuses((p) => ({ ...p, [srv.id]: data }));
      }
    } catch {
      // ignore transient network errors
    } finally {
      setPinging((p) => ({ ...p, [srv.id]: false }));
    }
  };

  const pingAll = () => {
    for (const s of servers) {
      void pingOne(s);
    }
  };

  useEffect(() => {
    pingAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servers.length]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = address.trim();
    if (!addr) return;
    onAddServer({
      name: name.trim() || addr,
      address: addr,
      preferredVersion: prefVer.trim() || '26.4',
      preferredLoader: prefLoader,
      favorite: false,
      note: 'Custom server',
    });
    setName('');
    setAddress('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#F4F4F5] tracking-tight">
            Multiplayer Server Browser
          </h2>
          <p className="text-xs text-[#9298A5]">
            Live TCP Server List Ping (MOTD, latency, and real player counts). Never mocked when offline.
          </p>
        </div>
        <button
          type="button"
          onClick={pingAll}
          className="px-3.5 py-2 rounded-lg bg-[#20242D] hover:bg-[#272c37] border border-white/10 text-xs font-bold text-[#F4F4F5] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#ED4055]" />
          Refresh All Pings
        </button>
      </div>

      {/* Add Server Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl bg-[#15181F] border border-white/[0.08] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Server Name (e.g. My SMP)"
          className="rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-[#F4F4F5]"
        />
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Server IP / Domain (required)"
          required
          className="rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-[#F4F4F5] font-mono-num"
        />
        <input
          type="text"
          value={prefVer}
          onChange={(e) => setPrefVer(e.target.value)}
          placeholder="Version (e.g. 26.4)"
          className="rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-[#F4F4F5] font-mono-num"
        />
        <select
          value={prefLoader}
          onChange={(e) => setPrefLoader(e.target.value as LoaderKind)}
          className="rounded-lg bg-[#0C0E12] border border-white/10 px-3 py-2 text-[#F4F4F5] uppercase"
        >
          <option value="fabric">Fabric</option>
          <option value="vanilla">Vanilla</option>
          <option value="neoforge">NeoForge</option>
          <option value="forge">Forge</option>
          <option value="quilt">Quilt</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#ED4055] hover:bg-[#ff5268] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Server
        </button>
      </form>

      {/* Server List */}
      <div className="space-y-3">
        {servers.map((srv) => {
          const st = statuses[srv.id];
          const busy = pinging[srv.id];
          return (
            <div
              key={srv.id}
              className="rounded-xl bg-[#15181F] border border-white/[0.08] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                {st?.favicon ? (
                  <img
                    src={st.favicon}
                    alt=""
                    className="w-12 h-12 rounded-lg bg-[#0C0E12] border border-white/10 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-[#20242D] border border-white/10 flex items-center justify-center shrink-0">
                    <Server className="w-5 h-5 text-[#9298A5]" />
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm text-[#F4F4F5]">{srv.name}</h3>
                    <span className="font-mono-num text-[11px] text-[#9298A5]">
                      {srv.address}
                    </span>
                    <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#20242D] text-[#9298A5]">
                      {srv.preferredVersion} · {srv.preferredLoader}
                    </span>
                  </div>

                  {busy ? (
                    <p className="text-xs text-[#9298A5]">Pinging server...</p>
                  ) : st ? (
                    st.online ? (
                      <p className="text-xs text-[#9298A5] truncate">
                        {st.motd || srv.note}
                      </p>
                    ) : (
                      <p className="text-xs text-[#9298A5]">
                        Offline or unreachable ({st.error || 'timeout'})
                      </p>
                    )
                  ) : (
                    <p className="text-xs text-[#9298A5]">{srv.note}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {st?.online ? (
                  <div className="flex items-center gap-3 text-xs font-mono-num px-3 py-1.5 rounded-lg bg-[#0C0E12] border border-white/10">
                    <span className="text-[#22C55E] inline-flex items-center gap-1 font-bold">
                      <Activity className="w-3.5 h-3.5" />
                      {st.latencyMs ?? 0}ms
                    </span>
                    {st.playersOnline !== null && st.playersMax !== null && (
                      <span className="text-[#F4F4F5]">
                        {st.playersOnline.toLocaleString()} / {st.playersMax.toLocaleString()}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-[11px] font-mono-num px-2.5 py-1 rounded bg-[#0C0E12] border border-white/10 text-[#9298A5]">
                    {busy ? 'PINGING...' : 'NO PING'}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => void pingOne(srv)}
                  aria-label={`Refresh ${srv.name}`}
                  className="p-2 rounded-lg bg-[#20242D] border border-white/10 text-[#9298A5] hover:text-[#F4F4F5] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(srv.id)}
                  aria-label={`Favorite ${srv.name}`}
                  className={`p-2 rounded-lg bg-[#20242D] border border-white/10 cursor-pointer ${
                    srv.favorite ? 'text-[#F59E0B]' : 'text-[#9298A5]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${srv.favorite ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onQuickPlayServer(srv)}
                  className="px-3.5 py-2 rounded-lg bg-[#ED4055] hover:bg-[#ff5268] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Join
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveServer(srv.id)}
                  aria-label={`Remove ${srv.name}`}
                  className="p-2 rounded-lg bg-[#20242D] border border-white/10 text-[#9298A5] hover:text-[#ED4055] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
