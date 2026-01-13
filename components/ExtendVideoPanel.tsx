import React, { useState } from 'react';
import type { ImagePrompt, ImageFile } from '../types';
import type { ThemeStyles } from '../themes';
import Spinner from './Spinner';
import { generateExtensionPrompt } from '../services/geminiService';

interface ExtendVideoPanelProps {
  videoInfo: ImagePrompt;
  sceneImage: ImageFile;
  onExtend: (imageId: string, prompt: string) => Promise<void>;
  onClose: () => void;
  t: (key: any) => string;
  themeStyles: ThemeStyles;
}

const ExtendVideoPanel: React.FC<ExtendVideoPanelProps> = ({ videoInfo, sceneImage, onExtend, onClose, t, themeStyles }) => {
  const [prompt, setPrompt] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isExtending, setIsExtending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSuggestPrompt = async () => {
    setIsSuggesting(true);
    setError(null);
    try {
      const suggestedPrompt = await generateExtensionPrompt(sceneImage, videoInfo.originalEnglishPrompt);
      setPrompt(suggestedPrompt);
    } catch (e: any) {
      setError(e.message || 'Error generating suggestion.');
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleExtend = async () => {
    if (!prompt.trim()) return;
    setIsExtending(true);
    setError(null);
    try {
      await onExtend(videoInfo.imageId, prompt);
      onClose(); // Close modal on success
    } catch (e: any) {
      setError(e.message || 'Error extending video.');
    } finally {
      setIsExtending(false);
    }
  };

  const buttonClasses = themeStyles.button;

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-500/80 border border-red-700 text-white px-4 py-3 rounded-md" role="alert">
          <p>{error}</p>
        </div>
      )}

      <div className="flex items-start space-x-4">
        <img src={sceneImage.preview} alt="Scene Thumbnail" className="w-24 h-24 object-cover rounded-md" />
        <div>
          <p className="text-sm text-gray-400">Original Prompt (English):</p>
          <p className="text-sm font-mono p-2 bg-black/20 rounded-md">{videoInfo.originalEnglishPrompt}</p>
        </div>
      </div>
      
      <div>
        <label htmlFor="extension-prompt" className="block text-sm font-medium text-gray-300 mb-2">
          {t('extendPromptLabel')}
        </label>
        <textarea
          id="extension-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={4}
          className="w-full bg-gray-900/50 text-sm text-gray-200 resize-none border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"
          placeholder={t('extendPromptPlaceholder')}
        />
      </div>

      <button
        onClick={handleSuggestPrompt}
        disabled={isSuggesting || isExtending}
        className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors bg-gray-600 hover:bg-gray-700`}
      >
        {isSuggesting ? <><Spinner /><span className='ml-2'>{t('suggestingPromptButton')}</span></> : t('suggestPromptButton')}
      </button>

      <button
        onClick={handleExtend}
        disabled={!prompt.trim() || isSuggesting || isExtending}
        className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${buttonClasses}`}
      >
        {isExtending ? <><Spinner /><span className='ml-2'>{t('extendingButton')}</span></> : t('extendVideoButton')}
      </button>

    </div>
  );
};

export default ExtendVideoPanel;