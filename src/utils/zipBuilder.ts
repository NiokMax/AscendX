export interface ZipInputFile {
  path: string;
  content: string | Uint8Array;
  executable?: boolean;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32Bytes(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function toUtf8Bytes(input: string): Uint8Array {
  return new TextEncoder().encode(input);
}

function normalizeEntryBytes(path: string, content: string | Uint8Array): Uint8Array {
  if (typeof content !== 'string') {
    return content;
  }
  const lower = path.toLowerCase();
  if (lower.endsWith('.bat') || lower.endsWith('.ps1')) {
    const crlf = content.replace(/\r?\n/g, '\r\n');
    return toUtf8Bytes(crlf);
  }
  return toUtf8Bytes(content);
}

// DOS 12:00:00 (0x6000) & 2026-12-16 (0x5d90)
const DOS_MOD_TIME = 0x6000;
const DOS_MOD_DATE = 0x5d90;

export function buildZipArchive(files: ZipInputFile[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const entryName = toUtf8Bytes(file.path);
    const payload = normalizeEntryBytes(file.path, file.content);
    const crc = crc32Bytes(payload);
    const size = payload.length;

    const localHeader = new Uint8Array(30);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed: 2.0
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // method 0 = Store (universal WinRAR / Windows Explorer / Linux unzip support)
    lv.setUint16(10, DOS_MOD_TIME, true);
    lv.setUint16(12, DOS_MOD_DATE, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, entryName.length, true);
    lv.setUint16(28, 0, true);

    localParts.push(localHeader, entryName, payload);

    const centralHeader = new Uint8Array(46);
    const cv = new DataView(centralHeader.buffer);
    const isExec =
      Boolean(file.executable) ||
      file.path.endsWith('.sh') ||
      file.path.endsWith('.bat');
    const unixMode = isExec ? 0o100755 : 0o100644;
    const externalAttr = ((unixMode << 16) | 0x20) >>> 0;

    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 0x031e, true); // version made by: Unix
    cv.setUint16(6, 20, true); // version needed: 2.0
    cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
    cv.setUint16(10, 0, true); // method 0 = Store
    cv.setUint16(12, DOS_MOD_TIME, true);
    cv.setUint16(14, DOS_MOD_DATE, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, entryName.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, externalAttr, true);
    cv.setUint32(42, offset, true);

    centralParts.push(centralHeader, entryName);
    offset += localHeader.length + entryName.length + payload.length;
  }

  let centralDirSize = 0;
  for (const part of centralParts) {
    centralDirSize += part.length;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralDirSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);
  return output;
}
