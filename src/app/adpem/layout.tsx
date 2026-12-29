import React from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';

export default function AdpemLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
