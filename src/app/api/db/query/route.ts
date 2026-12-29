import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/localdb/query';
import { claimsFromRequest, isSameOrigin } from '@/lib/localdb/request';
import type { QuerySpec } from '@/lib/localdb/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!isSameOrigin(req) || !(req.headers.get('content-type') || '').includes('application/json')) {
    return NextResponse.json({ error: { message: 'Permintaan ditolak.', code: 'FORBIDDEN' } }, { status: 403 });
  }
  let spec: QuerySpec;
  try {
    spec = (await req.json()) as QuerySpec;
  } catch {
    return NextResponse.json(
      { data: null, error: { message: 'Body JSON tidak valid.', details: null, hint: null, code: 'PGRST100' }, count: null },
      { status: 400 }
    );
  }
  const claims = await claimsFromRequest(req);
  const result = await executeQuery(spec, claims);
  return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
