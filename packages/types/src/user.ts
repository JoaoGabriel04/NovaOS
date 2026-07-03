export type ThemeMode = 'light' | 'dark';

export type WallpaperFit = 'fill' | 'fit' | 'center' | 'stretch' | 'tile';

export interface UserPreferences {
  theme: ThemeMode;
  accentColor: string;
  wallpaperId: string | null;
  wallpaperFit: WallpaperFit;
  reducedMotion: boolean;
  nightLight: boolean;
  taskbarAlignment: 'center' | 'left';
}

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  hasPin: boolean;
  preferences: UserPreferences;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
}

export interface OobeState {
  completed: boolean;
  step:
    | 'welcome'
    | 'language'
    | 'keyboard'
    | 'region'
    | 'accessibility'
    | 'license'
    | 'account'
    | 'security-questions'
    | 'avatar'
    | 'theme'
    | 'wallpaper'
    | 'privacy'
    | 'finishing';
}
