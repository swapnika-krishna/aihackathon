import React, { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

interface CampusBackgroundProps {
  currentView?: string;
}

export const CampusBackground: React.FC<CampusBackgroundProps> = ({ currentView = 'launch' }) => {
  const { settings, getPageBackground } = useTheme();
  const targetImageUrl = getPageBackground(currentView);
  const [activeImageUrl, setActiveImageUrl] = useState<string>(targetImageUrl || '/images/Ablock.jpg');
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    if (targetImageUrl && targetImageUrl !== activeImageUrl) {
      setIsTransitioning(true);
      // Preload image
      const img = new Image();
      img.src = targetImageUrl;
      img.onload = () => {
        setActiveImageUrl(targetImageUrl);
        setIsTransitioning(false);
      };
      img.onerror = () => {
        if (targetImageUrl.endsWith('.webp')) {
          const fallback = targetImageUrl.replace('.webp', '.jpg');
          setActiveImageUrl(fallback);
        } else {
          setActiveImageUrl(targetImageUrl);
        }
        setIsTransitioning(false);
      };
    }
  }, [targetImageUrl, activeImageUrl]);

  if (!settings.isBgEnabled || !targetImageUrl) {
    return null;
  }

  // Calculate adaptive overlay for optimum contrast and readability in all themes
  const getOverlayBackground = () => {
    const userOpacity = settings.overlayOpacity || 0.35;
    
    if (settings.theme === 'light') {
      // Light theme: high-contrast clean white frost overlay
      const lightOpacity = Math.min(0.92, Math.max(0.75, userOpacity + 0.45));
      return `rgba(255, 255, 255, ${lightOpacity})`;
    }

    // Dark theme: deep rich slate/zinc backdrop so text is always 100% sharp
    const darkOpacity = Math.min(0.92, Math.max(0.72, userOpacity + 0.40));
    switch (settings.overlayTint) {
      case 'emerald':
        return `rgba(4, 20, 15, ${darkOpacity})`;
      case 'cyan':
        return `rgba(6, 20, 28, ${darkOpacity})`;
      case 'slate':
        return `rgba(15, 23, 42, ${darkOpacity})`;
      case 'zinc':
      default:
        return `rgba(9, 9, 11, ${darkOpacity})`;
    }
  };

  const currentDisplayUrl = activeImageUrl || targetImageUrl;

  return (
    <div 
      aria-hidden="true" 
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
    >
      {/* Crisp Clear Campus Image Layer */}
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 ease-in-out ${
          isTransitioning ? 'opacity-90 scale-[1.02]' : 'opacity-100 scale-100'
        }`}
        style={{
          backgroundImage: `url("${currentDisplayUrl}")`,
          filter: settings.blurAmount > 0 ? `blur(${settings.blurAmount}px)` : 'none',
          transformOrigin: 'center center',
        }}
      />

      {/* Adaptive High-Contrast Protective Overlay for crystal-clear readability */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          backgroundColor: getOverlayBackground(),
        }}
      />

      {/* Additional subtle gradient shield for header and content zones */}
      <div 
        className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
          settings.theme === 'light'
            ? 'bg-gradient-to-b from-white/60 via-transparent to-white/80'
            : 'bg-gradient-to-b from-zinc-950/70 via-transparent to-zinc-950/80'
        }`} 
      />
    </div>
  );
};
