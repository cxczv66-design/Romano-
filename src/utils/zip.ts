export interface ZipInputFile {
  path: string;
  data: Uint8Array | string;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
}

function writeU32(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
  buf[offset + 2] = (val >>> 16) & 0xff;
  buf[offset + 3] = (val >>> 24) & 0xff;
}

/**
 * Pure TypeScript uncompressed ZIP archive builder (STORE method 0) with valid CRC32.
 */
export function buildZipArchive(files: ZipInputFile[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const cleanPath = file.path.replace(/^\/+/, '');
    const nameBytes = encoder.encode(cleanPath);
    const dataBytes = typeof file.data === 'string' ? encoder.encode(file.data) : file.data;
    const sum = crc32(dataBytes);

    // Local file header (30 bytes + name + data)
    const local = new Uint8Array(30 + nameBytes.length + dataBytes.length);
    writeU32(local, 0, 0x04034b50); // Local file header signature
    writeU16(local, 4, 20); // Version needed
    writeU16(local, 6, 0x0800); // UTF-8 filename flag
    writeU16(local, 8, 0); // Compression: STORE
    writeU16(local, 10, 0); // Mod time
    writeU16(local, 12, 0x5421); // Mod date
    writeU32(local, 14, sum);
    writeU32(local, 18, dataBytes.length);
    writeU32(local, 22, dataBytes.length);
    writeU16(local, 26, nameBytes.length);
    writeU16(local, 28, 0); // Extra len
    local.set(nameBytes, 30);
    local.set(dataBytes, 30 + nameBytes.length);

    // Central directory header (46 bytes + name)
    const central = new Uint8Array(46 + nameBytes.length);
    writeU32(central, 0, 0x02014b50); // Central directory signature
    writeU16(central, 4, 20); // Version made by
    writeU16(central, 6, 20); // Version needed
    writeU16(central, 8, 0x0800); // UTF-8 flag
    writeU16(central, 10, 0); // STORE
    writeU16(central, 12, 0);
    writeU16(central, 14, 0x5421);
    writeU32(central, 16, sum);
    writeU32(central, 20, dataBytes.length);
    writeU32(central, 24, dataBytes.length);
    writeU16(central, 28, nameBytes.length);
    writeU16(central, 30, 0);
    writeU16(central, 32, 0);
    writeU16(central, 34, 0);
    writeU16(central, 36, 0);
    writeU32(central, 38, 0);
    writeU32(central, 42, offset);
    central.set(nameBytes, 46);

    localParts.push(local);
    centralParts.push(central);
    offset += local.length;
  }

  const centralSize = centralParts.reduce((acc, part) => acc + part.length, 0);
  const eocd = new Uint8Array(22);
  writeU32(eocd, 0, 0x06054b50); // End of central directory signature
  writeU16(eocd, 4, 0);
  writeU16(eocd, 6, 0);
  writeU16(eocd, 8, files.length);
  writeU16(eocd, 10, files.length);
  writeU32(eocd, 12, centralSize);
  writeU32(eocd, 16, offset);
  writeU16(eocd, 20, 0);

  const totalLen = offset + centralSize + eocd.length;
  const archive = new Uint8Array(totalLen);
  let cursor = 0;
  for (const part of localParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  archive.set(eocd, cursor);

  return archive;
}

export interface ParsedZipEntry {
  path: string;
  data: Uint8Array;
  text: string;
}

function readU16(buf: Uint8Array, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8);
}

function readU32(buf: Uint8Array, offset: number): number {
  return (
    (buf[offset] |
      (buf[offset + 1] << 8) |
      (buf[offset + 2] << 16) |
      (buf[offset + 3] << 24)) >>>
    0
  );
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream !== 'undefined') {
    const copy = new Uint8Array(compressed.length);
    copy.set(compressed);
    const stream = new Blob([copy.buffer])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'));
    const ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  }
  return compressed;
}

/**
 * Pure TypeScript ZIP reader supporting STORE (0) and DEFLATE (8).
 */
export async function parseZipArchive(bytes: Uint8Array): Promise<ParsedZipEntry[]> {
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const entries: ParsedZipEntry[] = [];

  // Locate End of Central Directory (0x06054b50) scanning backwards from EOF
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (readU32(bytes, i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset >= 0) {
    const totalEntries = readU16(bytes, eocdOffset + 10);
    let cdOffset = readU32(bytes, eocdOffset + 16);

    for (let idx = 0; idx < totalEntries && cdOffset + 46 <= bytes.length; idx++) {
      if (readU32(bytes, cdOffset) !== 0x02014b50) break;
      const method = readU16(bytes, cdOffset + 10);
      const compSize = readU32(bytes, cdOffset + 20);
      const nameLen = readU16(bytes, cdOffset + 28);
      const extraLen = readU16(bytes, cdOffset + 30);
      const commentLen = readU16(bytes, cdOffset + 32);
      const localHeaderOffset = readU32(bytes, cdOffset + 42);
      const filePath = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset += 46 + nameLen + extraLen + commentLen;

      if (localHeaderOffset + 30 > bytes.length || readU32(bytes, localHeaderOffset) !== 0x04034b50) {
        continue;
      }
      const lhNameLen = readU16(bytes, localHeaderOffset + 26);
      const lhExtraLen = readU16(bytes, localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const rawSlice = bytes.subarray(dataStart, Math.min(bytes.length, dataStart + compSize));

      if (filePath.endsWith('/')) continue;
      let data: Uint8Array = rawSlice;
      if (method === 8) {
        try {
          data = await inflateRawBytes(rawSlice);
        } catch {
          data = rawSlice;
        }
      }
      entries.push({
        path: filePath,
        data: new Uint8Array(data),
        text: decoder.decode(data),
      });
    }
    return entries;
  }

  // Fallback linear local-header scan
  let cursor = 0;
  while (cursor + 30 <= bytes.length && readU32(bytes, cursor) === 0x04034b50) {
    const method = readU16(bytes, cursor + 8);
    const compSize = readU32(bytes, cursor + 18);
    const nameLen = readU16(bytes, cursor + 26);
    const extraLen = readU16(bytes, cursor + 28);
    const filePath = decoder.decode(bytes.subarray(cursor + 30, cursor + 30 + nameLen));
    const dataStart = cursor + 30 + nameLen + extraLen;
    const rawSlice = bytes.subarray(dataStart, Math.min(bytes.length, dataStart + compSize));
    cursor = dataStart + compSize;
    if (!filePath.endsWith('/')) {
      const data = method === 8 ? await inflateRawBytes(rawSlice).catch(() => rawSlice) : rawSlice;
      entries.push({ path: filePath, data: new Uint8Array(data), text: decoder.decode(data) });
    }
  }

  return entries;
}

