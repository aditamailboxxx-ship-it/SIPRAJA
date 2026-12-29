'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PortalHubOtdaRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/otda');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#071526] text-white flex items-center justify-center font-sans">
      <div className="text-center space-y-3">
        <div className="w-12 h-12 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-300 font-bold">Mengarahkan ke Sub-Portal Otda...</p>
      </div>
    </div>
  );
}
