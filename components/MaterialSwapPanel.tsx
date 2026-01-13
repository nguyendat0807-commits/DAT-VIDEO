
import React from 'react';
import type { ThemeStyles } from '../themes';
import type { ImageFile, VideoSettings, MaterialSwapState } from '../types';
import SimpleImageUploader from './SimpleImageUploader';
import Spinner from './Spinner';
import { swapMaterialOnImage, generateTransitionVideo } from '../services/geminiService';
import VideoPlayer from './VideoPlayer';

interface MaterialSwapPanelProps {
  t: (key: any, vars?: Record<string, string | number>) => string;
  themeStyles: ThemeStyles;
  videoSettings: VideoSettings;
  state: MaterialSwapState;
  onStateChange: (newState: MaterialSwapState) => void;
}

const suggestions = [
    'materialSwapPrompt1',
    'materialSwapPrompt2',
    'materialSwapPrompt3',
    'materialSwapPrompt4',
];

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

const MaterialSwapPanel: React.FC<MaterialSwapPanelProps> = ({ t, themeStyles, videoSettings, state, onStateChange }) => {

    const handleApplyChange = async () => {
        if (!state.originalImage || !state.prompt.trim()) return;
        onStateChange({ ...state, stage: 'editing', error: null });
        try {
            const editedImageBase64 = await swapMaterialOnImage(state.originalImage, state.prompt);
            const editedImageFile = base64ToImageFile(editedImageBase64, `edited_${state.originalImage.file.name}`);
            onStateChange({ ...state, editedImage: editedImageFile, stage: 'preview' });
        } catch (e: any) {
            console.error("Failed to apply material swap:", e);
            onStateChange({ ...state, error: e.message || "Failed to edit image.", stage: 'upload' });
        }
    };

    const handleGenerateVideo = async () => {
        if (!state.originalImage || !state.editedImage || !state.prompt.trim()) return;
        onStateChange({ ...state, stage: 'generating_video', error: null, generatedVideo: null });
        try {
            const videoPrompt = `A smooth transition showing the following change: ${state.prompt}`;
            const result = await generateTransitionVideo(videoPrompt, state.originalImage, state.editedImage, videoSettings, '720p');
            onStateChange({ ...state, generatedVideo: result, stage: 'result' });
        } catch (e: any) {
            console.error("Failed to generate material swap video:", e);
            onStateChange({ ...state, error: e.message || "Failed to generate video.", stage: 'preview' });
        }
    };

    const handleUpscale = async () => {
        if (!state.originalImage || !state.editedImage || !state.prompt.trim()) return;
        onStateChange({ ...state, isUpscaling: true, error: null });
        try {
            const videoPrompt = `A smooth transition showing the following change: ${state.prompt}`;
            const result = await generateTransitionVideo(videoPrompt, state.originalImage, state.editedImage, videoSettings, '1080p');
            onStateChange({ ...state, generatedVideo: result, isUpscaling: false });
        } catch (e: any) {
             console.error("Failed to upscale material swap video:", e);
            onStateChange({ ...state, isUpscaling: false, error: e.message || "Failed to upscale video." });
        }
    };
    
    const handleClear = () => {
        if (state.originalImage) URL.revokeObjectURL(state.originalImage.preview);
        if (state.editedImage) URL.revokeObjectURL(state.editedImage.preview);
        if (state.generatedVideo) URL.revokeObjectURL(state.generatedVideo.url);
        onStateChange({
            stage: 'upload',
            originalImage: null,
            editedImage: null,
            prompt: '',
            generatedVideo: null,
            isUpscaling: false,
            error: null,
        });
    };

    const buttonClasses = themeStyles.button;
    const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';

    const { stage, originalImage, editedImage, prompt, generatedVideo, error } = state;
    const isProcessing = stage === 'editing' || stage === 'generating_video';

    const renderContent = () => {
        switch (stage) {
            case 'upload':
            case 'editing':
                return (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
                        <div className={`lg:col-span-5 flex flex-col gap-6 p-6 rounded-lg ${themeStyles.panelBg}`}>
                            <div className="flex-grow min-h-0">
                                <SimpleImageUploader
                                    image={originalImage}
                                    onImageChange={(image) => onStateChange({ ...state, originalImage: image })}
                                    label={t('materialSwapImageLabel')}
                                    t={t}
                                />
                            </div>
                            <div>
                                <label htmlFor="material-swap-prompt" className="block text-sm font-medium text-gray-300 mb-2">{t('materialSwapPromptLabel')}</label>
                                <textarea id="material-swap-prompt" value={prompt} onChange={(e) => onStateChange({ ...state, prompt: e.target.value })} rows={5} className="w-full bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2" placeholder={t('materialSwapPromptPlaceholder')} />
                                <div className="mt-2"><p className="text-xs text-gray-400 mb-1">{t('promptSuggestionsLabel')}</p><div className="flex flex-wrap gap-1">{suggestions.map(key => (<button key={key} onClick={() => onStateChange({ ...state, prompt: t(key) })} className="px-2 py-1 text-xs text-gray-200 bg-gray-700/50 hover:bg-gray-600/50 rounded-full">{t(key)}</button>))}</div></div>
                            </div>
                            <div className="mt-auto pt-4">
                                <button onClick={handleApplyChange} disabled={!originalImage || !prompt.trim() || isProcessing} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${buttonClasses}`}>
                                    {stage === 'editing' ? <><Spinner /><span className='ml-2'>{t('materialSwapApplyingChange')}</span></> : t('materialSwapApplyChangeButton')}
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
                            <p className="text-sm text-gray-300">{t('materialSwapPromptLabel')}: <span className="font-semibold text-white">{prompt}</span></p>
                            <div className="mt-auto space-y-2 pt-4">
                                <button onClick={handleGenerateVideo} disabled={isProcessing} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${buttonClasses}`}>
                                    {stage === 'generating_video' ? <><Spinner /><span className='ml-2'>{t('generatingButton')}</span></> : t('materialSwapGenerateVideoButton')}
                                </button>
                                <button onClick={handleClear} disabled={isProcessing} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${secondaryButtonClasses}`}>{t('clearAndRestartButton')}</button>
                            </div>
                        </div>
                        <div className={`lg:col-span-8 grid grid-cols-2 gap-4 items-center p-4 rounded-lg bg-black/30`}>
                            <div><h4 className="text-sm font-semibold text-center mb-2">{t('materialSwapOriginalImage')}</h4><img src={originalImage?.preview} alt="Original" className="w-full h-auto object-contain rounded-md border border-white/20"/></div>
                            <div><h4 className="text-sm font-semibold text-center mb-2">{t('materialSwapEditedImage')}</h4><img src={editedImage?.preview} alt="Edited" className="w-full h-auto object-contain rounded-md border border-white/20"/></div>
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
                                <a href={generatedVideo!.url} download={`material_swap_${Date.now()}.mp4`} className={`w-full text-center text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors bg-green-700 hover:bg-green-800`}>{t('downloadVideoButton')}</a>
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
            <h3 className="text-xl font-semibold text-white mb-4">{t('materialSwapTitle')}</h3>
            {error && <div className="max-w-xl mx-auto bg-red-500/20 text-red-300 text-sm p-3 rounded-md mb-4">{error}</div>}
            {renderContent()}
        </div>
    );
};

export default MaterialSwapPanel;
