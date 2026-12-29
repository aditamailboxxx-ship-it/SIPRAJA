import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export default function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const sizeClasses = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-3xl',
    xl: 'text-5xl md:text-6xl',
  };

  return (
    <span className={`font-extrabold inline-block select-none tracking-tight ${sizeClasses[size]} ${className}`}>
      <span className="text-white drop-shadow-sm">SIP</span>
      <span className="bg-gradient-to-br from-[#FDE68A] via-[#FBBF24] to-[#EA580C] bg-clip-text text-transparent drop-shadow-sm">
        RAJA
      </span>
    </span>
  );
}

export { BrandLogo };
