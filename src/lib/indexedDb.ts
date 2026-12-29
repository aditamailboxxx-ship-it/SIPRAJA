'use client';

const DB_NAME = 'GovSphereSimkerdaDB';
const DB_VERSION = 1;
const STORE_NAME = 'naskah_signed_files';

// In-Memory fallback cache
const memoryFileMap = new Map<string, { blob: Blob; fileName: string; fileSize?: number; fileType?: string }>();

let dbPromise: Promise<IDBDatabase> | null = null;

export function openSimkerdaDB(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB tidak didukung pada lingkungan ini'));
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          try {
            const db = (event.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
          } catch (upgradeErr) {
            console.warn('Error inside onupgradeneeded:', upgradeErr);
          }
        };

        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => {
            db.close();
            dbPromise = null;
          };
          resolve(db);
        };

        request.onerror = () => {
          dbPromise = null;
          reject(request.error || new Error('Gagal membuka IndexedDB'));
        };

        request.onblocked = () => {
          console.warn('IndexedDB database open blocked');
        };
      } catch (err) {
        dbPromise = null;
        reject(err);
      }
    });
  }

  return dbPromise;
}

export async function saveNaskahFileToIndexedDB(id: string, file: File | Blob, customFileName?: string): Promise<void> {
  const fileName = 'name' in file ? file.name : (customFileName || 'naskah.pdf');
  const fileSize = file.size;
  const fileType = file.type || 'application/pdf';

  // Always keep in memory fallback
  memoryFileMap.set(id, { blob: file, fileName, fileSize, fileType });
  if (fileName) {
    memoryFileMap.set(fileName, { blob: file, fileName, fileSize, fileType });
  }

  try {
    const db = await openSimkerdaDB();
    await new Promise<void>((resolve, reject) => {
      try {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);

        const record = {
          id,
          fileName,
          fileSize,
          fileType,
          blob: file,
          uploadedAt: new Date().toISOString(),
        };

        const putRequest = store.put(record);

        putRequest.onsuccess = () => resolve();
        putRequest.onerror = () => {
          console.warn('Put request error in IndexedDB:', putRequest.error);
          resolve(); // Fallback to memory cache safely
        };

        transaction.onerror = () => {
          console.warn('Transaction error in IndexedDB:', transaction.error);
          resolve(); // Fallback to memory cache safely
        };
      } catch (txErr) {
        console.warn('IndexedDB transaction exception:', txErr);
        resolve(); // Fallback to memory cache safely
      }
    });
  } catch (err) {
    console.warn('IndexedDB open error during save, stored in memory cache:', err);
    // Continue without failing since memory cache has it
  }
}

export async function getNaskahFileFromIndexedDB(id: string): Promise<{ blob: Blob; fileName: string } | null> {
  // Check memory cache first
  if (memoryFileMap.has(id)) {
    const item = memoryFileMap.get(id)!;
    return { blob: item.blob, fileName: item.fileName };
  }

  try {
    const db = await openSimkerdaDB();
    return await new Promise<{ blob: Blob; fileName: string } | null>((resolve) => {
      try {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const getRequest = store.get(id);

        getRequest.onsuccess = () => {
          const res = getRequest.result;
          if (res && res.blob) {
            const result = { blob: res.blob, fileName: res.fileName || 'dokumen.pdf' };
            memoryFileMap.set(id, result);
            resolve(result);
          } else {
            resolve(null);
          }
        };

        getRequest.onerror = () => {
          console.warn('Get request error in IndexedDB:', getRequest.error);
          resolve(null);
        };
      } catch (txErr) {
        console.warn('IndexedDB get transaction exception:', txErr);
        resolve(null);
      }
    });
  } catch (err) {
    console.warn('IndexedDB get error, fallback to null:', err);
    return null;
  }
}
