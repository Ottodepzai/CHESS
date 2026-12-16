import { useEffect, useState } from 'react';
import type { StudioConfig } from '../types/chess';
import {
  loadSavedConfigSync,
  saveStudioConfig,
  subscribeStudioConfig,
} from '../utils/configStorage';
import { SettingsHubView } from './SettingsHubView';

export function OptionsPageApp() {
  const [config, setConfig] = useState<StudioConfig>(loadSavedConfigSync);

  useEffect(() => {
    return subscribeStudioConfig((next) => setConfig(next));
  }, []);

  const handleUpdate = (next: StudioConfig) => {
    setConfig(next);
    saveStudioConfig(next);
  };

  return <SettingsHubView config={config} onChangeConfig={handleUpdate} initialSection="settings" />;
}
