


import React from 'react';
import type { ThemeStyles } from '../themes';
import type { ImageFile, GeneratedVideo, VideoSettings, FurniturePopInState, FurniturePopInStage } from '../types';
import SimpleImageUploader from './SimpleImageUploader';
import Spinner from './Spinner';
import { removeFurnitureFromImage, getFurnitureAnimationPrompt, generateTransitionVideo } from '../services/geminiService';
import VideoPlayer from './VideoPlayer';

interface FurniturePopInPanelProps {
  t: (key: any, vars?: Record<string, string | number>) => string;
  themeStyles: ThemeStyles;
  videoSettings: VideoSettings;
  state: FurniturePopInState;
  onStateChange: (newState: FurniturePopInState) => void;
}

type AnimationStyle = 'fly-in' | 'rise-up' | 'explode' | 'zigzag';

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

const FurniturePopInPanel: React.FC<FurniturePopInPanelProps> = ({ t, themeStyles, videoSettings, state, onStateChange }) => {

    const handleAnalyze = async () => {
        if (!state.originalImage) return;
        onStateChange({ ...state, stage: 'analyzing', error: null });
        try {
            const emptyRoomBase64 = await removeFurnitureFromImage(state.originalImage);
            const emptyRoomFile = base64ToImageFile(emptyRoomBase64, `empty_${state.originalImage.file.name}`);
            onStateChange({ ...state, emptyRoomImage: emptyRoomFile, stage: 'preview' });
        } catch (e: any) {
            console.error("Failed to analyze and remove furniture:", e);
            onStateChange({ ...state, error: e.message || "Failed to analyze image.", stage: 'upload' });
        }
    };
    
    const handleGenerate = async () => {
        if (!state.originalImage || !state.emptyRoomImage || !state.prompt.trim()) return;
        onStateChange({ ...state, stage: 'generating', error: null, generatedVideo: null });
        try {
            const result = await generateTransitionVideo(state.prompt, state.emptyRoomImage, state.originalImage, videoSettings, '720p');
            onStateChange({ ...state, generatedVideo: result, stage: 'result' });
        } catch (e: any) {
            console.error("Failed to generate furniture video:", e);
            onStateChange({ ...state, error: e.message || "Failed to generate video.", stage: 'preview' });
        }
    };

    const handleUpscale = async () => {
        if (!state.originalImage || !state.emptyRoomImage || !state.prompt.trim()) return;
        onStateChange({ ...state, isUpscaling: true, error: null });
        try {
            const result = await generateTransitionVideo(state.prompt, state.emptyRoomImage, state.originalImage, videoSettings, '1080p');
            onStateChange({ ...state, generatedVideo: result, isUpscaling: false });
        } catch (e: any) {
            console.error("Failed to upscale furniture video:", e);
            onStateChange({ ...state, error: e.message || "Failed to upscale video.", isUpscaling: false });
        }
    };

    const handleSelectStyle = (style: AnimationStyle) => {
        const newPrompt = getFurnitureAnimationPrompt(style);
        onStateChange({ ...state, prompt: newPrompt });
    };
    
    const handleClear = () => {
        if (state.originalImage) URL.revokeObjectURL(state.originalImage.preview);
        if (state.emptyRoomImage) URL.revokeObjectURL(state.emptyRoomImage.preview);
        if (state.generatedVideo) URL.revokeObjectURL(state.generatedVideo.url);
        onStateChange({
            stage: 'upload',
            originalImage: null,
            emptyRoomImage: null,
            prompt: '',
            generatedVideo: null,
            isUpscaling: false,
            error: null,
        });
    };

    const buttonClasses = themeStyles.button;
    const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';

    const renderContent = () => {
        const { stage, originalImage, emptyRoomImage, prompt, generatedVideo } = state;

        switch (stage) {
            case 'upload':
            case 'analyzing':
                return (
                     <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
                        <div className={`lg:col-span-5 flex flex-col gap-6 p-6 rounded-lg ${themeStyles.panelBg}`}>
                            {/* Fixed height to prevent pushing button off screen */}
                            <div className="h-48 flex-shrink-0">
                                <SimpleImageUploader
                                    image={originalImage}
                                    onImageChange={(image) => onStateChange({ ...state, originalImage: image })}
                                    label={t('furniturePopInUpload')}
                                    t={t}
                                />
                            </div>
                            <div className="mt-auto">
                                <button
                                    onClick={handleAnalyze}
                                    disabled={!originalImage || stage === 'analyzing'}
                                    className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${buttonClasses}`}
                                >
                                    {stage === 'analyzing' ? <><Spinner /><span className='ml-2'>{t('furniturePopInAnalyzing')}</span></> : t('furniturePopInAnalyzeButton')}
                                </button>
                            </div>
                        </div>
                        <div className={`lg:col-span-7 flex flex-col items-center justify-center p-4 rounded-lg bg-black/30`}>
                            <div className="text-center text-gray-500">
                                <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                <p className="mt-2">{t('videoClipsPlaceholder')}</p>
                            </div>
                        </div>
                    </div>
                );
            case 'preview':
            case 'generating':
                return (
                     <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
                        <div className={`lg:col-span-4 flex flex-col gap-6 p-6 rounded-lg overflow-y-auto ${themeStyles.panelBg}`}>
                            <h4 className="text-lg font-semibold text-center mb-2">{t('furniturePopInChooseStyle')}</h4>
                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => handleSelectStyle('fly-in')} className={`w-full text-sm text-white px-3 py-2 rounded-md transition-colors ${secondaryButtonClasses}`}>{t('furniturePopInStyleFlyIn')}</button>
                                <button onClick={() => handleSelectStyle('rise-up')} className={`w-full text-sm text-white px-3 py-2 rounded-md transition-colors ${secondaryButtonClasses}`}>{t('furniturePopInStyleRiseUp')}</button>
                                <button onClick={() => handleSelectStyle('explode')} className={`w-full text-sm text-white px-3 py-2 rounded-md transition-colors ${secondaryButtonClasses}`}>{t('furniturePopInStyleExplode')}</button>
                                <button onClick={() => handleSelectStyle('zigzag')} className={`w-full text-sm text-white px-3 py-2 rounded-md transition-colors ${secondaryButtonClasses}`}>{t('furniturePopInStyleZigzag')}</button>
                            </div>
                             <div>
                                <label htmlFor="furniture-prompt" className="block text-sm font-medium text-gray-300 mb-2">{t('furniturePopInPromptLabel')}</label>
                                <textarea id="furniture-prompt" value={prompt} onChange={(e) => onStateChange({ ...state, prompt: e.target.value })} rows={4} className="flex-grow w-full bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500"/>
                            </div>
                             <div className="mt-auto space-y-2 pt-4">
                                <button onClick={handleGenerate} disabled={!prompt.trim() || stage === 'generating'} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${buttonClasses}`}>
                                    {stage === 'generating' ? <><Spinner /><span className='ml-2'>{t('generatingButton')}</span></> : t('furniturePopInGenerateVideo')}
                                </button>
                                <button onClick={handleClear} disabled={stage === 'generating'} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${secondaryButtonClasses}`}>{t('clearAndRestartButton')}</button>
                            </div>
                        </div>
                        <div className={`lg:col-span-8 grid grid-cols-2 gap-4 items-center p-4 rounded-lg bg-black/30`}>
                            <div>
                                <h4 className="text-sm font-semibold text-center mb-2">{t('furniturePopInEmptyRoomImage')}</h4>
                                {/* Reduced height to h-48 to prevent 9:16 images from taking too much vertical space */}
                                <img src={emptyRoomImage?.preview} alt="Empty Room" className="w-full h-48 object-contain rounded-md border border-white/20 mx-auto"/>
                            </div>
                             <div>
                                <h4 className="text-sm font-semibold text-center mb-2">{t('furniturePopInOriginalImage')}</h4>
                                {/* Reduced height to h-48 to prevent 9:16 images from taking too much vertical space */}
                                <img src={originalImage?.preview} alt="Original" className="w-full h-48 object-contain rounded-md border border-white/20 mx-auto"/>
                            </div>
                        </div>
                    </div>
                );
            case 'result':
                return (
                    <div className="max-w-4xl mx-auto p-6 rounded-lg space-y-4">
                        <div className="aspect-video bg-black rounded-lg relative">
                            {generatedVideo && <VideoPlayer src={generatedVideo.url} autoPlay />}
                            {state.isUpscaling && (
                                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white z-10">
                                    <Spinner />
                                    <p className="mt-2 text-sm font-semibold animate-pulse">{t('upscalingButton')}</p>
                                </div>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <button onClick={handleGenerate} disabled={state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${buttonClasses}`}>{t('regenerateButton')}</button>
                            <button onClick={handleUpscale} disabled={state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center bg-indigo-600 hover:bg-indigo-700`}>{state.isUpscaling ? t('upscalingButton') : t('upscaleButton')}</button>
                            <a href={generatedVideo!.url} download={`furniture_popin_${Date.now()}.mp4`} className={`w-full text-center text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors bg-green-700 hover:bg-green-800`}>{t('downloadVideoButton')}</a>
                        </div>
                        <button onClick={handleClear} disabled={state.isUpscaling} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${secondaryButtonClasses}`}>{t('clearAndRestartButton')}</button>
                    </div>
                );
        }
    };

    return (
        <div className="h-[calc(100vh-150px)]">
            {state.error && <div className="max-w-xl mx-auto bg-red-500/20 text-red-300 text-sm p-3 rounded-md mb-4">{state.error}</div>}
            {renderContent()}
        </div>
    );
};

export default FurniturePopInPanel;