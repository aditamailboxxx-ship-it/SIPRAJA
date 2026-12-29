'use client';

// In-Memory Blob Store for ultra-fast current-session retrieval
const memoryBlobStore = new Map<string, Blob>();

const DB_NAME = 'simkerda_file_db';
const DB_VERSION = 1;
const STORE_NAME = 'files';

let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB not supported'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return dbPromise;
}

/**
 * Minimal 100% valid PDF 1.4 Uint8Array generator containing standard Pemkot Bontang sample content.
 * Guarantees that even mock/dummy proposals without uploaded files render a valid PDF with native browser controls.
 */
export function getSamplePdfBlob(): Blob {
  const pdfString = `%PDF-1.4
1 0 obj
<<
  /Type /Catalog
  /Pages 2 0 R
>>
endobj
2 0 obj
<<
  /Type /Pages
  /Kids [3 0 R]
  /Count 1
>>
endobj
3 0 obj
<<
  /Type /Page
  /Parent 2 0 R
  /MediaBox [0 0 595 842]
  /Resources <<
    /Font <<
      /F1 4 0 R
    >>
  >>
  /Contents 5 0 R
>>
endobj
4 0 obj
<<
  /Type /Font
  /Subtype /Type1
  /BaseFont /Helvetica-Bold
>>
endobj
5 0 obj
<< /Length 580 >>
stream
BT
/F1 16 Tf
50 780 Td
(PEMERINTAH KOTA BONTANG) Tj
0 -25 Td
/F1 12 Tf
(BAGIAN PEMERINTAHAN SEKRETARIAT DAERAH) Tj
0 -20 Td
(SISTEM INFORMASI KERJA SAMA DAERAH \(SIMKERDA\)) Tj
0 -40 Td
/F1 10 Tf
(DOKUMEN SAMPEL RESMI NASKAH KERJA SAMA) Tj
0 -20 Td
(---------------------------------------------------------------------------------------------------) Tj
0 -30 Td
(Nomor Registrasi : SIMKERDA/2026/OFFICIAL-SAMPLE) Tj
0 -20 Td
(Perihal          : Naskah Kerjasama Daerah Kota Bontang) Tj
0 -20 Td
(Status Verifikasi: Terverifikasi Sistem SIMKERDA Kota Bontang) Tj
0 -40 Td
(Catatan Sistem   : Berkas ini adalah dokumen PDF sampel standar resmi yang disediakan) Tj
0 -15 Td
(oleh Sistem Informasi Kerja Sama Daerah Kota Bontang.) Tj
0 -40 Td
(Bontang, 2026) Tj
0 -20 Td
(Kepala Bagian Pemerintahan SETDA Kota Bontang) Tj
ET
endstream
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000244 00000 n 
0000000323 00000 n 
trailer
<<
  /Size 6
  /Root 1 0 R
>>
startxref
956
%%EOF`;
  return new Blob([pdfString], { type: 'application/pdf' });
}

/**
 * Save a Blob or File to IndexedDB & in-memory map.
 */
export async function saveFileBlob(key: string, blob: Blob | File): Promise<void> {
  if (!key) return;
  memoryBlobStore.set(key, blob);
  try {
    const db = await getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(blob, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.warn('IndexedDB save file blob error:', e);
  }
}

/**
 * Retrieve a Blob or File from IndexedDB or memory map.
 */
export async function getFileBlob(key: string): Promise<Blob | null> {
  if (!key) return null;
  if (memoryBlobStore.has(key)) {
    return memoryBlobStore.get(key)!;
  }
  try {
    const db = await getDB();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (blob) {
      memoryBlobStore.set(key, blob);
      return blob;
    }
  } catch (e) {
    console.warn('IndexedDB get file blob error:', e);
  }
  return null;
}

/**
 * Save multiple proposal files to IndexedDB
 */
export async function saveProposalRawFiles(
  proposalId: string,
  filesMap: { [fieldName: string]: File | Blob | undefined }
): Promise<void> {
  for (const [field, file] of Object.entries(filesMap)) {
    if (file) {
      await saveFileBlob(`${proposalId}_${field}`, file);
      if ('name' in file && file.name) {
        await saveFileBlob(`${proposalId}_${file.name}`, file);
        await saveFileBlob(file.name, file);
      }
    }
  }
}

/**
 * Check if a file name or format indicates PDF.
 */
export function isPdfFileName(fileName?: string, mimeType?: string): boolean {
  if (mimeType === 'application/pdf') return true;
  if (!fileName) return true; // Default to PDF
  const parts = fileName.split('.');
  if (parts.length > 1) {
    const ext = parts.pop()!.toLowerCase();
    return ext === 'pdf';
  }
  return true;
}

/**
 * Helper to get extension
 */
export function getExtension(fileName?: string): string {
  if (!fileName) return 'pdf';
  const parts = fileName.split('.');
  if (parts.length > 1) {
    return parts.pop()!.toLowerCase();
  }
  return 'pdf';
}

/**
 * Resolve a file to a Blob Object URL.
 * Guarantees a valid Blob Object URL for PDF viewing or auto-download.
 */
export async function resolveFileToBlobUrl(
  proposalId?: string,
  fileName?: string,
  fileUrlOrBase64?: string
): Promise<{ blobUrl: string; fileName: string; isPdf: boolean; isSample: boolean }> {
  const cleanName = fileName || 'dokumen.pdf';

  // 1. Check IndexedDB / Memory store by proposalId + fileName / field
  const keysToTry: string[] = [];
  if (proposalId) {
    if (fileName) keysToTry.push(`${proposalId}_${fileName}`);
    keysToTry.push(`${proposalId}_signedPdf`);
    keysToTry.push(`${proposalId}_finalSignedPdf`);
    if (fileName) {
      if (fileName.toLowerCase().includes('surat')) keysToTry.push(`${proposalId}_suratPermohonan`);
      if (fileName.toLowerCase().includes('kak') || fileName.toLowerCase().includes('proposal')) keysToTry.push(`${proposalId}_kakProposal`);
      if (fileName.toLowerCase().includes('draft') || fileName.toLowerCase().includes('naskah')) keysToTry.push(`${proposalId}_draftNaskah`);
      if (fileName.toLowerCase().includes('profil')) keysToTry.push(`${proposalId}_profilInstansi`);
      if (fileName.toLowerCase().includes('internal')) keysToTry.push(`${proposalId}_internalDraft`);
      if (fileName.toLowerCase().includes('partner') || fileName.toLowerCase().includes('final')) keysToTry.push(`${proposalId}_partnerCleanDraft`);
    }
  }
  if (fileName) {
    keysToTry.push(fileName);
  }

  for (const k of keysToTry) {
    const blob = await getFileBlob(k);
    if (blob) {
      return {
        blobUrl: URL.createObjectURL(blob),
        fileName: cleanName,
        isPdf: isPdfFileName(cleanName, blob.type),
        isSample: false,
      };
    }
  }

  // 1.1 Check GovSphereSimkerdaDB via getNaskahFileFromIndexedDB
  try {
    const { getNaskahFileFromIndexedDB } = await import('./indexedDb');
    if (proposalId) {
      const naskahItem = await getNaskahFileFromIndexedDB(proposalId);
      if (naskahItem?.blob) {
        return {
          blobUrl: URL.createObjectURL(naskahItem.blob),
          fileName: cleanName,
          isPdf: isPdfFileName(cleanName, naskahItem.blob.type),
          isSample: false,
        };
      }
    }
    if (fileName) {
      const naskahItem = await getNaskahFileFromIndexedDB(fileName);
      if (naskahItem?.blob) {
        return {
          blobUrl: URL.createObjectURL(naskahItem.blob),
          fileName: cleanName,
          isPdf: isPdfFileName(cleanName, naskahItem.blob.type),
          isSample: false,
        };
      }
    }
  } catch (dbErr) {
    console.warn('Notice from getNaskahFileFromIndexedDB:', dbErr);
  }

  return resolveDocumentSource(cleanName, fileUrlOrBase64);
}

// Resolve an explicit document URL without matching unrelated files in the local cache.
export async function resolveDocumentSource(cleanName: string, fileUrlOrBase64?: string) {
  const isPdf = isPdfFileName(cleanName);
  if (fileUrlOrBase64 && fileUrlOrBase64.trim()) {
    const trimmed = fileUrlOrBase64.trim();
    if (trimmed.startsWith('blob:')) {
      return {
        blobUrl: trimmed,
        fileName: cleanName,
        isPdf,
        isSample: false,
      };
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      // Check if it's a Supabase storage URL needing signed URL for private bucket
      if (trimmed.includes('/storage/v1/object/')) {
        try {
          const { supabase } = await import('./db');
          const urlObj = new URL(trimmed);
          const pathname = urlObj.pathname;
          const matches = pathname.match(/\/storage\/v1\/object\/(?:public|authenticated|sign)\/([^/]+)\/(.+)/);
          if (matches) {
            const bucket = matches[1];
            const filePath = decodeURIComponent(matches[2]);
            const { data, error } = await supabase.storage.from(bucket).createSignedUrl(filePath, 3600);
            if (!error && data?.signedUrl) {
              return {
                blobUrl: data.signedUrl,
                fileName: cleanName,
                isPdf,
                isSample: false,
              };
            }
          }
        } catch (e) {
          console.warn('Could not generate signed URL from storage url:', e);
        }
      }

      return {
        blobUrl: trimmed,
        fileName: cleanName,
        isPdf,
        isSample: false,
      };
    }

    if (trimmed.startsWith('data:')) {
      try {
        const mime = trimmed.split(';')[0].replace('data:', '') || 'application/pdf';
        let b64 = trimmed.split(',')[1] || '';
        b64 = b64.replace(/\s/g, '');
        const byteCharacters = atob(b64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mime });
        return {
          blobUrl: URL.createObjectURL(blob),
          fileName: cleanName,
          isPdf: isPdfFileName(cleanName, mime),
          isSample: false,
        };
      } catch (err) {
        console.warn('Failed to parse base64 data URI:', err);
      }
    }

    // Plain storage path resolution (e.g. 'doc_123.pdf' or 'proposals/abc.pdf' or 'tkksd_docs/abc.pdf')
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('blob:') && !trimmed.startsWith('data:')) {
      try {
        const { supabase } = await import('./db');
        
        // 1. Try direct blob download from Supabase Storage bucket
        try {
          const { data: blobData, error: downloadErr } = await supabase.storage.from('simkerda-documents').download(trimmed);
          if (!downloadErr && blobData && blobData.size > 0) {
            return {
              blobUrl: URL.createObjectURL(blobData),
              fileName: cleanName,
              isPdf: isPdfFileName(cleanName, blobData.type),
              isSample: false,
            };
          }
        } catch {
          // Continue to signed url
        }

        // 2. Try signed URL
        const { data: signedData, error: signErr } = await supabase.storage.from('simkerda-documents').createSignedUrl(trimmed, 3600);
        if (!signErr && signedData?.signedUrl) {
          return {
            blobUrl: signedData.signedUrl,
            fileName: cleanName,
            isPdf,
            isSample: false,
          };
        }

        // 3. Try public URL
        const { data: pubData } = supabase.storage.from('simkerda-documents').getPublicUrl(trimmed);
        if (pubData?.publicUrl) {
          return {
            blobUrl: pubData.publicUrl,
            fileName: cleanName,
            isPdf,
            isSample: false,
          };
        }
      } catch (storageErr) {
        console.warn('Storage path resolution exception:', storageErr);
      }
    }
  }

  // 3. Fallback: If PDF, return Sample PDF Blob URL so viewer ALWAYS works with toolbar
  if (isPdf) {
    const sampleBlob = getSamplePdfBlob();
    return {
      blobUrl: URL.createObjectURL(sampleBlob),
      fileName: cleanName,
      isPdf: true,
      isSample: true,
    };
  }

  // For non-PDF with no file, generate dummy Blob
  const emptyBlob = new Blob(['Dokumen'], { type: 'application/octet-stream' });
  return {
    blobUrl: URL.createObjectURL(emptyBlob),
    fileName: cleanName,
    isPdf: false,
    isSample: true,
  };
}

/**
 * Get temporary Signed URL (valid for 3600 seconds / 1 hour) for private storage buckets
 */
export async function getSignedUrlFromStorage(
  bucket: string,
  path: string,
  expiresIn: number = 3600
): Promise<{ url?: string; error?: string }> {
  try {
    const { supabase } = await import('./db');
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn);

    if (error || !data?.signedUrl) {
      return { error: error?.message || 'Gagal membuat signed URL untuk berkas privat.' };
    }

    return { url: data.signedUrl };
  } catch (err: any) {
    return { error: err?.message || 'Terjadi kesalahan saat memproses berkas privat.' };
  }
}

/**
 * Upload file to Supabase Private Storage bucket and return 1-hour Signed URL
 */
export async function uploadFileToSupabaseStorage(
  bucket: string,
  path: string,
  file: File | Blob,
  expiresIn: number = 3600
): Promise<{ url?: string; error?: string }> {
  try {
    const { supabase } = await import('./db');
    const { validateUploadFile, sanitizeFileName } = await import('./simkerdaProposalStore');

    // If it's a File object, perform strict security validations (5MB limit, allowed ext, anti-double extension)
    if (typeof window !== 'undefined' && file instanceof File) {
      const validation = validateUploadFile(file);
      if (!validation.valid) {
        return { error: validation.error };
      }
    }

    // Sanitize destination path (prevent directory traversal)
    const sanitizedPath = path
      .split('/')
      .map(part => sanitizeFileName(part))
      .join('/');

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(sanitizedPath, file, { upsert: true });

    if (uploadError) {
      console.warn('Supabase storage upload error:', uploadError.message);
      return { error: uploadError.message };
    }

    // Generate Signed URL for private storage bucket (1 hour validity)
    const { data: signedData, error: signError } = await supabase.storage
      .from(bucket)
      .createSignedUrl(sanitizedPath, expiresIn);

    if (!signError && signedData?.signedUrl) {
      return { url: signedData.signedUrl };
    }

    // Fallback: in case bucket is public
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(sanitizedPath);
    return { url: publicData.publicUrl };
  } catch (err: any) {
    console.error('Supabase storage exception:', err);
    return { error: err?.message || 'Gagal mengunggah berkas ke Supabase' };
  }
}
