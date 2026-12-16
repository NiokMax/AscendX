import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildZipArchive, crc32Bytes } from './zipBuilder';

test('crc32Bytes matches standard IEEE 802.3 CRC-32 check value', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(crc32Bytes(bytes), 0xcbf43926);
});

test('buildZipArchive produces a valid PKZIP archive accepted by unzip -t and CRLF-normalizes .bat files', () => {
  const zipBytes = buildZipArchive([
    {
      path: 'AscendX-Client/Install-AscendX-Windows.bat',
      content: '@echo off\necho AscendX\n',
      executable: true,
    },
    {
      path: 'AscendX-Client/Cargo.toml',
      content: '[package]\nname = "ascendx-client"\n',
    },
  ]);

  // Verify PK\x03\x04 local header magic
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4b);
  assert.equal(zipBytes[2], 0x03);
  assert.equal(zipBytes[3], 0x04);

  const tmpZip = path.resolve('/tmp/ascendx-zipbuilder-test.zip');
  fs.writeFileSync(tmpZip, zipBytes);
  try {
    const out = execFileSync('unzip', ['-t', tmpZip], { encoding: 'utf8' });
    assert.match(out, /No errors detected in compressed data/);
    const batText = execFileSync('unzip', ['-p', tmpZip, 'AscendX-Client/Install-AscendX-Windows.bat'], {
      encoding: 'utf8',
    });
    assert.equal(batText, '@echo off\r\necho AscendX\r\n');
  } finally {
    if (fs.existsSync(tmpZip)) fs.unlinkSync(tmpZip);
  }
});
