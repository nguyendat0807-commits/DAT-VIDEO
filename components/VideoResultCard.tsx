


import React from 'react';
import type { ImagePrompt, GeneratedVideo, ImageFile } from '../types';
import Spinner from './Spinner';
import VideoPlayer from './VideoPlayer';
import type { ThemeStyles } from '../themes';

interface VideoResultCardProps {
  imagePrompt: ImagePrompt;
  thumbnailUrl: string;
  onGenerate: (prompt: ImagePrompt) => void;
  onAddToTimeline: (prompt: ImagePrompt) => void;
  onPromptChange: (imageId: string, newPrompt: string) => void;
  onStartExtend: (prompt: ImagePrompt) => void;
  onUpscale?: (prompt: ImagePrompt) => void; // New prop
  isGenerating: boolean;
  isBatchGenerating?: boolean;
  isUpscaling?: boolean; // New prop
  isInTimeline: boolean;
  generatedVideo?: GeneratedVideo;
  themeStyles: ThemeStyles;
  t: (key: any, vars?: Record<string, string | number>) => string;
  dialogue?: string;
  onDialogueChange: (imageId: string, newDialogue: string) => void;
  characterImage: ImageFile | null;
}

const VideoResultCard: React.FC<VideoResultCardProps> = ({
  imagePrompt,
  thumbnailUrl,
  onGenerate,
  onAddToTimeline,
  onPromptChange,
  onStartExtend,
  onUpscale,
  isGenerating,
  isBatchGenerating,
  isUpscaling,
  isInTimeline,
  generatedVideo,
  themeStyles,
  t,
  dialogue,
  onDialogueChange,
  characterImage,
}) => {
  const buttonClasses = themeStyles.button;
  const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';
  const downloadButtonClasses = 'bg-green-700 hover:bg-green-800';
  const cardBgClasses = 'bg-black/40';

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    // Auto-resize height
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
    onPromptChange(imagePrompt.imageId, e.target.value);
  };

  return (
    <div className={`rounded-lg overflow-hidden shadow-lg transition-all duration-300 flex flex-col ${cardBgClasses}`}>
      <div className="relative aspect-video bg-black">
        {generatedVideo ? (
          <VideoPlayer src={generatedVideo.url} poster={thumbnailUrl} />
        ) : (
          <img src={thumbnailUrl} alt="Thumbnail" className="w-full h-full object-cover" />
        )}
        {(isGenerating || isUpscaling) && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white">
            <Spinner />
            <p className="mt-2 text-sm font-semibold animate-pulse">{isUpscaling ? t('cardUpscaling') : t('cardGeneratingText')}</p>
            <p className="text-xs text-gray-300">{t('cardGeneratingSubtext')}</p>
          </div>
        )}
      </div>

      <div className="p-4 flex-grow flex flex-col">
        <label className="text-xs font-semibold text-gray-400 mb-1">{t('cardPromptLabel')}</label>
        <textarea
          value={imagePrompt.prompt}
          onChange={handleTextChange}
          rows={3}
          className="w-full bg-black/30 text-sm text-gray-200 font-mono leading-relaxed resize-none border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition mb-3"
          placeholder={t('cardEditPromptPlaceholder')}
        />

        {characterImage && (
            <div className="mt-1">
                <label className="text-xs font-semibold text-gray-400 mb-1">{t('realEstateHostDialogueLabel')}</label>
                <textarea
                  value={dialogue || ''}
                  onChange={(e) => onDialogueChange(imagePrompt.imageId, e.target.value)}
                  rows={2}
                  className="w-full bg-black/30 text-sm text-gray-200 font-mono leading-relaxed resize-none border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"
                  placeholder="..."
                />
            </div>
        )}


        <div className="mt-auto space-y-2 pt-3">
          {!generatedVideo && !isGenerating && (
            <button
              onClick={() => onGenerate(imagePrompt)}
              disabled={isGenerating || isBatchGenerating}
              className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed ${buttonClasses}`}
            >
              {t('cardGenerateButton')}
            </button>
          )}

          {generatedVideo && (
            <>
              <button
                onClick={() => onAddToTimeline(imagePrompt)}
                disabled={isInTimeline}
                className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed ${secondaryButtonClasses}`}
              >
                {isInTimeline ? t('cardAddedToTimeline') : t('cardAddToTimeline')}
              </button>
               <button
                onClick={() => onStartExtend(imagePrompt)}
                disabled={isGenerating || isBatchGenerating || isUpscaling}
                className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors text-sm disabled:bg-gray-500 disabled:cursor-not-allowed ${secondaryButtonClasses}`}
              >
                {t('extendVideoButton')}
              </button>
              <div className="flex space-x-2">
                <button
                  onClick={() => onGenerate(imagePrompt)}
                  disabled={isGenerating || isBatchGenerating || isUpscaling}
                  className={`flex-grow text-white px-3 py-2 rounded-md flex items-center justify-center transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed text-xs ${buttonClasses}`}
                >
                  {t('cardRegenerate')}
                </button>
                {onUpscale && (
                    <button
                        onClick={() => onUpscale(imagePrompt)}
                        disabled={isGenerating || isBatchGenerating || isUpscaling}
                        className={`flex-grow text-white px-3 py-2 rounded-md flex items-center justify-center transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed text-xs bg-indigo-600 hover:bg-indigo-700`}
                        title={t('upscaleButton')}
                    >
                        {t('upscaleButton')}
                    </button>
                )}
                <a
                  href={generatedVideo.url}
                  download={`${imagePrompt.imageId}.mp4`}
                  className={`flex-grow text-white text-center px-3 py-2 rounded-md flex items-center justify-center transition-colors text-xs ${downloadButtonClasses}`}
                >
                  {t('cardDownload')}
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoResultCard;