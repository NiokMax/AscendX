import installBat from '../../client-rust/Install-AscendX-Windows.bat?raw';
import launchSilentVbs from '../../client-rust/installer/launch-silent.vbs?raw';
import installPs1 from '../../client-rust/installer/install-windows.ps1?raw';
import ascendXClientCs from '../../client-rust/client-win/AscendXClient.cs?raw';
import { buildZipArchive, type ZipInputFile } from './zipBuilder';

// Minimal user-facing Windows installer package — zero developer source clutter
const CLIENT_BUNDLE_ENTRIES: ZipInputFile[] = [
  { path: 'AscendX-Client/Setup AscendX.bat', content: installBat, executable: true },
  { path: 'AscendX-Client/setup-files/launch-silent.vbs', content: launchSilentVbs },
  { path: 'AscendX-Client/setup-files/install-windows.ps1', content: installPs1 },
  { path: 'AscendX-Client/setup-files/AscendXClient.cs', content: ascendXClientCs },
];

export function buildClientInstallerZipBytes(): Uint8Array {
  return buildZipArchive(CLIENT_BUNDLE_ENTRIES);
}

export function triggerClientInstallerDownload(): void {
  const bytes = buildClientInstallerZipBytes();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'AscendX-Client-Installer.zip';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export function triggerLinuxInstallerDownload(): void {
  const link = document.createElement('a');
  link.href = '/api/client/rust-bundle.tar.gz';
  link.download = 'ascendx-client-linux.tar.gz';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function resolvePublishedWindowsSetupExeUrl(): Promise<string | null> {
  try {
    const res = await fetch('https://api.github.com/repos/NiokMax/AscendX/releases?per_page=1', {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    const list = (await res.json()) as Array<{
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    }>;
    const assets = list[0]?.assets ?? [];
    const match = assets.find(
      (a) =>
        a.name === 'AscendX-Client-Setup-Windows-x64.exe' ||
        (a.name?.toLowerCase().endsWith('.exe') ?? false),
    );
    return match?.browser_download_url ?? null;
  } catch {
    return null;
  }
}
