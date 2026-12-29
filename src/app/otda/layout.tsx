import React from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';

export default function OtdaLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
