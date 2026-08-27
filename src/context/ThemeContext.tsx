import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type AppTheme = 'dark' | 'light';

export interface CampusBackgroundPreset {
  id: string;
  name: string;
  category: string;
  url: string;
  thumbnail: string;
  pageRecommendation?: string;
}

export interface WebpageBackgroundConfig {
  key: string;
  title: string;
  description: string;
  defaultUrl: string;
  presetName: string;
}

export const WEBPAGE_BACKGROUND_CONFIGS: WebpageBackgroundConfig[] = [
  {
    key: 'launch',
    title: 'Portal Launch & Gateway',
    description: 'A Block - Vignan Main Building & University Grand Entrance',
    defaultUrl: '/images/Ablock.webp',
    presetName: 'A Block (Vignan Main Building)',
  },
  {
    key: 'login',
    title: 'Campus Portal Login',
    description: 'H Block - Aryabhatta Bhavan Academic Complex',
    defaultUrl: '/images/hblock.webp',
    presetName: 'H Block (Aryabhatta Bhavan)',
  },
  {
    key: 'register',
    title: 'Student Registration',
    description: 'U Block - Sri Visweswarayya Bhavan Dome Complex',
    defaultUrl: '/images/ublock.webp',
    presetName: 'U Block (Sri Visweswarayya Bhavan)',
  },
  {
    key: 'student-dashboard',
    title: 'Student Dashboard',
    description: 'A Block - Main University Complex & Quad',
    defaultUrl: '/images/Ablock.webp',
    presetName: 'A Block (Campus Promenade)',
  },
  {
    key: 'submit-complaint',
    title: 'Submit Complaint',
    description: 'H Block - Aryabhatta Bhavan Innovation & Lab Wing',
    defaultUrl: '/images/hblock.webp',
    presetName: 'H Block (Aryabhatta Bhavan)',
  },
  {
    key: 'track-complaint',
    title: 'Live SLA Tracker',
    description: 'U Block - Sri Visweswarayya Bhavan Grand Wing',
    defaultUrl: '/images/ublock.webp',
    presetName: 'U Block (Sri Visweswarayya Bhavan)',
  },
  {
    key: 'my-complaints',
    title: 'Complaint History & Archive',
    description: 'NTR Vignan Central Library & Student Knowledge Center',
    defaultUrl: '/images/library.webp',
    presetName: 'NTR Vignan Library',
  },
  {
    key: 'profile',
    title: 'Student Profile & Security',
    description: 'NTR Vignan Central Library & Student Affairs Pavilion',
    defaultUrl: '/images/library.webp',
    presetName: 'NTR Vignan Library',
  },
  {
    key: 'admin-dashboard',
    title: 'Campus Administration',
    description: 'A Block - Executive University Governance Block',
    defaultUrl: '/images/Ablock.webp',
    presetName: 'A Block (Administration Block)',
  },
  {
    key: 'admin-complaints',
    title: 'Manage Campus Complaints',
    description: 'H Block - Aryabhatta Bhavan Academic & Labs Wing',
    defaultUrl: '/images/hblock.webp',
    presetName: 'H Block (Aryabhatta Bhavan)',
  },
];

export const CAMPUS_BACKGROUND_PRESETS: CampusBackgroundPreset[] = [
  {
    id: 'preset-ablock',
    name: 'A Block (Vignan Main Building)',
    category: 'University Main Facade',
    url: '/images/Ablock.webp',
    thumbnail: '/images/Ablock.webp',
    pageRecommendation: 'Portal Launch, Dashboard & Administration',
  },
  {
    id: 'preset-hblock',
    name: 'H Block (Aryabhatta Bhavan)',
    category: 'Academic & Engineering Complex',
    url: '/images/hblock.webp',
    thumbnail: '/images/hblock.webp',
    pageRecommendation: 'Login & Complaint Submission',
  },
  {
    id: 'preset-ublock',
    name: 'U Block (Sri Visweswarayya Bhavan)',
    category: 'Classical Dome Architecture',
    url: '/images/ublock.webp',
    thumbnail: '/images/ublock.webp',
    pageRecommendation: 'Registration & Live SLA Tracker',
  },
  {
    id: 'preset-library',
    name: 'NTR Vignan Central Library',
    category: 'Knowledge & Student Resource Center',
    url: '/images/library.webp',
    thumbnail: '/images/library.webp',
    pageRecommendation: 'Complaint Archive & Student Profile',
  },
];

export interface CustomCampusImage {
  id: string;
  name: string;
  dataUrl: string;
  uploadedAt: string;
  targetPage?: string; // 'all' or specific page key
}

export interface ThemeSettings {
  theme: AppTheme;
  isBgEnabled: boolean;
  usePerWebpageBackgrounds: boolean; // Enables distinct blurred campus background for each webpage
  bgImageUrl: string; // Global fallback
  pageBackgrounds: Record<string, string>; // Custom or per-page selected background
  selectedPresetId?: string;
  blurAmount: number; // in pixels (e.g. 6, 12, 16, 24)
  overlayOpacity: number; // 0.2 to 0.95
  overlayTint: 'slate' | 'emerald' | 'cyan' | 'zinc';
}

const DEFAULT_PAGE_BACKGROUNDS: Record<string, string> = WEBPAGE_BACKGROUND_CONFIGS.reduce(
  (acc, item) => ({
    ...acc,
    [item.key]: item.defaultUrl,
  }),
  {} as Record<string, string>
);

const DEFAULT_SETTINGS: ThemeSettings = {
  theme: 'dark',
  isBgEnabled: true,
  usePerWebpageBackgrounds: true,
  bgImageUrl: WEBPAGE_BACKGROUND_CONFIGS[0].defaultUrl,
  pageBackgrounds: { ...DEFAULT_PAGE_BACKGROUNDS },
  selectedPresetId: 'preset-launch',
  blurAmount: 0,
  overlayOpacity: 0.30,
  overlayTint: 'zinc',
};

const THEME_STORAGE_KEY = 'civicmind_theme_settings_v10';
const CUSTOM_IMAGES_STORAGE_KEY = 'civicmind_custom_campus_images_v2';

interface ThemeContextType {
  settings: ThemeSettings;
  customImages: CustomCampusImage[];
  updateSettings: (partial: Partial<ThemeSettings>) => void;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
  setBgImage: (url: string, presetId?: string) => void;
  setPageSpecificBackground: (pageKey: string, url: string) => void;
  setUsePerWebpageBackgrounds: (enabled: boolean) => void;
  getPageBackground: (pageKey?: string) => string;
  setIsBgEnabled: (enabled: boolean) => void;
  setBlurAmount: (blur: number) => void;
  setOverlayOpacity: (opacity: number) => void;
  setOverlayTint: (tint: 'slate' | 'emerald' | 'cyan' | 'zinc') => void;
  addCustomImage: (name: string, dataUrl: string, targetPage?: string) => CustomCampusImage;
  removeCustomImage: (id: string) => void;
  resetThemeSettings: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<ThemeSettings>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          pageBackgrounds: {
            ...DEFAULT_PAGE_BACKGROUNDS,
            ...(parsed.pageBackgrounds || {}),
          },
        };
      }
    } catch (e) {
      console.warn('Failed to parse theme settings from localStorage', e);
    }
    return DEFAULT_SETTINGS;
  });

  const [customImages, setCustomImages] = useState<CustomCampusImage[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_IMAGES_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to parse custom images from localStorage', e);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('Failed to save theme settings to localStorage', e);
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_IMAGES_STORAGE_KEY, JSON.stringify(customImages));
    } catch (e) {
      console.warn('Failed to save custom images to localStorage', e);
    }
  }, [customImages]);

  // Apply theme class to html element
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-dark', 'theme-light', 'theme-midnight', 'theme-emerald');
    root.classList.add(`theme-${settings.theme}`);
    if (settings.theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
  }, [settings.theme]);

  const updateSettings = (partial: Partial<ThemeSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const setTheme = (theme: AppTheme) => {
    updateSettings({ theme });
  };

  const toggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const setBgImage = (url: string, presetId?: string) => {
    updateSettings({
      bgImageUrl: url,
      selectedPresetId: presetId,
      isBgEnabled: true,
    });
  };

  const setPageSpecificBackground = (pageKey: string, url: string) => {
    setSettings((prev) => ({
      ...prev,
      isBgEnabled: true,
      pageBackgrounds: {
        ...prev.pageBackgrounds,
        [pageKey]: url,
      },
    }));
  };

  const setUsePerWebpageBackgrounds = (usePerWebpageBackgrounds: boolean) => {
    updateSettings({ usePerWebpageBackgrounds });
  };

  const getPageBackground = (pageKey?: string): string => {
    if (!settings.isBgEnabled) return '';
    if (settings.usePerWebpageBackgrounds && pageKey) {
      if (settings.pageBackgrounds[pageKey]) {
        return settings.pageBackgrounds[pageKey];
      }
      if (DEFAULT_PAGE_BACKGROUNDS[pageKey]) {
        return DEFAULT_PAGE_BACKGROUNDS[pageKey];
      }
      // Normalize any admin sub-views if not directly specified
      const normalizedKey = pageKey.startsWith('admin-') ? 'admin-dashboard' : pageKey;
      if (settings.pageBackgrounds[normalizedKey]) {
        return settings.pageBackgrounds[normalizedKey];
      }
      if (DEFAULT_PAGE_BACKGROUNDS[normalizedKey]) {
        return DEFAULT_PAGE_BACKGROUNDS[normalizedKey];
      }
    }
    return settings.bgImageUrl || DEFAULT_SETTINGS.bgImageUrl;
  };

  const setIsBgEnabled = (isBgEnabled: boolean) => {
    updateSettings({ isBgEnabled });
  };

  const setBlurAmount = (blurAmount: number) => {
    updateSettings({ blurAmount });
  };

  const setOverlayOpacity = (overlayOpacity: number) => {
    updateSettings({ overlayOpacity });
  };

  const setOverlayTint = (overlayTint: 'slate' | 'emerald' | 'cyan' | 'zinc') => {
    updateSettings({ overlayTint });
  };

  const addCustomImage = (name: string, dataUrl: string, targetPage?: string): CustomCampusImage => {
    const newImage: CustomCampusImage = {
      id: `custom-campus-${Date.now()}`,
      name: name || `Campus Photo ${customImages.length + 1}`,
      dataUrl,
      uploadedAt: new Date().toISOString(),
      targetPage: targetPage || 'all',
    };
    const updated = [newImage, ...customImages];
    setCustomImages(updated);

    if (targetPage && targetPage !== 'all') {
      setPageSpecificBackground(targetPage, dataUrl);
    } else {
      setBgImage(dataUrl, newImage.id);
    }
    return newImage;
  };

  const removeCustomImage = (id: string) => {
    setCustomImages((prev) => prev.filter((img) => img.id !== id));
    if (settings.selectedPresetId === id) {
      setBgImage(CAMPUS_BACKGROUND_PRESETS[0].url, CAMPUS_BACKGROUND_PRESETS[0].id);
    }
  };

  const resetThemeSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <ThemeContext.Provider
      value={{
        settings,
        customImages,
        updateSettings,
        setTheme,
        toggleTheme,
        setBgImage,
        setPageSpecificBackground,
        setUsePerWebpageBackgrounds,
        getPageBackground,
        setIsBgEnabled,
        setBlurAmount,
        setOverlayOpacity,
        setOverlayTint,
        addCustomImage,
        removeCustomImage,
        resetThemeSettings,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
