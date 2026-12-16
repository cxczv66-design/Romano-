import { computeSha1Hex } from './pkgParser';
import { crc32 } from './zip';

export type DownloadFormat =
  | 'PKG'
  | 'ISO'
  | 'JB'
  | 'ROM'
  | 'PS2BIN'
  | 'ZIP'
  | 'P3T'
  | 'PUP'
  | 'SFO'
  | 'JSON'
  | 'BIN'
  | '7Z'
  | 'RAR';

export type DownloadStatus =
  | 'queued'
  | 'probing'
  | 'downloading'
  | 'paused'
  | 'retrying'
  | 'verified'
  | 'error';

export interface ByteSegment {
  index: number;
  start: number;
  end: number;
  received: number;
}

export interface AdvancedDownloadJob {
  id: string;
  itemId: string;
  title: string;
  titleId: string;
  format: DownloadFormat;
  sourceUrl?: string;
  mode: 'stream-url' | 'package-build';
  status: DownloadStatus;
  downloadedBytes: number;
  totalBytes: number;
  progress: number;
  speedBps: number;
  peakSpeedBps: number;
  etaSeconds: number | null;
  threads: 1 | 2 | 4;
  supportsRange: boolean;
  autoResume: boolean;
  sha1: string;
  crc32Hex: string;
  fileName: string;
  mimeType: string;
  blobUrl?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProbeResult {
  ok: boolean;
  url: string;
  fileName: string;
  contentLength: number;
  contentType: string;
  acceptRanges: boolean;
  error?: string;
}

export const SUPPORTED_DOWNLOAD_FORMATS: DownloadFormat[] = [
  'PKG',
  'ISO',
  'ZIP',
  'P3T',
  'PUP',
  'ROM',
  'PS2BIN',
  'JB',
  'SFO',
  'JSON',
  'BIN',
  '7Z',
  'RAR',
];

export function detectFormatFromFilename(name: string, fallback: DownloadFormat = 'PKG'): DownloadFormat {
  const lower = name.toLowerCase().trim();
  if (lower.endsWith('.pkg')) return 'PKG';
  if (lower.endsWith('.iso') || lower.endsWith('.cso')) return 'ISO';
  if (lower.endsWith('.zip')) return 'ZIP';
  if (lower.endsWith('.p3t')) return 'P3T';
  if (lower.endsWith('.pup')) return 'PUP';
  if (lower.endsWith('.sfo')) return 'SFO';
  if (lower.endsWith('.json')) return 'JSON';
  if (lower.endsWith('.7z')) return '7Z';
  if (lower.endsWith('.rar')) return 'RAR';
  if (lower.endsWith('.bin')) return 'BIN';
  if (/\.(nes|sfc|smc|gba|gbc|gb|md|gen|n64|z64)$/i.test(lower)) return 'ROM';
  return fallback;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatSpeedBps(bps: number): string {
  if (!Number.isFinite(bps) || bps <= 0) return '0 KB/s';
  const mbps = bps / (1024 * 1024);
  if (mbps >= 1) return `${mbps.toFixed(2)} MB/s`;
  return `${(bps / 1024).toFixed(1)} KB/s`;
}

export function formatEtaSeconds(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '--:--:--';
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function computeByteRanges(totalBytes: number, threads: number, startOffset = 0): ByteSegment[] {
  const remaining = Math.max(0, totalBytes - startOffset);
  if (remaining <= 0) return [];
  const count = Math.max(1, Math.min(threads, remaining >= 512 * 1024 ? threads : 1));
  const chunkSize = Math.ceil(remaining / count);
  const segments: ByteSegment[] = [];
  let cursor = startOffset;
  for (let i = 0; i < count && cursor < totalBytes; i++) {
    const end = i === count - 1 ? totalBytes - 1 : Math.min(totalBytes - 1, cursor + chunkSize - 1);
    segments.push({ index: i, start: cursor, end, received: 0 });
    cursor = end + 1;
  }
  return segments;
}

export function mergeOrderedChunks(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export async function computeFastSha1Hex(bytes: Uint8Array): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const buf = new ArrayBuffer(bytes.length);
      new Uint8Array(buf).set(bytes);
      const digest = await crypto.subtle.digest('SHA-1', buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
    } catch {
      // Fallback to pure JS SHA-1
    }
  }
  return computeSha1Hex(bytes).toUpperCase();
}

export function computeCrc32Hex(bytes: Uint8Array): string {
  return crc32(bytes).toString(16).padStart(8, '0').toUpperCase();
}

// IndexedDB persistence for resumable partial buffers + completed blobs
const DL_DB_NAME = 'nexus_downloads_db';
const DL_STORE = 'download_buffers';

function openDlDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(DL_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DL_STORE)) {
        db.createObjectStore(DL_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function saveDownloadBuffer(jobId: string, bytes: Uint8Array): Promise<void> {
  try {
    const db = await openDlDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      const tx = db.transaction(DL_STORE, 'readwrite');
      tx.objectStore(DL_STORE).put(bytes, jobId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore storage errors for oversized files
  }
}

export async function loadDownloadBuffer(jobId: string): Promise<Uint8Array | null> {
  try {
    const db = await openDlDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction(DL_STORE, 'readonly');
      const req = tx.objectStore(DL_STORE).get(jobId);
      req.onsuccess = () => {
        const res = req.result;
        resolve(res instanceof Uint8Array ? res : null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function deleteDownloadBuffer(jobId: string): Promise<void> {
  try {
    const db = await openDlDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      const tx = db.transaction(DL_STORE, 'readwrite');
      tx.objectStore(DL_STORE).delete(jobId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function probeRemoteDownloadUrl(url: string): Promise<ProbeResult> {
  try {
    const resp = await fetch(`/api/download/probe?url=${encodeURIComponent(url)}`);
    const data = (await resp.json()) as ProbeResult;
    return data;
  } catch (err) {
    return {
      ok: false,
      url,
      fileName: 'download.bin',
      contentLength: 0,
      contentType: 'application/octet-stream',
      acceptRanges: false,
      error: err instanceof Error ? err.message : 'Probe failed',
    };
  }
}

export interface StreamExecutionCallbacks {
  onProgress: (patch: Partial<AdvancedDownloadJob>) => void;
  onComplete: (finalBytes: Uint8Array, patch: Partial<AdvancedDownloadJob>) => void;
  onPauseOrInterrupt: (partialBytes: Uint8Array, reason: 'paused' | 'network-error', errMsg?: string) => void;
}

/**
 * Executes a real resumable HTTP download via `/api/download/stream` with:
 * - Exact byte-offset resume (`Range: bytes=offset-`)
 * - Multi-thread segmented parallel fetch when `acceptRanges` & `threads > 1`
 * - Live speed (B/s) and ETA measurement
 * - Real SHA-1 & CRC32 calculation upon completion
 */
export async function executeResumableUrlDownload(
  job: AdvancedDownloadJob,
  existingPartial: Uint8Array | null,
  signal: AbortSignal,
  callbacks: StreamExecutionCallbacks
): Promise<void> {
  if (!job.sourceUrl) return;

  callbacks.onProgress({ status: 'probing', errorMessage: undefined });

  const probe = await probeRemoteDownloadUrl(job.sourceUrl);
  if (signal.aborted) {
    callbacks.onPauseOrInterrupt(existingPartial ?? new Uint8Array(0), 'paused');
    return;
  }

  const totalBytes = probe.ok && probe.contentLength > 0 ? probe.contentLength : job.totalBytes;
  const supportsRange = probe.ok ? probe.acceptRanges : job.supportsRange;
  const detectedName = probe.ok && probe.fileName ? probe.fileName : job.fileName;
  const mimeType = probe.ok && probe.contentType ? probe.contentType : job.mimeType;

  const basePartial =
    existingPartial && supportsRange && totalBytes > 0 && existingPartial.length < totalBytes
      ? existingPartial
      : new Uint8Array(0);
  const startOffset = basePartial.length;

  callbacks.onProgress({
    status: 'downloading',
    totalBytes,
    supportsRange,
    fileName: detectedName,
    mimeType,
    downloadedBytes: startOffset,
    progress: totalBytes > 0 ? Math.min(99, Math.round((startOffset / totalBytes) * 100)) : 0,
  });

  const startedAt = performance.now();
  let lastReportAt = startedAt;
  let lastBytesSnapshot = startOffset;
  let peakSpeed = job.peakSpeedBps || 0;

  // Choose single-stream Range resume or parallel multi-thread segments
  const useMultiThread =
    supportsRange && totalBytes >= 512 * 1024 && job.threads > 1 && totalBytes - startOffset >= 256 * 1024;

  const segmentChunks: Uint8Array[][] = [];
  const receivedPerSeg: number[] = [];

  const updateLiveMetrics = () => {
    const now = performance.now();
    const dt = (now - lastReportAt) / 1000;
    const totalReceivedNow = startOffset + receivedPerSeg.reduce((a, b) => a + b, 0);
    if (dt >= 0.25) {
      const deltaBytes = Math.max(0, totalReceivedNow - lastBytesSnapshot);
      const instantSpeed = deltaBytes / dt;
      peakSpeed = Math.max(peakSpeed, instantSpeed);
      const remaining = totalBytes > 0 ? Math.max(0, totalBytes - totalReceivedNow) : 0;
      const eta = instantSpeed > 0 && totalBytes > 0 ? remaining / instantSpeed : null;
      lastReportAt = now;
      lastBytesSnapshot = totalReceivedNow;
      callbacks.onProgress({
        downloadedBytes: totalReceivedNow,
        totalBytes: totalBytes > 0 ? totalBytes : totalReceivedNow,
        progress: totalBytes > 0 ? Math.min(99, Math.round((totalReceivedNow / totalBytes) * 100)) : 50,
        speedBps: instantSpeed,
        peakSpeedBps: peakSpeed,
        etaSeconds: eta,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  try {
    if (useMultiThread) {
      const ranges = computeByteRanges(totalBytes, job.threads, startOffset);
      for (let i = 0; i < ranges.length; i++) {
        segmentChunks[i] = [];
        receivedPerSeg[i] = 0;
      }

      await Promise.all(
        ranges.map(async (seg, idx) => {
          const resp = await fetch(`/api/download/stream?url=${encodeURIComponent(job.sourceUrl!)}`, {
            headers: { Range: `bytes=${seg.start}-${seg.end}` },
            signal,
          });
          if (!resp.ok && resp.status !== 206) {
            throw new Error(`HTTP ${resp.status}`);
          }
          if (!resp.body) {
            const buf = new Uint8Array(await resp.arrayBuffer());
            segmentChunks[idx].push(buf);
            receivedPerSeg[idx] += buf.length;
            updateLiveMetrics();
            return;
          }
          const reader = resp.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              segmentChunks[idx].push(value);
              receivedPerSeg[idx] += value.length;
              updateLiveMetrics();
            }
          }
        })
      );

      const assembled = mergeOrderedChunks([basePartial, ...segmentChunks.flat()]);
      const [sha1, crc32Hex] = await Promise.all([computeFastSha1Hex(assembled), Promise.resolve(computeCrc32Hex(assembled))]);
      const elapsedSec = Math.max(0.05, (performance.now() - startedAt) / 1000);
      const avgSpeed = (assembled.length - startOffset) / elapsedSec;
      callbacks.onComplete(assembled, {
        status: 'verified',
        downloadedBytes: assembled.length,
        totalBytes: assembled.length,
        progress: 100,
        speedBps: avgSpeed,
        peakSpeedBps: Math.max(peakSpeed, avgSpeed),
        etaSeconds: 0,
        sha1,
        crc32Hex,
        fileName: detectedName,
        mimeType,
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    // Single-stream (supports resuming from exact byte offset if server honors Range)
    segmentChunks[0] = [];
    receivedPerSeg[0] = 0;
    const reqHeaders: Record<string, string> = {};
    if (startOffset > 0 && supportsRange) {
      reqHeaders.Range = `bytes=${startOffset}-`;
    }

    const resp = await fetch(`/api/download/stream?url=${encodeURIComponent(job.sourceUrl)}`, {
      headers: reqHeaders,
      signal,
    });
    if (!resp.ok && resp.status !== 206) {
      throw new Error(`HTTP ${resp.status}`);
    }

    const effectiveBase = resp.status === 206 ? basePartial : new Uint8Array(0);
    if (!resp.body) {
      const buf = new Uint8Array(await resp.arrayBuffer());
      const assembled = mergeOrderedChunks([effectiveBase, buf]);
      const sha1 = await computeFastSha1Hex(assembled);
      callbacks.onComplete(assembled, {
        status: 'verified',
        downloadedBytes: assembled.length,
        totalBytes: assembled.length,
        progress: 100,
        sha1,
        crc32Hex: computeCrc32Hex(assembled),
        fileName: detectedName,
        mimeType,
        etaSeconds: 0,
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    const reader = resp.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        segmentChunks[0].push(value);
        receivedPerSeg[0] += value.length;
        updateLiveMetrics();
      }
    }

    const assembled = mergeOrderedChunks([effectiveBase, ...segmentChunks[0]]);
    const [sha1, crc32Hex] = await Promise.all([computeFastSha1Hex(assembled), Promise.resolve(computeCrc32Hex(assembled))]);
    const elapsedSec = Math.max(0.05, (performance.now() - startedAt) / 1000);
    const avgSpeed = (assembled.length - effectiveBase.length) / elapsedSec;
    callbacks.onComplete(assembled, {
      status: 'verified',
      downloadedBytes: assembled.length,
      totalBytes: assembled.length,
      progress: 100,
      speedBps: avgSpeed,
      peakSpeedBps: Math.max(peakSpeed, avgSpeed),
      etaSeconds: 0,
      sha1,
      crc32Hex,
      fileName: detectedName,
      mimeType,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    // Preserve contiguous downloaded prefix (single-stream or first contiguous segment) for true resume!
    const contiguousPrefix =
      segmentChunks[0] && segmentChunks[0].length > 0
        ? mergeOrderedChunks([basePartial, ...segmentChunks[0]])
        : basePartial;

    if (signal.aborted) {
      callbacks.onPauseOrInterrupt(contiguousPrefix, 'paused');
    } else {
      callbacks.onPauseOrInterrupt(
        contiguousPrefix,
        'network-error',
        err instanceof Error ? err.message : 'Network connection interrupted'
      );
    }
  }
}
