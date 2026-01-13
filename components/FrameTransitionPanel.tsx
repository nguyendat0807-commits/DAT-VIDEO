


import React from 'react';
import type { ThemeStyles } from '../themes';
import type { ImageFile, GeneratedVideo, VideoSettings, FrameTransitionState } from '../types';
import SimpleImageUploader from './SimpleImageUploader';
import Spinner from './Spinner';
import { generateTransitionPrompt, generateTransitionVideo } from '../services/geminiService';
import VideoPlayer from './VideoPlayer';

interface FrameTransitionPanelProps {
  t: (key: any, vars?: Record<string, string | number>) => string;
  themeStyles: ThemeStyles;
  videoSettings: VideoSettings;
  state: FrameTransitionState;
  onStateChange: (newState: FrameTransitionState) => void;
}

const FrameTransitionPanel: React.FC<FrameTransitionPanelProps> = ({ t, themeStyles, videoSettings, state, onStateChange }) => {

    const handleGenerate = async () => {
        if (!state.startImage || !state.endImage || !state.prompt.trim()) return;
        onStateChange({ ...state, isGenerating: true, error: null, generatedVideo: null });
        try {
            const result = await generateTransitionVideo(state.prompt, state.startImage, state.endImage, videoSettings, '720p');
            onStateChange({ ...state, isGenerating: false, generatedVideo: result });
        } catch (e: any) {
            console.error("Failed to generate transition video:", e);
            onStateChange({ ...state, isGenerating: false, error: e.message || "Failed to generate video." });
        }
    };

    const handleUpscale = async () => {
        if (!state.startImage || !state.endImage || !state.prompt.trim()) return;
        onStateChange({ ...state, isUpscaling: true, error: null });
        try {
            const result = await generateTransitionVideo(state.prompt, state.startImage, state.endImage, videoSettings, '1080p');
            onStateChange({ ...state, isUpscaling: false, generatedVideo: result });
        } catch (e: any) {
            console.error("Failed to upscale video:", e);
            onStateChange({ ...state, isUpscaling: false, error: e.message || "Failed to upscale video." });
        }
    };

    const handleSuggest = async () => {
        if (!state.startImage || !state.endImage || !state.prompt.trim()) return;
        onStateChange({ ...state, isSuggesting: true, error: null });
        try {
            const suggestedPrompt = await generateTransitionPrompt(state.startImage, state.endImage, state.prompt);
            onStateChange({ ...state, isSuggesting: false, prompt: suggestedPrompt });
        } catch (e: any) {
            console.error("Failed to suggest prompt:", e);
            onStateChange({ ...state, isSuggesting: false, error: e.message || "Failed to get suggestion." });
        }
    }
    
    const handleClear = () => {
        onStateChange({
            startImage: null,
            endImage: null,
            prompt: '',
            generatedVideo: null,
            isGenerating: false,
            isSuggesting: false,
            isUpscaling: false,
            error: null,
        });
    };

    const buttonClasses = themeStyles.button;
    const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';
    const hasImages = state.startImage && state.endImage;
    const isDisabled = !hasImages || !state.prompt.trim() || state.isGenerating || state.isSuggesting || state.isUpscaling;
    
    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-150px)]">
            {/* Left Column: Controls */}
            <div className={`lg:col-span-5 flex flex-col gap-4 p-6 rounded-lg overflow-y-auto ${themeStyles.panelBg}`}>
                <h3 className="text-xl font-semibold text-white flex-shrink-0 -mb-2">{t('frameTransitionTitle')}</h3>
                {state.error && <div className="bg-red-500/20 text-red-300 text-sm p-3 rounded-md flex-shrink-0">{state.error}</div>}

                {/* Compact Image Uploaders: Fixed height and side-by-side */}
                <div className="h-32 grid grid-cols-2 gap-2 flex-shrink-0">
                    <SimpleImageUploader image={state.startImage} onImageChange={(image) => onStateChange({ ...state, startImage: image })} label={t('frameTransitionStartImage')} t={t} />
                    <SimpleImageUploader image={state.endImage} onImageChange={(image) => onStateChange({ ...state, endImage: image })} label={t('frameTransitionEndImage')} t={t} />
                </div>

                {/* Spacer to push prompt and buttons to bottom */}
                <div className="flex-grow min-h-4"></div>

                <div className="flex-shrink-0">
                    <label htmlFor="transition-prompt" className="block text-sm font-medium text-gray-300 mb-2">{t('frameTransitionPromptLabel')}</label>
                    <div className="flex gap-2">
                        <textarea id="transition-prompt" value={state.prompt} onChange={(e) => onStateChange({ ...state, prompt: e.target.value })} rows={3} className="flex-grow bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500" placeholder={t('frameTransitionPromptPlaceholder')} />
                        <button onClick={handleSuggest} disabled={state.isSuggesting || !hasImages || !state.prompt.trim()} title={t('suggestPromptButton')} className={`text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${secondaryButtonClasses}`}>
                            {state.isSuggesting ? <Spinner /> : <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 3.5a1.5 1.5 0 011.5 1.5v.654c.264.08.52.182.766.303l.488-.325a1.5 1.5 0 011.898.53L16 8.44a1.5 1.5 0 01-.53 1.898l-.325.488a4.493 4.493 0 010 1.548l.325.488a1.5 1.5 0 01.53 1.898l-1.348 1.967a1.5 1.5 0 01-1.898.53l-.488-.325a4.491 4.491 0 01-1.532.606v.654a1.5 1.5 0 01-3 0v-.654a4.491 4.491 0 01-1.532-.606l-.488.325a1.5 1.5 0 01-1.898-.53L4 13.56a1.5 1.5 0 01.53-1.898l.325-.488a4.493 4.493 0 010-1.548l-.325-.488a1.5 1.5 0 01-.53-1.898l1.348-1.967a1.5 1.5 0 011.898-.53l.488.325c.246-.12.502-.223.766-.303V5A1.5 1.5 0 0110 3.5zM10 8a2 2 0 100 4 2 2 0 000-4z" /></svg>}
                        </button>
                    </div>
                </div>

                <div className="space-y-2 pt-2 flex-shrink-0">
                    <button onClick={handleGenerate} disabled={isDisabled} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${buttonClasses}`}>
                        {state.isGenerating ? <><Spinner /><span className='ml-2'>{t('generatingButton')}</span></> : t('frameTransitionGenerateVideo')}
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
                            <a href={state.generatedVideo.url} download={`transition_${Date.now()}.mp4`} className={`w-full text-center text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors bg-green-700 hover:bg-green-800`}>{t('downloadVideoButton')}</a>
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

export default FrameTransitionPanel;