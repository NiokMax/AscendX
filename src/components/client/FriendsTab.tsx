import { MessageSquare, Radio, ShieldCheck, Users } from 'lucide-react';
import type { ClientSettingsState, LoaderKind, MinecraftAccount } from '../../utils/clientLogic';

interface FriendsTabProps {
  account: MinecraftAccount;
  selectedVersion: string;
  selectedLoader: LoaderKind;
  settings: ClientSettingsState;
  onUpdateSettings: (patch: Partial<ClientSettingsState>) => void;
}

export function FriendsTab({
  account,
  selectedVersion,
  selectedLoader,
  settings,
  onUpdateSettings,
}: FriendsTabProps) {
  const detailsText = settings.discordShowVersion
    ? `Playing Minecraft ${selectedVersion} (${selectedLoader.toUpperCase()})`
    : 'In AscendX Client Launcher';
  const stateText = `Player: ${account.username}${settings.discordShowServer ? ' · Ready for Multiplayer' : ''}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Honest Social / Friends Empty State */}
      <div className="lg:col-span-7 rounded-xl bg-[#15181F] border border-white/[0.08] p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#F4F4F5]">Friends &amp; Co-Op Status</h2>
            <p className="text-xs text-[#9298A5]">
              Social presence &amp; shared lobby discovery for AscendX Client.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded bg-[#20242D] text-[10px] font-bold uppercase text-[#9298A5]">
            Relay Offline
          </span>
        </div>

        <div className="rounded-xl bg-[#0C0E12] border border-white/[0.07] p-8 text-center space-y-3">
          <Users className="w-9 h-9 text-[#9298A5] mx-auto" />
          <h3 className="text-sm font-bold text-[#F4F4F5]">No Friends Relay Connected</h3>
          <p className="text-xs text-[#9298A5] max-w-md mx-auto leading-relaxed">
            AscendX never fabricates fake online friends or simulated game invites. Friend lists and party invites appear here once connected to a real AscendX / Essential social backend session.
          </p>
          <div className="inline-flex items-center gap-2 rounded-lg bg-[#15181F] border border-white/10 px-3 py-2 text-[11px] text-[#9298A5]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
            Use the Servers tab for live TCP server status and direct multiplayer joining.
          </div>
        </div>
      </div>

      {/* Right: Real Discord Rich Presence Configuration */}
      <div className="lg:col-span-5 rounded-xl bg-[#15181F] border border-white/[0.08] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#ED4055]" />
            <h3 className="text-sm font-bold text-[#F4F4F5]">Discord Rich Presence</h3>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.discordRpc}
            onClick={() => onUpdateSettings({ discordRpc: !settings.discordRpc })}
            className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer flex items-center ${
              settings.discordRpc ? 'bg-[#ED4055] justify-end' : 'bg-[#20242D] justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white block" />
          </button>
        </div>

        <p className="text-xs text-[#9298A5]">
          The Windows desktop launcher connects directly to your local Discord desktop IPC pipe (`discord-ipc-0..5`) whenever Discord is running.
        </p>

        {/* Live Discord Activity Card Preview */}
        <div className="rounded-xl bg-[#0C0E12] border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#9298A5]">
            <span>Playing a Game</span>
            <span className={settings.discordRpc ? 'text-[#22C55E]' : 'text-[#9298A5]'}>
              {settings.discordRpc ? 'IPC Enabled' : 'Disabled'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#ED4055] flex items-center justify-center font-display text-xl text-white shrink-0">
              AX
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#F4F4F5]">AscendX Client</p>
              <p className="text-[11px] text-[#9298A5] truncate">{detailsText}</p>
              <p className="text-[11px] text-[#9298A5] truncate">{stateText}</p>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-1 text-xs">
          <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/[0.07] px-3 py-2 cursor-pointer">
            <span className="text-[#F4F4F5]">Show Minecraft Version &amp; Loader</span>
            <input
              type="checkbox"
              checked={settings.discordShowVersion}
              onChange={(e) => onUpdateSettings({ discordShowVersion: e.target.checked })}
              className="accent-[#ED4055]"
            />
          </label>
          <label className="flex items-center justify-between rounded-lg bg-[#0C0E12] border border-white/[0.07] px-3 py-2 cursor-pointer">
            <span className="text-[#F4F4F5]">Show Multiplayer Activity State</span>
            <input
              type="checkbox"
              checked={settings.discordShowServer}
              onChange={(e) => onUpdateSettings({ discordShowServer: e.target.checked })}
              className="accent-[#ED4055]"
            />
          </label>
        </div>

        <div className="rounded-lg bg-[#0C0E12] border border-white/[0.07] p-3 flex items-center gap-2 text-[11px] text-[#9298A5]">
          <MessageSquare className="w-3.5 h-3.5 text-[#ED4055] shrink-0" />
          <span>Browser web apps cannot open local Windows named pipes; this syncs into exported `ascendx-profile.json` for the desktop launcher.</span>
        </div>
      </div>
    </div>
  );
}
