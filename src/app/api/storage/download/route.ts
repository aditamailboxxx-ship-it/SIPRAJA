import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/dbServer';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: 'Unauthorized. Silakan login terlebih dahulu.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawPath = searchParams.get('url') || searchParams.get('path');
    const customFileName = searchParams.get('fileName') || searchParams.get('name') || 'Dokumen_Fasilitasi.pdf';
    const isDownload = searchParams.get('download') === '1' || searchParams.get('download') === 'true';

    if (!rawPath) {
      return NextResponse.json({ error: 'Parameter url atau path wajib disertakan' }, { status: 400 });
    }

    if (/^https?:\/\//i.test(rawPath)) {
      return NextResponse.json(
        { error: 'Parameter url/path tidak boleh berupa URL eksternal.' },
        { status: 400 }
      );
    }

    let bucket = searchParams.get('bucket') || '';
    let filePath = rawPath.trim();

    if (filePath.includes('/storage/v1/object/')) {
      const cleanUrl = filePath.split('?')[0];
      const matches = cleanUrl.match(/\/storage\/v1\/object\/(?:public|authenticated|sign)\/([^/]+)\/(.+)/);
      if (matches) {
        bucket = matches[1];
        filePath = decodeURIComponent(matches[2]);
      }
    }

    if (filePath.includes('..')) {
      return NextResponse.json({ error: 'Path tidak valid.' }, { status: 400 });
    }

    const candidateBuckets = bucket
      ? [bucket, 'simkerda-documents', 'otda_documents']
      : ['simkerda-documents', 'otda_documents'];

    const uniqueBuckets = Array.from(new Set(candidateBuckets));

    for (const b of uniqueBuckets) {
      try {
        const { data: blobData, error: downloadError } = await supabase.storage.from(b).download(filePath);
        if (!downloadError && blobData) {
          const mimeType = blobData.type || (customFileName.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
          return new Response(blobData, {
            headers: {
              'Content-Type': mimeType,
              'Content-Disposition': isDownload
                ? `attachment; filename="${encodeURIComponent(customFileName)}"`
                : `inline; filename="${encodeURIComponent(customFileName)}"`,
              'Cache-Control': 'private, no-store',
            },
          });
        }

        const { data: signedData, error: signError } = await supabase.storage.from(b).createSignedUrl(filePath, 3600);
        if (!signError && signedData?.signedUrl) {
          return NextResponse.redirect(signedData.signedUrl);
        }
      } catch (storageErr) {
        console.warn(`Error trying bucket ${b}:`, storageErr);
      }
    }

    return NextResponse.json(
      { error: 'Berkas tidak ditemukan pada penyimpanan cloud', path: filePath },
      { status: 404 }
    );
  } catch (error: any) {
    console.error('Storage download proxy exception:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal mengunduh dokumen' },
      { status: 500 }
    );
  }
}