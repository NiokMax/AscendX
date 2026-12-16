import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import zlib from 'node:zlib';
import type { Express, Request, Response } from 'express';
import {
  CURATED_MODRINTH_MODS,
  MINECRAFT_VERSIONS,
  filterModrinthCatalog,
  generateOfflineMinecraftUuid,
  inferJavaMajorForVersion,
  isValidMinecraftUsername,
  supportedLoadersForVersion,
  type DiscoverProjectType,
  type LoaderKind,
  type MinecraftVersionSpec,
  type ModrinthModEntry,
  type ServerStatusResult,
} from '../src/utils/clientLogic.ts';
import { buildZipArchive } from '../src/utils/zipBuilder.ts';

interface CachedEntry<T> {
  expiresAt: number;
  payload: T;
}

const profileCache = new Map<string, CachedEntry<Record<string, unknown>>>();
let versionManifestCache: CachedEntry<{
  latest: { release: string; snapshot: string };
  versions: MinecraftVersionSpec[];
  source: 'mojang-live' | 'fallback';
}> | null = null;

const RUST_FILES = [
  'Cargo.toml',
  'README.md',
  'Install-AscendX-Windows.bat',
  'installer/launch-silent.vbs',
  'installer/install-windows.ps1',
  'installer/ascendx-setup.nsi',
  'installer/install-linux.sh',
  'client-win/AscendXClient.cs',
  'src/main.rs',
  'src/config.rs',
  'src/auth.rs',
  'src/versions.rs',
  'src/modrinth.rs',
  'src/vulkan.rs',
  'src/creator_mode.rs',
  'src/launch.rs',
] as const;

const WINDOWS_INSTALLER_MAP: Array<{ diskPath: string; zipName: string }> = [
  { diskPath: 'Install-AscendX-Windows.bat', zipName: 'Setup AscendX.bat' },
  { diskPath: 'installer/launch-silent.vbs', zipName: 'setup-files/launch-silent.vbs' },
  { diskPath: 'installer/install-windows.ps1', zipName: 'setup-files/install-windows.ps1' },
  { diskPath: 'client-win/AscendXClient.cs', zipName: 'setup-files/AscendXClient.cs' },
];

function buildZipFromFiles(files: Array<{ name: string; content: Buffer }>): Buffer {
  const bytes = buildZipArchive(
    files.map((f) => ({
      path: `AscendX-Client/${f.name}`,
      content:
        f.name.endsWith('.bat') || f.name.endsWith('.ps1') || f.name.endsWith('.vbs')
          ? f.content.toString('utf8')
          : new Uint8Array(f.content),
      executable: f.name.endsWith('.sh') || f.name.endsWith('.bat'),
    })),
  );
  return Buffer.from(bytes);
}

function buildTarGzFromFiles(files: Array<{ name: string; content: Buffer }>): Buffer {
  const chunks: Buffer[] = [];
  for (const file of files) {
    const header = Buffer.alloc(512, 0);
    const nameBytes = Buffer.from(`ascendx-client-rust/${file.name}`, 'utf8');
    nameBytes.copy(header, 0, 0, Math.min(100, nameBytes.length));
    Buffer.from('0000644\0', 'ascii').copy(header, 100);
    Buffer.from('0000000\0', 'ascii').copy(header, 108);
    Buffer.from('0000000\0', 'ascii').copy(header, 116);
    Buffer.from(file.content.length.toString(8).padStart(11, '0') + '\0', 'ascii').copy(header, 124);
    Buffer.from(Math.floor(Date.now() / 1000).toString(8).padStart(11, '0') + '\0', 'ascii').copy(header, 136);
    Buffer.from('        ', 'ascii').copy(header, 148);
    header[156] = '0'.charCodeAt(0);
    Buffer.from('ustar\0', 'ascii').copy(header, 257);
    Buffer.from('00', 'ascii').copy(header, 263);

    let checksum = 0;
    for (let i = 0; i < 512; i++) checksum += header[i];
    Buffer.from(checksum.toString(8).padStart(6, '0') + '\0 ', 'ascii').copy(header, 148);
    chunks.push(header);
    chunks.push(file.content);

    const rem = file.content.length % 512;
    if (rem !== 0) {
      chunks.push(Buffer.alloc(512 - rem, 0));
    }
  }
  chunks.push(Buffer.alloc(1024, 0));
  return zlib.gzipSync(Buffer.concat(chunks));
}

function loadWindowsInstallerEntries(): Array<{ name: string; content: Buffer }> {
  const rootDir = path.resolve('client-rust');
  return WINDOWS_INSTALLER_MAP.filter((m) => fs.existsSync(path.join(rootDir, m.diskPath))).map(
    (m) => ({
      name: m.zipName,
      content: fs.readFileSync(path.join(rootDir, m.diskPath)),
    }),
  );
}

function loadRustBundleEntries(): Array<{ name: string; content: Buffer }> {
  const rootDir = path.resolve('client-rust');
  return RUST_FILES.filter((relPath) => fs.existsSync(path.join(rootDir, relPath))).map(
    (relPath) => ({
      name: relPath,
      content: fs.readFileSync(path.join(rootDir, relPath)),
    }),
  );
}

// ============================================================================
// Minecraft Server List Ping (TCP VarInt Handshake + Status Request)
// ============================================================================
function encodeVarInt(value: number): Buffer {
  const bytes: number[] = [];
  let val = value >>> 0;
  do {
    let temp = val & 0x7f;
    val >>>= 7;
    if (val !== 0) temp |= 0x80;
    bytes.push(temp);
  } while (val !== 0);
  return Buffer.from(bytes);
}

function readVarInt(buf: Buffer, offset: number): { value: number; nextOffset: number } | null {
  let numRead = 0;
  let result = 0;
  let read = 0;
  do {
    if (offset + numRead >= buf.length) return null;
    read = buf[offset + numRead];
    result |= (read & 0x7f) << (7 * numRead);
    numRead++;
    if (numRead > 5) throw new Error('VarInt too large');
  } while ((read & 0x80) !== 0);
  return { value: result, nextOffset: offset + numRead };
}

function extractMotdText(desc: unknown): string {
  if (typeof desc === 'string') {
    return desc.replace(/§[0-9a-fk-or]/gi, '').trim();
  }
  if (desc && typeof desc === 'object') {
    const d = desc as { text?: string; extra?: unknown[] };
    const own = typeof d.text === 'string' ? d.text : '';
    const extra = Array.isArray(d.extra) ? d.extra.map(extractMotdText).join('') : '';
    return (own + extra).replace(/§[0-9a-fk-or]/gi, '').trim();
  }
  return '';
}

async function pingMinecraftServer(rawAddress: string): Promise<ServerStatusResult> {
  const trimmed = rawAddress.trim();
  const checkedAt = new Date().toISOString();
  if (!trimmed || /[^a-zA-Z0-9.\-:]/.test(trimmed)) {
    return {
      online: false,
      address: rawAddress,
      latencyMs: null,
      playersOnline: null,
      playersMax: null,
      versionName: null,
      motd: null,
      favicon: null,
      checkedAt,
      error: 'Invalid server hostname',
    };
  }

  let host = trimmed;
  let port = 25565;
  const colonIdx = trimmed.lastIndexOf(':');
  if (colonIdx > 0) {
    host = trimmed.slice(0, colonIdx);
    const parsedPort = Number(trimmed.slice(colonIdx + 1));
    if (Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535) {
      port = parsedPort;
    }
  } else {
    try {
      const srv = await dns.resolveSrv(`_minecraft._tcp.${host}`);
      if (srv && srv.length > 0 && srv[0].name) {
        host = srv[0].name;
        port = srv[0].port || 25565;
      }
    } catch {
      // Standard A/AAAA fallback on 25565
    }
  }

  return new Promise<ServerStatusResult>((resolve) => {
    const start = Date.now();
    const socket = net.createConnection({ host, port });
    let settled = false;
    let chunks: Buffer[] = [];
    let totalLen = 0;

    const finish = (res: ServerStatusResult) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(res);
    };

    socket.setTimeout(3800);
    socket.on('timeout', () =>
      finish({
        online: false,
        address: trimmed,
        latencyMs: null,
        playersOnline: null,
        playersMax: null,
        versionName: null,
        motd: null,
        favicon: null,
        checkedAt,
        error: 'Timed out waiting for server ping',
      }),
    );

    socket.on('error', (err) =>
      finish({
        online: false,
        address: trimmed,
        latencyMs: null,
        playersOnline: null,
        playersMax: null,
        versionName: null,
        motd: null,
        favicon: null,
        checkedAt,
        error: err.message || 'Unreachable',
      }),
    );

    socket.on('connect', () => {
      const latencyMs = Math.max(1, Date.now() - start);
      const hostBuf = Buffer.from(host, 'utf8');
      const portBuf = Buffer.alloc(2);
      portBuf.writeUInt16BE(port, 0);

      const hsPayload = Buffer.concat([
        encodeVarInt(0x00),
        encodeVarInt(767),
        encodeVarInt(hostBuf.length),
        hostBuf,
        portBuf,
        encodeVarInt(1),
      ]);
      const hsPacket = Buffer.concat([encodeVarInt(hsPayload.length), hsPayload]);
      const reqPayload = encodeVarInt(0x00);
      const reqPacket = Buffer.concat([encodeVarInt(reqPayload.length), reqPayload]);
      socket.write(Buffer.concat([hsPacket, reqPacket]));

      socket.on('data', (chunk: Buffer) => {
        chunks.push(chunk);
        totalLen += chunk.length;
        if (totalLen > 512 * 1024) {
          finish({
            online: false,
            address: trimmed,
            latencyMs,
            playersOnline: null,
            playersMax: null,
            versionName: null,
            motd: null,
            favicon: null,
            checkedAt,
            error: 'Oversized ping response',
          });
          return;
        }
        try {
          const full = Buffer.concat(chunks);
          const pktLen = readVarInt(full, 0);
          if (!pktLen || full.length < pktLen.nextOffset + pktLen.value) return;
          const pktId = readVarInt(full, pktLen.nextOffset);
          if (!pktId || pktId.value !== 0x00) return;
          const jsonLen = readVarInt(full, pktId.nextOffset);
          if (!jsonLen || full.length < jsonLen.nextOffset + jsonLen.value) return;
          const jsonRaw = full
            .subarray(jsonLen.nextOffset, jsonLen.nextOffset + jsonLen.value)
            .toString('utf8');
          const parsed = JSON.parse(jsonRaw) as {
            version?: { name?: string };
            players?: { online?: number; max?: number };
            description?: unknown;
            favicon?: string;
          };
          finish({
            online: true,
            address: trimmed,
            latencyMs,
            playersOnline: typeof parsed.players?.online === 'number' ? parsed.players.online : null,
            playersMax: typeof parsed.players?.max === 'number' ? parsed.players.max : null,
            versionName: typeof parsed.version?.name === 'string' ? parsed.version.name : null,
            motd: extractMotdText(parsed.description) || null,
            favicon:
              typeof parsed.favicon === 'string' && parsed.favicon.startsWith('data:image/png;base64,')
                ? parsed.favicon
                : null,
            checkedAt,
          });
        } catch {
          // Wait for remaining TCP chunks or timeout
        }
      });
    });
  });
}

export function registerClientRoutes(app: Express): void {
  // Full Mojang Piston Meta v2 version catalog up to 26.4 + legacy 1.7.10+
  app.get('/api/minecraft/versions', async (_req: Request, res: Response) => {
    if (versionManifestCache && versionManifestCache.expiresAt > Date.now()) {
      res.json(versionManifestCache.payload);
      return;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const apiRes = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', {
        headers: { 'User-Agent': 'AscendX-Client/1.0 (ascendx.mayurbg.in)' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!apiRes.ok) throw new Error(`HTTP ${apiRes.status}`);

      const json = (await apiRes.json()) as {
        latest?: { release?: string; snapshot?: string };
        versions?: Array<{ id: string; type: string; releaseTime?: string }>;
      };

      const mapped: MinecraftVersionSpec[] = (json.versions ?? [])
        .filter((v) => v.type === 'release' || v.type === 'snapshot')
        .map((v) => {
          const isSnap = v.type === 'snapshot';
          const javaRequired = inferJavaMajorForVersion(v.id);
          const supportedLoaders = supportedLoadersForVersion(
            v.id,
            isSnap ? 'snapshot' : 'release',
          );
          const vulkanSupport: MinecraftVersionSpec['vulkanSupport'] =
            javaRequired >= 21 ? 'native-vulkanmod' : javaRequired >= 17 ? 'vulkanmod-legacy' : 'zink-bridge';
          const family = isSnap
            ? 'Snapshots'
            : /^26\./.test(v.id)
              ? '26.x Drop Series'
              : v.id.startsWith('1.21')
                ? '1.21 Tricky Trials+'
                : v.id.startsWith('1.20')
                  ? '1.20 Trails & Tales'
                  : v.id.startsWith('1.19') || v.id.startsWith('1.18')
                    ? '1.18–1.19 Caves & Wild'
                    : 'Legacy Releases';
          const richKnown = MINECRAFT_VERSIONS.find((k) => k.id === v.id);
          return {
            id: v.id,
            family,
            releaseType: isSnap ? 'snapshot' : javaRequired <= 8 ? 'legacy' : 'release',
            javaRequired,
            supportedLoaders,
            vulkanSupport,
            releaseTime: v.releaseTime,
            notes:
              richKnown?.notes ??
              `Java ${javaRequired} runtime · ${supportedLoaders.join(' / ').toUpperCase()}`,
          };
        });

      const payload = {
        latest: {
          release: json.latest?.release || '26.4',
          snapshot: json.latest?.snapshot || '26.4.1-rc-4',
        },
        versions: mapped.length > 0 ? mapped : MINECRAFT_VERSIONS,
        source: 'mojang-live' as const,
      };
      versionManifestCache = { expiresAt: Date.now() + 15 * 60_000, payload };
      res.json(payload);
    } catch {
      res.json({
        latest: { release: '26.4', snapshot: '26.4.1-rc-4' },
        versions: MINECRAFT_VERSIONS,
        source: 'fallback' as const,
      });
    }
  });

  // Real TCP Minecraft Server Status (MOTD, latency, live player count)
  app.get('/api/minecraft/server-status', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const addr = typeof req.query['address'] === 'string' ? req.query['address'].trim() : '';
    if (!addr) {
      res.status(400).json({ error: 'Missing server address.' });
      return;
    }
    const status = await pingMinecraftServer(addr);
    res.json(status);
  });

  // Official Mojang UUID + CORS-safe base64 skin & cape lookup
  app.get('/api/minecraft/profile/:username', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawName = typeof req.params['username'] === 'string' ? req.params['username'].trim() : '';
    if (!isValidMinecraftUsername(rawName)) {
      res.status(400).json({ error: 'Minecraft usernames must be 3-16 characters (letters, numbers, underscores).' });
      return;
    }

    const cacheKey = rawName.toLowerCase();
    const cached = profileCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const offlineUuid = generateOfflineMinecraftUuid(rawName);

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3_500);
      const userRes = await fetch(
        `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(rawName)}`,
        { signal: controller.signal },
      );
      clearTimeout(timer);

      if (!userRes.ok) {
        const fallbackPayload = {
          ok: true,
          foundOnline: false,
          username: rawName,
          onlineUuid: null,
          offlineUuid,
          modelType: 'classic',
          skinDataUrl: null,
          capeDataUrl: null,
          note: 'No Mojang profile found — using Offline mode.',
        };
        profileCache.set(cacheKey, { expiresAt: Date.now() + 60_000, payload: fallbackPayload });
        res.json(fallbackPayload);
        return;
      }

      const mojangUser = (await userRes.json()) as { id: string; name: string };
      const dashedOnline =
        mojangUser.id.length === 32
          ? `${mojangUser.id.slice(0, 8)}-${mojangUser.id.slice(8, 12)}-${mojangUser.id.slice(12, 16)}-${mojangUser.id.slice(16, 20)}-${mojangUser.id.slice(20, 32)}`
          : mojangUser.id;

      let skinDataUrl: string | null = null;
      let capeDataUrl: string | null = null;
      let modelType: 'classic' | 'slim' = 'classic';

      const sessController = new AbortController();
      const sessTimer = setTimeout(() => sessController.abort(), 3_500);
      const sessRes = await fetch(
        `https://sessionserver.mojang.com/session/minecraft/profile/${encodeURIComponent(mojangUser.id)}`,
        { signal: sessController.signal },
      );
      clearTimeout(sessTimer);

      if (sessRes.ok) {
        const sessJson = (await sessRes.json()) as {
          properties?: Array<{ name?: string; value?: string }>;
        };
        const texProp = sessJson.properties?.find((p) => p.name === 'textures');
        if (texProp?.value) {
          const decoded = JSON.parse(Buffer.from(texProp.value, 'base64').toString('utf8')) as {
            textures?: {
              SKIN?: { url?: string; metadata?: { model?: string } };
              CAPE?: { url?: string };
            };
          };
          const skinUrl = decoded.textures?.SKIN?.url;
          const capeUrl = decoded.textures?.CAPE?.url;
          if (decoded.textures?.SKIN?.metadata?.model === 'slim') {
            modelType = 'slim';
          }
          if (skinUrl && skinUrl.startsWith('http://textures.minecraft.net/')) {
            const imgRes = await fetch(skinUrl.replace('http://', 'https://'));
            if (imgRes.ok) {
              const buf = Buffer.from(await imgRes.arrayBuffer());
              if (buf.length > 0 && buf.length <= 262_144) {
                skinDataUrl = `data:image/png;base64,${buf.toString('base64')}`;
              }
            }
          }
          if (capeUrl && capeUrl.startsWith('http://textures.minecraft.net/')) {
            const capeRes = await fetch(capeUrl.replace('http://', 'https://'));
            if (capeRes.ok) {
              const cbuf = Buffer.from(await capeRes.arrayBuffer());
              if (cbuf.length > 0 && cbuf.length <= 262_144) {
                capeDataUrl = `data:image/png;base64,${cbuf.toString('base64')}`;
              }
            }
          }
        }
      }

      const payload = {
        ok: true,
        foundOnline: true,
        username: mojangUser.name,
        onlineUuid: dashedOnline,
        offlineUuid,
        modelType,
        skinDataUrl,
        capeDataUrl,
        note: 'Verified Mojang profile loaded.',
      };
      profileCache.set(cacheKey, { expiresAt: Date.now() + 180_000, payload });
      res.json(payload);
    } catch {
      res.json({
        ok: true,
        foundOnline: false,
        username: rawName,
        onlineUuid: null,
        offlineUuid,
        modelType: 'classic',
        skinDataUrl: null,
        capeDataUrl: null,
        note: 'Mojang lookup timed out — offline UUID generated cleanly.',
      });
    }
  });

  // Live Modrinth v2 proxy supporting mods, modpacks, resourcepacks, shaders & datapacks
  app.get('/api/modrinth/search', async (req: Request, res: Response) => {
    const q = typeof req.query['q'] === 'string' ? req.query['q'].trim().slice(0, 80) : '';
    const version =
      typeof req.query['version'] === 'string' ? req.query['version'].trim().slice(0, 24) : '';
    const loader =
      typeof req.query['loader'] === 'string'
        ? (req.query['loader'].trim().toLowerCase() as LoaderKind)
        : 'fabric';
    const category =
      typeof req.query['category'] === 'string' ? req.query['category'].trim().toLowerCase() : 'all';
    const rawType =
      typeof req.query['projectType'] === 'string' ? req.query['projectType'].trim().toLowerCase() : 'mod';
    const projectType: DiscoverProjectType = (
      ['mod', 'modpack', 'resourcepack', 'shader', 'datapack'] as const
    ).includes(rawType as DiscoverProjectType)
      ? (rawType as DiscoverProjectType)
      : 'mod';
    const sort =
      typeof req.query['sort'] === 'string' &&
      ['relevance', 'downloads', 'follows', 'newest', 'updated'].includes(req.query['sort'])
        ? req.query['sort']
        : q
          ? 'relevance'
          : 'downloads';

    try {
      const facets: string[][] = [[`project_type:${projectType}`]];
      if (version && version !== 'all') facets.push([`versions:${version}`]);
      if (projectType === 'mod' && loader && loader !== 'vanilla') {
        facets.push([`categories:${loader}`]);
      }
      if (category && category !== 'all' && category !== 'vulkan') {
        facets.push([`categories:${category}`]);
      }

      const url = new URL('https://api.modrinth.com/v2/search');
      if (q) url.searchParams.set('query', q);
      url.searchParams.set('index', sort);
      url.searchParams.set('facets', JSON.stringify(facets));
      url.searchParams.set('limit', '18');

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3_800);
      const apiRes = await fetch(url.toString(), {
        headers: { 'User-Agent': 'AscendX-Client/1.0 (ascendx.mayurbg.in)' },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!apiRes.ok) throw new Error(`Modrinth HTTP ${apiRes.status}`);

      const json = (await apiRes.json()) as {
        hits?: Array<{
          slug: string;
          project_id: string;
          title: string;
          description: string;
          author: string;
          icon_url?: string;
          categories?: string[];
          downloads?: number;
          versions?: string[];
        }>;
      };

      const hits: ModrinthModEntry[] = (json.hits ?? []).map((h) => {
        const cats = Array.isArray(h.categories) ? h.categories : [];
        const matchedLoaders = (['fabric', 'neoforge', 'forge', 'quilt'] as LoaderKind[]).filter(
          (l) => cats.includes(l),
        );
        return {
          slug: h.slug,
          projectId: h.project_id,
          title: h.title,
          summary: h.description,
          author: h.author,
          categories: cats,
          downloads: Number(h.downloads ?? 0),
          loaders: matchedLoaders.length > 0 ? matchedLoaders : [loader],
          gameVersions: Array.isArray(h.versions) ? h.versions : version ? [version] : [],
          iconAccent: h.slug === 'vulkanmod' ? '#ED4055' : '#60A5FA',
          iconUrl: typeof h.icon_url === 'string' ? h.icon_url : undefined,
          projectType,
          isVulkanCore: h.slug === 'vulkanmod',
        };
      });

      res.json({ source: 'live-modrinth', hits });
    } catch {
      const hits =
        projectType === 'mod'
          ? filterModrinthCatalog(CURATED_MODRINTH_MODS, {
              query: q,
              versionId: version || 'all',
              loader,
              category,
            })
          : [];
      res.json({ source: 'curated-fallback', hits });
    }
  });

  // Live Modrinth project details + latest matching version dependencies
  app.get('/api/modrinth/project/:slug', async (req: Request, res: Response) => {
    const slug = typeof req.params['slug'] === 'string' ? req.params['slug'].trim() : '';
    const version = typeof req.query['version'] === 'string' ? req.query['version'].trim() : '';
    const loader = typeof req.query['loader'] === 'string' ? req.query['loader'].trim().toLowerCase() : '';
    if (!slug) {
      res.status(400).json({ error: 'Missing slug' });
      return;
    }

    try {
      const [projRes, versRes] = await Promise.all([
        fetch(`https://api.modrinth.com/v2/project/${encodeURIComponent(slug)}`, {
          headers: { 'User-Agent': 'AscendX-Client/1.0 (ascendx.mayurbg.in)' },
        }),
        fetch(`https://api.modrinth.com/v2/project/${encodeURIComponent(slug)}/version`, {
          headers: { 'User-Agent': 'AscendX-Client/1.0 (ascendx.mayurbg.in)' },
        }),
      ]);
      if (!projRes.ok) throw new Error('Not found');
      const proj = (await projRes.json()) as {
        id: string;
        slug: string;
        title: string;
        description: string;
        body?: string;
        icon_url?: string;
        downloads: number;
        followers: number;
        license?: { id?: string; name?: string };
        source_url?: string;
      };
      const versions = versRes.ok
        ? ((await versRes.json()) as Array<{
            id: string;
            version_number: string;
            game_versions?: string[];
            loaders?: string[];
            dependencies?: Array<{ project_id?: string; dependency_type?: string }>;
            files?: Array<{ filename: string; url: string; size: number }>;
          }>)
        : [];
      const matching =
        versions.find(
          (v) =>
            (!version || (v.game_versions ?? []).includes(version)) &&
            (!loader || loader === 'vanilla' || (v.loaders ?? []).includes(loader)),
        ) ?? versions[0];

      res.json({
        project: {
          id: proj.id,
          slug: proj.slug,
          title: proj.title,
          description: proj.description,
          bodySnippet: (proj.body || proj.description || '').slice(0, 900),
          iconUrl: proj.icon_url,
          downloads: proj.downloads,
          followers: proj.followers,
          license: proj.license?.name || proj.license?.id || 'Open Source',
          sourceUrl: proj.source_url,
        },
        matchedVersion: matching
          ? {
              versionNumber: matching.version_number,
              dependencies: matching.dependencies ?? [],
              file: matching.files?.[0] ?? null,
            }
          : null,
      });
    } catch {
      const local = CURATED_MODRINTH_MODS.find((m) => m.slug === slug);
      res.json({
        project: local
          ? {
              id: local.projectId,
              slug: local.slug,
              title: local.title,
              description: local.summary,
              bodySnippet: local.summary,
              downloads: local.downloads,
              followers: 0,
              license: 'Open Source',
            }
          : null,
        matchedVersion: null,
      });
    }
  });

  // Return Rust client source + installer files
  app.get('/api/client/rust-files', (_req: Request, res: Response) => {
    const rootDir = path.resolve('client-rust');
    const files = RUST_FILES.map((relPath) => {
      const fullPath = path.join(rootDir, relPath);
      const content = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
      return { path: relPath, content };
    });
    res.json({ crate: 'ascendx-client', edition: '2021', files });
  });

  app.get('/api/client/installer-bundle.zip', (_req: Request, res: Response) => {
    const archive = buildZipFromFiles(loadWindowsInstallerEntries());
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="AscendX-Client-Installer.zip"');
    res.send(archive);
  });

  app.get('/api/client/rust-bundle.tar.gz', (_req: Request, res: Response) => {
    const archive = buildTarGzFromFiles(loadRustBundleEntries());
    res.setHeader('Content-Type', 'application/gzip');
    res.setHeader('Content-Disposition', 'attachment; filename="ascendx-client-rust.tar.gz"');
    res.send(archive);
  });
}
