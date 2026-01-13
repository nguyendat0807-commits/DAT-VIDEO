
import React, { useEffect } from 'react';
import type { ThemeStyles } from '../themes';
import type { ImageFile, GeneratedVideo, VideoSettings, ConstructionTimelapseState } from '../types';
import SimpleImageUploader from './SimpleImageUploader';
import Spinner from './Spinner';
import { generateEmptySiteImage, generateTransitionVideo, translateTextToEnglish } from '../services/geminiService';
import VideoPlayer from './VideoPlayer';

interface ConstructionTimelapsePanelProps {
  t: (key: any, vars?: Record<string, string | number>) => string;
  themeStyles: ThemeStyles;
  videoSettings: VideoSettings;
  state: ConstructionTimelapseState;
  onStateChange: (newState: ConstructionTimelapseState) => void;
}

const base64ToImageFile = (base64Data: string, fileName: string): ImageFile => {
    const mimeType = 'image/jpeg';
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: mimeType });
    const file = new File([blob], fileName, { type: mimeType });

    return {
        id: `${fileName}-${Date.now()}`,
        file: file,
        preview: URL.createObjectURL(blob),
    };
};

const ConstructionTimelapsePanel: React.FC<ConstructionTimelapsePanelProps> = ({ t, themeStyles, videoSettings, state, onStateChange }) => {

    useEffect(() => {
        if (!state.prompt) {
            onStateChange({ ...state, prompt: t('constructionTimelapseDefaultPrompt') });
        }
    }, [state.prompt, onStateChange, t, state]);

    const handleGenerateEmptySite = async () => {
        if (!state.originalImage) return;
        onStateChange({ ...state, stage: 'generating_empty', error: null });
        try {
            const emptySiteBase64 = await generateEmptySiteImage(state.originalImage);
            const emptySiteFile = base64ToImageFile(emptySiteBase64, `empty_site_${state.originalImage.file.name}`);
            onStateChange({ ...state, emptySiteImage: emptySiteFile, stage: 'preview' });
        } catch (e: any) {
            console.error("Failed to generate empty site:", e);
            onStateChange({ ...state, error: e.message || "Failed to generate empty site.", stage: 'upload' });
        }
    };

    const handleGenerateVideo = async () => {
        if (!state.originalImage || !state.emptySiteImage || !state.prompt.trim()) return;
        onStateChange({ ...state, stage: 'generating_video', error: null, generatedVideo: null });
        try {
            const englishPrompt = await translateTextToEnglish(state.prompt);
            const result = await generateTransitionVideo(englishPrompt, state.emptySiteImage, state.originalImage, videoSettings, '720p');
            onStateChange({ ...state, generatedVideo: result, stage: 'result' });
        } catch (e: any) {
            console.error("Failed to generate construction timelapse:", e);
            onStateChange({ ...state, error: e.message || "Failed to generate video.", stage: 'preview' });
        }
    };

    const handleUpscale = async () => {
        if (!state.originalImage || !state.emptySiteImage || !state.prompt.trim()) return;
        onStateChange({ ...state, isUpscaling: true, error: null });
        try {
            const englishPrompt = await translateTextToEnglish(state.prompt);
            const result = await generateTransitionVideo(englishPrompt, state.emptySiteImage, state.originalImage, videoSettings, '1080p');
            onStateChange({ ...state, generatedVideo: result, isUpscaling: false });
        } catch (e: any) {
            console.error("Failed to upscale construction timelapse:", e);
            onStateChange({ ...state, error: e.message || "Failed to upscale video.", isUpscaling: false });
        }
    };
    
    const handleClear = () => {
        if (state.originalImage) URL.revokeObjectURL(state.originalImage.preview);
        if (state.emptySiteImage) URL.revokeObjectURL(state.emptySiteImage.preview);
        if (state.generatedVideo) URL.revokeObjectURL(state.generatedVideo.url);
        onStateChange({
            stage: 'upload',
            originalImage: null,
            emptySiteImage: null,
            prompt: t('constructionTimelapseDefaultPrompt'),
            generatedVideo: null,
            isUpscaling: false,
            error: null,
        });
    };

    const buttonClasses = themeStyles.button;
    const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';

    const { stage, originalImage, emptySiteImage, prompt, generatedVideo, error } = state;
    const isProcessing = stage === 'generating_empty' || stage === 'generating_video';

    const renderContent = () => {
        switch (stage) {
            case 'upload':
            case 'generating_empty':
                return (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
                        <div className={`lg:col-span-5 flex flex-col gap-6 p-6 rounded-lg ${themeStyles.panelBg}`}>
                            <div className="flex-grow min-h-0">
                                <SimpleImageUploader
                                    image={originalImage}
                                    onImageChange={(image) => onStateChange({ ...state, originalImage: image })}
                                    label={t('constructionTimelapseImageLabel')}
                                    t={t}
                                />
                            </div>
                            <div className="mt-auto pt-4">
                                <button onClick={handleGenerateEmptySite} disabled={!originalImage || isProcessing} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${buttonClasses}`}>
                                    {stage === 'generating_empty' ? <><Spinner /><span className='ml-2'>{t('constructionTimelapseGeneratingEmpty')}</span></> : t('constructionTimelapseGenerateEmptyButton')}
                                </button>
                            </div>
                        </div>
                        <div className={`lg:col-span-7 flex items-center justify-center p-4 rounded-lg bg-black/30`}>
                            <div className="text-center text-gray-500"><svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg><p className="mt-2">{t('videoClipsPlaceholder')}</p></div>
                        </div>
                    </div>
                );

            case 'preview':
            case 'generating_video':
                return (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
                        <div className={`lg:col-span-4 flex flex-col gap-6 p-6 rounded-lg overflow-y-auto ${themeStyles.panelBg}`}>
                            <div>
                                <label htmlFor="construction-prompt" className="block text-sm font-medium text-gray-300 mb-2">{t('constructionTimelapsePromptLabel')}</label>
                                <textarea id="construction-prompt" value={prompt} onChange={(e) => onStateChange({ ...state, prompt: e.target.value })} rows={6} className="w-full bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2" placeholder={t('constructionTimelapsePromptPlaceholder')} />
                            </div>
                            <div className="mt-auto space-y-2 pt-4">
                                <button onClick={handleGenerateVideo} disabled={isProcessing || !prompt.trim()} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${buttonClasses}`}>
                                    {stage === 'generating_video' ? <><Spinner /><span className='ml-2'>{t('generatingButton')}</span></> : t('constructionTimelapseGenerateVideoButton')}
                                </button>
                                <button onClick={handleClear} disabled={isProcessing} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${secondaryButtonClasses}`}>{t('clearAndRestartButton')}</button>
                            </div>
                        </div>
                        <div className={`lg:col-span-8 grid grid-cols-2 gap-4 items-center p-4 rounded-lg bg-black/30`}>
                            <div><h4 className="text-sm font-semibold text-center mb-2">{t('constructionTimelapseEmptyImage')}</h4><img src={emptySiteImage?.preview} alt="Empty Site" className="w-full h-auto object-contain rounded-md border border-white/20"/></div>
                            <div><h4 className="text-sm font-semibold text-center mb-2">{t('constructionTimelapseOriginalImage')}</h4><img src={originalImage?.preview} alt="Completed Building" className="w-full h-auto object-contain rounded-md border border-white/20"/></div>
                        </div>
                    </div>
                );

            case 'result':
                 return (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
                        <div className={`lg:col-span-4 flex flex-col gap-6 p-6 rounded-lg ${themeStyles.panelBg}`}>
                             <div className="mt-auto space-y-2 pt-4">
                                <button onClick={handleGenerateVideo} disabled={isProcessing || state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${buttonClasses}`}>{t('regenerateButton')}</button>
                                <button onClick={handleUpscale} disabled={state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center bg-indigo-600 hover:bg-indigo-700`}>{state.isUpscaling ? t('upscalingButton') : t('upscaleButton')}</button>
                                <a href={generatedVideo!.url} download={`construction_timelapse_${Date.now()}.mp4`} className={`w-full text-center text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors bg-green-700 hover:bg-green-800`}>{t('downloadVideoButton')}</a>
                                <button onClick={handleClear} disabled={state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${secondaryButtonClasses}`}>{t('clearAndRestartButton')}</button>
                            </div>
                        </div>
                        <div className={`lg:col-span-8 flex items-center justify-center p-4 rounded-lg bg-black/30`}>
                            <div className="w-full h-full aspect-video bg-black rounded-lg relative">
                                <VideoPlayer src={generatedVideo!.url} autoPlay />
                                {state.isUpscaling && (
                                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white z-10">
                                        <Spinner />
                                        <p className="mt-2 text-sm font-semibold animate-pulse">{t('upscalingButton')}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
        }
    };
    
    return (
        <div className="h-[calc(100vh-150px)]">
            <h3 className="text-xl font-semibold text-white mb-4">{t('constructionTimelapseTitle')}</h3>
            {error && <div className="max-w-xl mx-auto bg-red-500/20 text-red-300 text-sm p-3 rounded-md mb-4">{error}</div>}
            {renderContent()}
        </div>
    );
};

export default ConstructionTimelapsePanel;
