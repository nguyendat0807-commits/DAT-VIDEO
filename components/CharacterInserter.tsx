
import React, { useState } from 'react';
import type { ImageFile, ScriptAndPrompts } from '../types';
import type { ThemeStyles } from '../themes';
import Spinner from './Spinner';

interface CharacterInserterProps {
  characterImage: ImageFile | null;
  onCharacterImageChange: (image: ImageFile | null) => void;
  onGenerateCharacter: (prompt: string) => void;
  isGeneratingCharacter: boolean;
  characterScenes: string[];
  onSceneToggle: (imageId: string) => void;
  onPromptChange: (imageId: string, newPrompt: string) => void;
  updatingPrompts: { [imageId: string]: boolean };
  scriptAndPrompts: ScriptAndPrompts | null;
  images: ImageFile[];
  themeStyles: ThemeStyles;
  t: (key: any, vars?: Record<string, string | number>) => string;
  onEnlargeCharacterImage: (imageUrl: string) => void;
  mcScript?: string;
}

const CharacterInserter: React.FC<CharacterInserterProps> = ({
  characterImage,
  onCharacterImageChange,
  onGenerateCharacter,
  isGeneratingCharacter,
  characterScenes,
  onSceneToggle,
  onPromptChange,
  updatingPrompts,
  scriptAndPrompts,
  images,
  themeStyles,
  t,
  onEnlargeCharacterImage,
  mcScript,
}) => {
  const [activeTab, setActiveTab] = useState('upload');
  const [prompt, setPrompt] = useState('');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (file.type.startsWith('image/')) {
        const newImage = {
          id: `${file.name}-${file.lastModified}`,
          file,
          preview: URL.createObjectURL(file),
        };
        onCharacterImageChange(newImage);
      }
    }
  };

  const handleRemoveCharacter = () => {
    if (characterImage) {
      URL.revokeObjectURL(characterImage.preview);
    }
    onCharacterImageChange(null);
  };

  const getThumbnailUrl = (imageId: string): string => {
    return images.find(img => img.id === imageId)?.preview || '';
  };
  
  const tabButtonBase = "flex-1 py-2 text-sm font-medium transition-colors text-center";
  const tabButtonActive = "text-white border-b-2 border-red-500";
  const tabButtonInactive = "text-gray-400 border-b-2 border-transparent hover:text-white hover:border-gray-500";
  
  const isMcMode = !!mcScript?.trim();

  return (
    <div>
      <h3 className="text-lg font-semibold text-white mb-4 flex-shrink-0">{t('characterTitle')}</h3>
      
      {characterImage ? (
        <div className="relative group w-full aspect-square">
          <img
            src={characterImage.preview}
            alt="Character"
            className="w-full h-full object-cover rounded-md"
          />
          <button
            onClick={() => onEnlargeCharacterImage(characterImage.preview)}
            className="absolute top-1 left-1 bg-black/50 text-white rounded-full p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
            aria-label={t('enlargeCharacterAriaLabel')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1v4m0 0h-4m4 0l-5-5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 0h-4m4 0l-5 5" />
            </svg>
          </button>
          <button
            onClick={handleRemoveCharacter}
            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
            aria-label={t('characterRemove')}
          >
            ✕
          </button>
        </div>
      ) : (
        <>
          <div className="flex border-b border-white/20 mb-4">
            <button onClick={() => setActiveTab('upload')} className={`${tabButtonBase} ${activeTab === 'upload' ? tabButtonActive : tabButtonInactive}`}>{t('characterUploadTab')}</button>
            <button onClick={() => setActiveTab('generate')} className={`${tabButtonBase} ${activeTab === 'generate' ? tabButtonActive : tabButtonInactive}`}>{t('characterGenerateTab')}</button>
          </div>

          {activeTab === 'upload' && (
            <div>
              <label
                htmlFor="character-upload"
                className={`w-full text-center cursor-pointer text-white px-4 py-2 rounded-md transition-colors block ${themeStyles.button}`}
              >
                {t('characterUploadPrompt')}
              </label>
              <input
                id="character-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          )}

          {activeTab === 'generate' && (
            <div className="space-y-3">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={3}
                className="w-full bg-black/30 text-sm text-gray-200 resize-none border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"
                placeholder={t('characterPromptPlaceholder')}
              />
              <button
                onClick={() => onGenerateCharacter(prompt)}
                disabled={isGeneratingCharacter || !prompt.trim()}
                className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${themeStyles.button}`}
              >
                {isGeneratingCharacter ? <><Spinner /><span className="ml-2">{t('characterGeneratingButton')}</span></> : t('characterGenerateButton')}
              </button>
            </div>
          )}
        </>
      )}
      <p className="text-xs text-gray-400 mt-2 text-center">{t('characterUploadHelp')}</p>

      <div className={`mt-4 pt-4 border-t ${themeStyles.headerBorder}`}>
        <h4 className="font-semibold text-white mb-2">{t('characterScenesTitle')}</h4>
        {isMcMode && <p className="text-xs text-blue-300 mb-2">{t('characterMcModeHelpText')}</p>}
        {scriptAndPrompts && scriptAndPrompts.imagePrompts.length > 0 ? (
            <div className="max-h-48 overflow-y-auto pr-2 space-y-3">
                {scriptAndPrompts.imagePrompts.map((prompt, index) => {
                    const isUpdating = updatingPrompts[prompt.imageId] || false;
                    const isSelected = characterScenes.includes(prompt.imageId);
                    const disabled = !characterImage || isUpdating || isMcMode;

                    return (
                    <div
                        key={prompt.imageId}
                        className="p-2 bg-black/20 rounded-md"
                    >
                        <div
                            className={`flex items-center transition-colors rounded-md p-1 -m-1 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-black/40'}`}
                            onClick={() => disabled ? null : onSceneToggle(prompt.imageId)}
                        >
                            <input
                                type="checkbox"
                                checked={isSelected}
                                readOnly
                                className="form-checkbox h-5 w-5 text-red-500 bg-gray-800 border-gray-600 rounded focus:ring-red-600 pointer-events-none"
                                disabled={disabled}
                            />
                            <img src={getThumbnailUrl(prompt.imageId)} alt={`Scene ${index + 1}`} className="w-10 h-10 object-cover rounded-md mx-3" />
                            <span className={`flex-grow text-sm ${disabled ? 'text-gray-500' : 'text-gray-200'}`}>
                                {t('characterSceneLabel', { index: index + 1 })}
                            </span>
                            {isUpdating && <Spinner />}
                        </div>
                        {isSelected && (
                           <textarea
                                value={prompt.prompt}
                                onChange={(e) => {
                                    // Auto-resize height
                                    e.target.style.height = 'auto';
                                    e.target.style.height = `${e.target.scrollHeight}px`;
                                    onPromptChange(prompt.imageId, e.target.value);
                                }}
                                rows={3}
                                className="w-full mt-2 bg-black/30 text-sm text-gray-200 font-mono leading-relaxed resize-none border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"
                                placeholder={t('cardEditPromptPlaceholder')}
                            />
                        )}
                    </div>
                )})}
            </div>
        ) : (
            <div className="text-center text-sm text-gray-500 p-4 bg-black/20 rounded-md">
                {t('characterScenesPlaceholder')}
            </div>
        )}
      </div>

    </div>
  );
};

export default CharacterInserter;
