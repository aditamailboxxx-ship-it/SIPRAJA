'use client';

import React from 'react';
import { SimkerdaNavbar } from '@/components/simkerda/Navbar';

export interface AppHeaderProps {
  title?: string;
  subtitle?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = (props) => {
  return <SimkerdaNavbar {...props} />;
};

export default AppHeader;
