import { NextResponse } from 'next/server';
import { createClient } from '@/lib/dbServer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('get_public_simkerda_stats');
    if (error || !data) return NextResponse.json({ success: false }, { status: 503 });
    const categories = { ksdd: 0, ksdpk: 0, sinergi: 0 };
    for (const item of data.categoryBreakdown ?? []) {
      const key = String(item.badge || '').toLowerCase();
      if (key === 'ksdd' || key === 'ksdpk' || key === 'sinergi') categories[key] = Number(item.count) || 0;
    }
    return NextResponse.json({ success: true, stats: { ...data, categories, revisiAdmin: data.revisiAdmin ?? 0 } });
  } catch {
    return NextResponse.json({ success: false }, { status: 503 });
  }
}
