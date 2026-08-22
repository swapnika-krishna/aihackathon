import React, { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

interface CampusBackgroundProps {
  currentView?: string;
}

export const CampusBackground: React.FC<CampusBackgroundProps> = ({ currentView = 'launch' }) => {
  const { settings, getPageBackground } = useTheme();
  const [activeImageUrl, setActiveImageUrl] = useState<string>('');
  const [isTransitioning, setIsTransitioning] = useState(false);

  const targetImageUrl = getPageBackground(currentView);

  useEffect(() => {
    if (targetImageUrl && targetImageUrl !== activeImageUrl) {
      setIsTransitioning(true);
      const timer = setTimeout(() => {
        setActiveImageUrl(targetImageUrl);
        setIsTransitioning(false);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [targetImageUrl, activeImageUrl]);

  if (!settings.isBgEnabled || !targetImageUrl) {
    return null;
  }

  // Determine overlay color based on theme and tint
  const getOverlayBackground = () => {
    const opacity = settings.overlayOpacity;
    
    if (settings.theme === 'light') {
      return `rgba(255, 255, 255, ${Math.min(0.92, Math.max(0.75, opacity))})`;
    }

    switch (settings.overlayTint) {
      case 'emerald':
        return `rgba(6, 26, 20, ${opacity})`;
      case 'cyan':
        return `rgba(8, 28, 36, ${opacity})`;
      case 'slate':
        return `rgba(15, 23, 42, ${opacity})`;
      case 'zinc':
      default:
        return `rgba(9, 9, 11, ${opacity})`;
    }
  };

  const currentDisplayUrl = activeImageUrl || targetImageUrl;

  return (
    <div 
      aria-hidden="true" 
      className="fixed inset-0 pointer-events-none -z-20 overflow-hidden select-none"
    >
      {/* Crisp Clear Campus Image Layer */}
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 ease-in-out ${
          isTransitioning ? 'opacity-85 scale-[1.02]' : 'opacity-100 scale-100'
        }`}
        style={{
          backgroundImage: `url("${currentDisplayUrl}")`,
          filter: settings.blurAmount > 0 ? `blur(${settings.blurAmount}px)` : 'none',
          transformOrigin: 'center center',
        }}
      />

      {/* Adaptive Tint & Darkness Overlay for text readability */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          backgroundColor: getOverlayBackground(),
        }}
      />

      {/* Subtle vignette gradient for enhanced depth & contrast */}
      <div 
        className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
          settings.theme === 'light'
            ? 'bg-gradient-to-b from-white/10 via-transparent to-white/40'
            : 'bg-radial-gradient from-transparent via-zinc-950/10 to-zinc-950/60'
        }`} 
      />
    </div>
  );
};
