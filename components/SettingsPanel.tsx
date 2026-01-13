import React from 'react';
import type { VideoSettings } from '../types';

interface SettingsPanelProps {
  settings: VideoSettings;
  onSettingsChange: (newSettings: VideoSettings) => void;
  t: (key: any, vars?: Record<string, string>) => string;
}

const durationOptions = [8, 12, 16, 20];

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onSettingsChange, t }) => {
  
  const handleChange = (field: keyof VideoSettings, value: any) => {
    onSettingsChange({ ...settings, [field]: value });
  };
  
  const Label: React.FC<{ htmlFor: string; children: React.ReactNode }> = ({ htmlFor, children }) => (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-300 mb-2">
      {children}
    </label>
  );

  const baseInputStyles = "w-full bg-gray-900/50 border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition";

  return (
    <div className="space-y-6 text-white">
      <div>
        <Label htmlFor="aspectRatio">{t('settingsAspectRatio')}</Label>
        <select
          id="aspectRatio"
          value={settings.aspectRatio}
          onChange={(e) => handleChange('aspectRatio', e.target.value)}
          className={baseInputStyles}
        >
          <option value="16:9">16:9 (Ngang)</option>
          <option value="9:16">9:16 (Dọc)</option>
        </select>
      </div>

      <div>
        <Label htmlFor="model">{t('settingsModel')}</Label>
        <select
          id="model"
          value={settings.model}
          onChange={(e) => handleChange('model', e.target.value)}
          className={baseInputStyles}
        >
          <option value="veo-3.1-fast-generate-preview">{t('settingsModelFast')}</option>
          <option value="veo-3.1-generate-preview">{t('settingsModelQuality')}</option>
        </select>
      </div>

      <div>
        <Label htmlFor="duration">{t('settingsDuration')}</Label>
        <select
          id="duration"
          value={settings.duration}
          onChange={(e) => handleChange('duration', parseInt(e.target.value, 10))}
          className={baseInputStyles}
        >
          {durationOptions.map(d => (
            <option key={d} value={d}>{d} {t('settingsSeconds')}</option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default SettingsPanel;