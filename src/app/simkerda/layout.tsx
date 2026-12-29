import React from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';

export default function SimkerdaLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
