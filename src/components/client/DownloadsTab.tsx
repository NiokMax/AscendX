import {
  CheckCircle2,
  Download,
  HardDrive,
  RotateCw,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  formatBytesMb,
  formatEtaSeconds,
  formatTransferSpeed,
  type DownloadTaskItem,
} from '../../utils/clientLogic';

interface DownloadsTabProps {
  tasks: DownloadTaskItem[];
  onCancelTask: (id: string) => void;
  onRetryTask: (id: string) => void;
  onClearCompleted: () => void;
  onDownloadWindowsInstaller: () => void;
  onExportProfile: () => void;
}

export function DownloadsTab({
  tasks,
  onCancelTask,
  onRetryTask,
  onClearCompleted,
  onDownloadWindowsInstaller,
  onExportProfile,
}: DownloadsTabProps) {
  const completedCount = tasks.filter((t) => t.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Desktop Installer Package Banner */}
      <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#ED4055]" />
            <h2 className="text-lg font-bold text-[#F4F4F5]">
              Windows Setup Wizard &amp; Transfer Queue
            </h2>
          </div>
          <p className="text-xs text-[#9298A5]">
            Clean 3-step silent Windows installer (Choose Folder, Progress, Finish) with Java 8 / 17 / 21 / 25 runtime management and Mojang 1.7.10 – 26.4 support.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onDownloadWindowsInstaller}
            className="px-4 py-2 rounded-lg bg-[#ED4055] hover:bg-[#ff5268] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Windows Installer (.zip)
          </button>
          <button
            type="button"
            onClick={onExportProfile}
            className="px-3.5 py-2 rounded-lg bg-[#20242D] hover:bg-[#2a2f3a] border border-white/10 text-xs font-bold text-[#F4F4F5] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#22C55E]" />
            Export Profile JSON
          </button>
        </div>
      </div>

      {/* Queue List */}
      <div className="rounded-xl bg-[#15181F] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#F4F4F5]">
            Active &amp; Recent Transfers ({tasks.length})
          </h3>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="text-xs text-[#9298A5] hover:text-[#F4F4F5] inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Completed
            </button>
          )}
        </div>

        {tasks.length === 0 ? (
          <div className="rounded-xl bg-[#0C0E12] border border-white/[0.06] p-8 text-center text-xs text-[#9298A5]">
            No active transfers. Trigger a Launch, Modrinth mod install, or Instance backup to inspect speed, progress, and ETA here.
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => {
              const pct =
                task.totalBytes > 0
                  ? Math.min(100, Math.round((task.receivedBytes / task.totalBytes) * 100))
                  : task.status === 'completed'
                    ? 100
                    : 0;
              const remBytes = Math.max(0, task.totalBytes - task.receivedBytes);

              return (
                <div
                  key={task.id}
                  className="rounded-xl bg-[#0C0E12] border border-white/[0.08] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-[#20242D] text-[10px] font-bold uppercase text-[#9298A5]">
                        {task.category}
                      </span>
                      <span className="text-xs font-bold text-[#F4F4F5] truncate">
                        {task.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] font-mono-num">
                      <span className="text-[#9298A5]">
                        {formatBytesMb(task.receivedBytes)} / {formatBytesMb(task.totalBytes)}
                      </span>
                      {task.status === 'active' && (
                        <>
                          <span className="text-[#22C55E]">
                            {formatTransferSpeed(task.speedBytesPerSec)}
                          </span>
                          <span className="text-[#9298A5]">
                            ETA {formatEtaSeconds(remBytes, task.speedBytesPerSec)}
                          </span>
                        </>
                      )}
                      {task.status === 'completed' && (
                        <span className="text-[#22C55E] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Done
                        </span>
                      )}
                      {task.status === 'cancelled' && (
                        <span className="text-[#9298A5]">Cancelled</span>
                      )}
                    </div>
                  </div>

                  <div className="h-1.5 rounded-full bg-[#20242D] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        task.status === 'completed'
                          ? 'bg-[#22C55E]'
                          : task.status === 'error' || task.status === 'cancelled'
                            ? 'bg-[#9298A5]'
                            : 'bg-[#ED4055]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#9298A5]">{task.detail}</span>
                    <div className="flex items-center gap-2">
                      {task.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onCancelTask(task.id)}
                          className="text-[#ED4055] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" />
                          Cancel
                        </button>
                      )}
                      {(task.status === 'cancelled' || task.status === 'error') && (
                        <button
                          type="button"
                          onClick={() => onRetryTask(task.id)}
                          className="text-[#F4F4F5] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" />
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
