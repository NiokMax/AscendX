import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  CURATED_MODRINTH_MODS,
  MINECRAFT_VERSIONS,
  computeGoalProgress,
  detectSlimModelFromAlpha,
  filterModrinthCatalog,
  formatBytesMb,
  formatDownloadCount,
  formatEtaSeconds,
  formatTransferSpeed,
  generateOfflineMinecraftUuid,
  inferJavaMajorForVersion,
  isValidMinecraftPngDimensions,
  isValidMinecraftUsername,
  redactSensitiveLogText,
  resolveEffectiveLoader,
  resolveEffectiveRenderer,
  supportedLoadersForVersion,
} from './clientLogic';

test('validates Minecraft IGN rules strictly', () => {
  assert.equal(isValidMinecraftUsername('SoraKitsune'), true);
  assert.equal(isValidMinecraftUsername('x_X_16char_name1'), true);
  assert.equal(isValidMinecraftUsername('ab'), false);
  assert.equal(isValidMinecraftUsername('waytoolongusername17'), false);
  assert.equal(isValidMinecraftUsername('bad name!'), false);
});

test('generates deterministic Minecraft offline v3 UUID matching Node MD5', () => {
  const name = 'Steve';
  const expectedRaw = createHash('md5').update(`OfflinePlayer:${name}`, 'utf8').digest();
  expectedRaw[6] = (expectedRaw[6] & 0x0f) | 0x30;
  expectedRaw[8] = (expectedRaw[8] & 0x3f) | 0x80;
  const hex = expectedRaw.toString('hex');
  const expected = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;

  assert.equal(generateOfflineMinecraftUuid(name), expected);
  assert.equal(generateOfflineMinecraftUuid('  Steve  '), expected);
  assert.notEqual(generateOfflineMinecraftUuid('Alex'), expected);
});

test('infers required Java major across all Minecraft eras up to 26.4', () => {
  assert.equal(inferJavaMajorForVersion('26.4'), 25);
  assert.equal(inferJavaMajorForVersion('26.4.1-rc-4'), 25);
  assert.equal(inferJavaMajorForVersion('1.21.11'), 21);
  assert.equal(inferJavaMajorForVersion('1.20.6'), 21);
  assert.equal(inferJavaMajorForVersion('1.20.4'), 17);
  assert.equal(inferJavaMajorForVersion('1.16.5'), 8);
  assert.equal(inferJavaMajorForVersion('1.8.9'), 8);
});

test('resolves VulkanMod vs Zink Bridge vs OpenGL across Minecraft versions', () => {
  const latest264 = resolveEffectiveRenderer('26.4', 'vulkan');
  assert.equal(latest264.activeBackend, 'vulkan');
  assert.match(latest264.modeLabel, /VulkanMod Native/);

  const modern = resolveEffectiveRenderer('1.21.11', 'vulkan');
  assert.equal(modern.activeBackend, 'vulkan');
  assert.match(modern.modeLabel, /VulkanMod Native/);

  const legacy = resolveEffectiveRenderer('1.8.9', 'vulkan');
  assert.equal(legacy.activeBackend, 'vulkan');
  assert.match(legacy.modeLabel, /Zink Bridge/);

  const gl = resolveEffectiveRenderer('1.21.4', 'opengl');
  assert.equal(gl.activeBackend, 'opengl');
  assert.match(gl.modeLabel, /OpenGL/);
});

test('resolves supported mod loaders safely when switching versions', () => {
  assert.equal(resolveEffectiveLoader('26.4', 'fabric'), 'fabric');
  assert.equal(resolveEffectiveLoader('1.21.11', 'fabric'), 'fabric');
  assert.equal(resolveEffectiveLoader('1.8.9', 'fabric'), 'forge');
  assert.deepEqual(supportedLoadersForVersion('1.8.9'), ['forge', 'vanilla']);
  assert.equal(MINECRAFT_VERSIONS.some((v) => v.id === '26.4'), true);
  assert.equal(MINECRAFT_VERSIONS.some((v) => v.id === '1.21.11'), true);
});

test('filters Modrinth catalog by query, version, loader, and category', () => {
  const vulkanHits = filterModrinthCatalog(CURATED_MODRINTH_MODS, {
    query: 'vulkan',
    versionId: '1.21.11',
    loader: 'fabric',
  });
  assert.equal(vulkanHits.some((m) => m.slug === 'vulkanmod'), true);

  const legacyHits = filterModrinthCatalog(CURATED_MODRINTH_MODS, {
    versionId: '1.8.9',
    loader: 'forge',
  });
  assert.equal(legacyHits.some((m) => m.slug === 'replaymod'), true);
  assert.equal(legacyHits.some((m) => m.slug === 'vulkanmod'), false);
});

test('computes Creator Mode goal progress, download formatting, PNG validation, and log redaction', () => {
  assert.deepEqual(computeGoalProgress(82, 100), { pct: 82, remaining: 18, reached: false });
  assert.deepEqual(computeGoalProgress(115, 100), { pct: 100, remaining: 0, reached: true });
  assert.equal(formatDownloadCount(6480000), '6.5M');
  assert.equal(formatDownloadCount(12500), '13K');
  assert.equal(formatBytesMb(10 * 1024 * 1024), '10.0 MB');
  assert.equal(formatTransferSpeed(5.5 * 1024 * 1024), '5.5 MB/s');
  assert.equal(formatEtaSeconds(25 * 1024 * 1024, 5 * 1024 * 1024), '5s');
  assert.equal(isValidMinecraftPngDimensions(64, 64), true);
  assert.equal(isValidMinecraftPngDimensions(64, 32), true);
  assert.equal(isValidMinecraftPngDimensions(128, 128), false);

  const rgbaSlim = new Uint8ClampedArray(64 * 64 * 4);
  assert.equal(detectSlimModelFromAlpha(rgbaSlim, 64, 64), 'slim');
  rgbaSlim[(22 * 64 + 54) * 4 + 3] = 255;
  assert.equal(detectSlimModelFromAlpha(rgbaSlim, 64, 64), 'classic');

  const rawLog = 'java -jar mc.jar --username Notch --accessToken eyJhbGciOiJIUzI1NiJ9.secret.tok --userType msa';
  const redacted = redactSensitiveLogText(rawLog);
  assert.equal(redacted.includes('secret'), false);
  assert.match(redacted, /--accessToken \[REDACTED\]/);
});
