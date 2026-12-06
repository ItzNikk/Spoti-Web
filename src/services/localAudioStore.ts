/*
 * IndexedDB storage for user-imported local audio files (MP3, M4A, FLAC, WAV, OGG).
 * Enables offline playback of personal files on iPhone Safari and desktop browsers.
 */
import type { Track } from '../types/models';

const DB_NAME = 'orpheon-local-audio-v1';
const STORE_NAME = 'files';

interface StoredLocalFile {
  id: string;
  name: string;
  artist: string;
  album: string;
  durationMs: number;
  mimeType: string;
  sizeBytes: number;
  addedAt: string;
  blob: Blob;
}

const blobUrlCache = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function parseFilename(filename: string): { title: string; artist: string } {
  const withoutExt = filename.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim();
  const dashSplit = withoutExt.split(/\s+-\s+/);
  if (dashSplit.length >= 2) {
    return { artist: dashSplit[0].trim(), title: dashSplit.slice(1).join(' - ').trim() };
  }
  return { artist: 'Local Library', title: withoutExt || 'Untitled Track' };
}

function detectCodec(filename: string, mimeType: string): string {
  const ext = filename.split('.').pop()?.toUpperCase() || '';
  if (['FLAC', 'MP3', 'M4A', 'AAC', 'WAV', 'OGG', 'OPUS'].includes(ext)) return ext;
  if (mimeType.includes('flac')) return 'FLAC';
  if (mimeType.includes('mpeg')) return 'MP3';
  if (mimeType.includes('mp4') || mimeType.includes('aac')) return 'AAC';
  if (mimeType.includes('wav')) return 'WAV';
  return 'AUDIO';
}

function probeDurationMs(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    const done = (ms: number) => {
      URL.revokeObjectURL(url);
      resolve(ms);
    };
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration * 1000) : 0;
      done(dur);
    };
    audio.onerror = () => done(0);
    audio.src = url;
  });
}

export async function importLocalAudioFiles(
  files: FileList | File[],
  fallbackArtwork: string
): Promise<Track[]> {
  const list = Array.from(files);
  const db = await openDb();
  const imported: Track[] = [];

  for (const file of list) {
    const { title, artist } = parseFilename(file.name);
    const durationMs = await probeDurationMs(file);
    const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const record: StoredLocalFile = {
      id,
      name: title,
      artist,
      album: 'Local Files',
      durationMs,
      mimeType: file.type || 'audio/mpeg',
      sizeBytes: file.size,
      addedAt: new Date().toISOString(),
      blob: file,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    const url = URL.createObjectURL(file);
    blobUrlCache.set(id, url);

    imported.push({
      id: `local:${id}`,
      uri: `orpheon:local:${id}`,
      name: title,
      artists: [{ id: `local-artist:${artist}`, name: artist }],
      albumName: 'Local Files',
      artworkUrl: fallbackArtwork,
      durationMs,
      streamUrl: url,
      source: 'local',
      provider: 'On Device',
      codec: detectCodec(file.name, file.type),
      bitrateKbps: durationMs > 0 ? Math.round((file.size * 8) / (durationMs / 1000) / 1000) : undefined,
      addedAt: record.addedAt,
      localFileId: id,
    });
  }

  return imported;
}

export async function loadStoredLocalTracks(fallbackArtwork: string): Promise<Track[]> {
  try {
    const db = await openDb();
    const records = await new Promise<StoredLocalFile[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredLocalFile[]) || []);
      req.onerror = () => reject(req.error);
    });

    return records
      .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
      .map((rec) => {
        let url = blobUrlCache.get(rec.id);
        if (!url) {
          url = URL.createObjectURL(rec.blob);
          blobUrlCache.set(rec.id, url);
        }
        return {
          id: `local:${rec.id}`,
          uri: `orpheon:local:${rec.id}`,
          name: rec.name,
          artists: [{ id: `local-artist:${rec.artist}`, name: rec.artist }],
          albumName: rec.album,
          artworkUrl: fallbackArtwork,
          durationMs: rec.durationMs,
          streamUrl: url,
          source: 'local',
          provider: 'On Device',
          codec: detectCodec(rec.name, rec.mimeType),
          bitrateKbps:
            rec.durationMs > 0
              ? Math.round((rec.sizeBytes * 8) / (rec.durationMs / 1000) / 1000)
              : undefined,
          addedAt: rec.addedAt,
          localFileId: rec.id,
        };
      });
  } catch {
    return [];
  }
}

export async function deleteLocalTrack(localFileId: string): Promise<void> {
  const existing = blobUrlCache.get(localFileId);
  if (existing) {
    URL.revokeObjectURL(existing);
    blobUrlCache.delete(localFileId);
  }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(localFileId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
