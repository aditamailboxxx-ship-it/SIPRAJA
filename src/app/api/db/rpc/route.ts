import { NextResponse } from 'next/server';
import { executeRpc } from '@/lib/localdb/rpc';
import { claimsFromRequest, isSameOrigin } from '@/lib/localdb/request';
import type { RpcSpec } from '@/lib/localdb/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!isSameOrigin(req) || !(req.headers.get('content-type') || '').includes('application/json')) {
    return NextResponse.json({ error: { message: 'Permintaan ditolak.', code: 'FORBIDDEN' } }, { status: 403 });
  }
  let spec: RpcSpec;
  try {
    spec = (await req.json()) as RpcSpec;
  } catch {
    return NextResponse.json(
      { data: null, error: { message: 'Body JSON tidak valid.', details: null, hint: null, code: 'PGRST100' }, count: null },
      { status: 400 }
    );
  }
  const claims = await claimsFromRequest(req);
  const result = await executeRpc(spec, claims);
  return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
