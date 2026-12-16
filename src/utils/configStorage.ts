import { DEFAULT_STUDIO_CONFIG, type StudioConfig } from '../types/chess';

export const STORAGE_KEY = 'chesshv3_studio_config_v1';

interface MinimalChromeApi {
  storage?: {
    local?: {
      get: (keys: string[], cb: (items: Record<string, unknown>) => void) => void;
      set: (items: Record<string, unknown>, cb?: () => void) => void;
    };
    onChanged?: {
      addListener: (
        cb: (changes: Record<string, { newValue?: unknown }>, areaName: string) => void
      ) => void;
      removeListener: (
        cb: (changes: Record<string, { newValue?: unknown }>, areaName: string) => void
      ) => void;
    };
  };
  runtime?: {
    id?: string;
    getURL?: (path: string) => string;
    openOptionsPage?: () => void;
  };
  tabs?: {
    create?: (props: { url: string }) => void;
  };
  windows?: {
    getCurrent?: (cb: (win: { id?: number }) => void) => void;
  };
  sidePanel?: {
    open?: (options: { windowId: number }) => Promise<void>;
  };
}

export function getChromeApi(): MinimalChromeApi | null {
  const g = globalThis as unknown as { chrome?: MinimalChromeApi };
  if (g.chrome && g.chrome.runtime) {
    return g.chrome;
  }
  return null;
}

export function isRunningAsExtension(): boolean {
  const api = getChromeApi();
  return Boolean(api?.runtime?.id);
}

export function normalizeConfig(raw: Partial<StudioConfig> | null | undefined): StudioConfig {
  if (!raw) return DEFAULT_STUDIO_CONFIG;
  return {
    ...DEFAULT_STUDIO_CONFIG,
    ...raw,
    arrowColors:
      Array.isArray(raw.arrowColors) && raw.arrowColors.length === 5
        ? (raw.arrowColors as [string, string, string, string, string])
        : DEFAULT_STUDIO_CONFIG.arrowColors,
  };
}

export function loadSavedConfigSync(): StudioConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_CONFIG;
    return normalizeConfig(JSON.parse(raw) as Partial<StudioConfig>);
  } catch {
    return DEFAULT_STUDIO_CONFIG;
  }
}

export function saveStudioConfig(next: StudioConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  const api = getChromeApi();
  if (api?.storage?.local) {
    api.storage.local.set({ [STORAGE_KEY]: next });
  }
}

export function subscribeStudioConfig(onChange: (next: StudioConfig) => void): () => void {
  const api = getChromeApi();

  // Initial async hydration from chrome.storage.local when inside Edge Extension
  if (api?.storage?.local) {
    api.storage.local.get([STORAGE_KEY], (items) => {
      if (items && items[STORAGE_KEY]) {
        const hydrated = normalizeConfig(items[STORAGE_KEY] as Partial<StudioConfig>);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(hydrated));
        onChange(hydrated);
      }
    });
  }

  const onWindowStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        onChange(normalizeConfig(JSON.parse(e.newValue) as Partial<StudioConfig>));
      } catch {
        // Ignore malformed JSON
      }
    }
  };

  const onChromeStorage = (
    changes: Record<string, { newValue?: unknown }>,
    areaName: string
  ) => {
    if (areaName === 'local' && changes[STORAGE_KEY]?.newValue) {
      onChange(normalizeConfig(changes[STORAGE_KEY].newValue as Partial<StudioConfig>));
    }
  };

  window.addEventListener('storage', onWindowStorage);
  api?.storage?.onChanged?.addListener(onChromeStorage);

  return () => {
    window.removeEventListener('storage', onWindowStorage);
    api?.storage?.onChanged?.removeListener(onChromeStorage);
  };
}
