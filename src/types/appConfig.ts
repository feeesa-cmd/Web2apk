export type OrientationMode = 'portrait' | 'landscape' | 'sensor';
export type IconStyle = 'monogram' | 'geometric' | 'uploaded';
export type ActivePage = 'studio' | 'html-code';

export interface AppConfig {
  appName: string;
  shortName: string;
  targetUrl: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  organizationName: string;
  accentColor: string;
  splashBackground: string;
  orientation: OrientationMode;
  iconStyle: IconStyle;
  iconText: string;
  uploadedIconDataUrl: string | null;
  androidOptions: {
    enableZoom: boolean;
    pullToRefresh: boolean;
    hardwareAcceleration: boolean;
    offlineFallback: boolean;
    fullscreen: boolean;
    statusBarLightText: boolean;
  };
  iosOptions: {
    fullScreenWebClip: boolean;
    isRemovable: boolean;
    precomposedIcon: boolean;
    statusBarStyle: 'black-translucent' | 'black' | 'default';
    includeShortcutRecipe: boolean;
  };
}

export interface PresetTemplate {
  id: string;
  label: string;
  category: string;
  config: Partial<AppConfig>;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  appName: 'Pulse Reader',
  shortName: 'Pulse',
  targetUrl: 'https://news.ycombinator.com',
  packageId: 'com.appforge.pulsereader',
  versionName: '1.0.0',
  versionCode: 1,
  organizationName: 'AppForge Studio',
  accentColor: '#2563EB',
  splashBackground: '#0F172A',
  orientation: 'portrait',
  iconStyle: 'monogram',
  iconText: 'PR',
  uploadedIconDataUrl: null,
  androidOptions: {
    enableZoom: false,
    pullToRefresh: true,
    hardwareAcceleration: true,
    offlineFallback: true,
    fullscreen: false,
    statusBarLightText: true,
  },
  iosOptions: {
    fullScreenWebClip: true,
    isRemovable: true,
    precomposedIcon: true,
    statusBarStyle: 'black-translucent',
    includeShortcutRecipe: true,
  },
};

export const PRESET_TEMPLATES: PresetTemplate[] = [
  {
    id: 'editorial',
    label: 'Editorial Reader',
    category: 'Publishing',
    config: {
      appName: 'Pulse Reader',
      shortName: 'Pulse',
      targetUrl: 'https://news.ycombinator.com',
      packageId: 'com.appforge.pulsereader',
      accentColor: '#2563EB',
      splashBackground: '#0F172A',
      iconStyle: 'monogram',
      iconText: 'PR',
      orientation: 'portrait',
    },
  },
  {
    id: 'commerce',
    label: 'Storefront App',
    category: 'Commerce',
    config: {
      appName: 'Northline Shop',
      shortName: 'Northline',
      targetUrl: 'https://example-store.com',
      packageId: 'com.northline.storefront',
      accentColor: '#0F766E',
      splashBackground: '#042F2E',
      iconStyle: 'geometric',
      iconText: 'NL',
      orientation: 'portrait',
    },
  },
  {
    id: 'console',
    label: 'Ops Console',
    category: 'SaaS Tool',
    config: {
      appName: 'MetricDesk',
      shortName: 'MetricDesk',
      targetUrl: 'https://console.example.io',
      packageId: 'io.metricdesk.mobile',
      accentColor: '#4F46E5',
      splashBackground: '#1E1B4B',
      iconStyle: 'geometric',
      iconText: 'MD',
      orientation: 'sensor',
    },
  },
  {
    id: 'media',
    label: 'Studio Portfolio',
    category: 'Showcase',
    config: {
      appName: 'Kinetix Folio',
      shortName: 'Kinetix',
      targetUrl: 'https://studio.example.org',
      packageId: 'org.kinetix.folio',
      accentColor: '#DC2626',
      splashBackground: '#18181B',
      iconStyle: 'monogram',
      iconText: 'KF',
      orientation: 'portrait',
    },
  },
];
