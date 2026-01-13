
import React from 'react';
import type { ThemeStyles } from '../themes';
import type { VideoSettings, TextToVideoState } from '../types';
import Spinner from './Spinner';
import { generateVideoFromText } from '../services/geminiService';
import VideoPlayer from './VideoPlayer';

interface TextToVideoPanelProps {
  t: (key: any) => string;
  themeStyles: ThemeStyles;
  videoSettings: VideoSettings;
  state: TextToVideoState;
  onStateChange: (newState: TextToVideoState) => void;
}

const TextToVideoPanel: React.FC<TextToVideoPanelProps> = ({ t, themeStyles, videoSettings, state, onStateChange }) => {
    
    const handleGenerate = async () => {
        if (!state.prompt.trim()) return;
        onStateChange({ ...state, isGenerating: true, error: null, generatedVideo: null });
        try {
            const result = await generateVideoFromText(state.prompt, videoSettings, '720p');
            onStateChange({ ...state, isGenerating: false, generatedVideo: result });
        } catch (e: any) {
            console.error("Failed to generate text to video:", e);
            onStateChange({ ...state, isGenerating: false, error: e.message || "Failed to generate video." });
        }
    };

    const handleUpscale = async () => {
        if (!state.prompt.trim()) return;
        onStateChange({ ...state, isUpscaling: true, error: null });
        try {
            const result = await generateVideoFromText(state.prompt, videoSettings, '1080p');
            onStateChange({ ...state, isUpscaling: false, generatedVideo: result });
        } catch (e: any) {
            console.error("Failed to upscale text to video:", e);
            onStateChange({ ...state, isUpscaling: false, error: e.message || "Failed to upscale video." });
        }
    };

    const handleClear = () => {
        onStateChange({
            prompt: '',
            generatedVideo: null,
            isGenerating: false,
            isUpscaling: false,
            error: null,
        });
    };

    const buttonClasses = themeStyles.button;
    const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';
    const isDisabled = !state.prompt.trim() || state.isGenerating || state.isUpscaling;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-150px)]">
            {/* Left Column: Controls */}
            <div className={`lg:col-span-5 flex flex-col gap-6 p-6 rounded-lg overflow-y-auto ${themeStyles.panelBg}`}>
                {state.error && <div className="bg-red-500/20 text-red-300 text-sm p-3 rounded-md">{state.error}</div>}
                
                <div className="flex-grow flex flex-col">
                    <label htmlFor="text-to-video-prompt" className="block text-sm font-medium text-gray-300 mb-2">
                        {t('textToVideoPromptLabel')}
                    </label>
                    <textarea
                        id="text-to-video-prompt"
                        value={state.prompt}
                        onChange={(e) => onStateChange({ ...state, prompt: e.target.value })}
                        rows={10}
                        className="w-full flex-grow bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"
                        placeholder={t('textToVideoPromptPlaceholder')}
                    />
                </div>

                <div className="mt-auto space-y-2 pt-4">
                    <button
                        onClick={handleGenerate}
                        disabled={isDisabled}
                        className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${buttonClasses}`}
                    >
                        {state.isGenerating ? <><Spinner /><span className='ml-2'>{t('generatingButton')}</span></> : t('textToVideoGenerateButton')}
                    </button>
                    {state.generatedVideo && (
                         <button onClick={handleClear} disabled={state.isGenerating || state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${secondaryButtonClasses}`}>{t('clearAndRestartButton')}</button>
                    )}
                </div>
            </div>

            {/* Right Column: Preview/Result */}
            <div className={`lg:col-span-7 flex flex-col items-center justify-center p-4 rounded-lg bg-black/30`}>
                {state.generatedVideo ? (
                    <div className="w-full h-full space-y-4">
                        <div className="aspect-video bg-black rounded-lg flex-grow relative">
                            <VideoPlayer src={state.generatedVideo.url} autoPlay />
                             {state.isUpscaling && (
                                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white z-10">
                                    <Spinner />
                                    <p className="mt-2 text-sm font-semibold animate-pulse">{t('upscalingButton')}</p>
                                </div>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <button onClick={handleGenerate} disabled={state.isGenerating || state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${buttonClasses}`}>{t('regenerateButton')}</button>
                            <button onClick={handleUpscale} disabled={state.isGenerating || state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center bg-indigo-600 hover:bg-indigo-700`}>{state.isUpscaling ? t('upscalingButton') : t('upscaleButton')}</button>
                            <a href={state.generatedVideo.url} download={`text_to_video_${Date.now()}.mp4`} className={`w-full text-center text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors bg-green-700 hover:bg-green-800`}>{t('downloadVideoButton')}</a>
                        </div>
                    </div>
                ) : (
                    <div className="text-center text-gray-500">
                        <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                        <p className="mt-2">{t('videoClipsPlaceholder')}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TextToVideoPanel;
