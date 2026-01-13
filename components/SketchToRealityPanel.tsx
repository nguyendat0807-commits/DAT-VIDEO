
import React from 'react';
import type { ThemeStyles } from '../themes';
import type { ImageFile, VideoSettings, SketchToRealityState } from '../types';
import SimpleImageUploader from './SimpleImageUploader';
import Spinner from './Spinner';
import { generateSketchFromImage, generateTransitionVideo, generateSketchToRealityPrompt } from '../services/geminiService';
import VideoPlayer from './VideoPlayer';

interface SketchToRealityPanelProps {
  t: (key: any, vars?: Record<string, string | number>) => string;
  themeStyles: ThemeStyles;
  videoSettings: VideoSettings;
  state: SketchToRealityState;
  onStateChange: (newState: SketchToRealityState) => void;
}

const suggestions = [
    'sketchToRealityPrompt1',
    'sketchToRealityPrompt2',
    'sketchToRealityPrompt3',
    'sketchToRealityPrompt4',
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


const SketchToRealityPanel: React.FC<SketchToRealityPanelProps> = ({ t, themeStyles, videoSettings, state, onStateChange }) => {

    const handleGenerateSketch = async () => {
        if (!state.originalImage) return;
        onStateChange({ ...state, stage: 'editing', error: null });
        try {
            // Here "renderedImage" state will store the "sketch"
            const sketchBase64 = await generateSketchFromImage(state.originalImage);
            const sketchFile = base64ToImageFile(sketchBase64, `sketch_${state.originalImage.file.name}`);
            onStateChange({ ...state, renderedImage: sketchFile, stage: 'preview' });
        } catch (e: any) {
            console.error("Failed to generate sketch from image:", e);
            onStateChange({ ...state, error: e.message || "Failed to generate sketch.", stage: 'upload' });
        }
    };
    
    const handleGenerateVideo = async () => {
        if (!state.originalImage || !state.renderedImage || !state.prompt.trim()) return;
        onStateChange({ ...state, stage: 'generating_video', error: null, generatedVideo: null });
        try {
            // Start Image = Sketch (renderedImage), End Image = Real (originalImage)
            const result = await generateTransitionVideo(state.prompt, state.renderedImage, state.originalImage, videoSettings, '720p');
            onStateChange({ ...state, generatedVideo: result, stage: 'result' });
        } catch (e: any) {
            console.error("Failed to generate sketch to reality video:", e);
            onStateChange({ ...state, error: e.message || "Failed to generate video.", stage: 'preview' });
        }
    };

    const handleUpscale = async () => {
        if (!state.originalImage || !state.renderedImage || !state.prompt.trim()) return;
        onStateChange({ ...state, isUpscaling: true, error: null });
        try {
            // Start Image = Sketch (renderedImage), End Image = Real (originalImage)
            const result = await generateTransitionVideo(state.prompt, state.renderedImage, state.originalImage, videoSettings, '1080p');
            onStateChange({ ...state, generatedVideo: result, isUpscaling: false });
        } catch (e: any) {
            console.error("Failed to upscale sketch to reality video:", e);
            onStateChange({ ...state, error: e.message || "Failed to upscale video.", isUpscaling: false });
        }
    };

    const handleSuggestPrompt = async () => {
        if (!state.originalImage) return;
        onStateChange({ ...state, isSuggesting: true, error: null });
        try {
            const suggestedPrompt = await generateSketchToRealityPrompt(state.originalImage);
            onStateChange({ ...state, prompt: suggestedPrompt, isSuggesting: false });
        } catch (e: any) {
            console.error("Failed to suggest prompt:", e);
            onStateChange({ ...state, isSuggesting: false, error: e.message || "Failed to suggest prompt." });
        }
    };
    
    const handleClear = () => {
        if (state.originalImage) URL.revokeObjectURL(state.originalImage.preview);
        if (state.renderedImage) URL.revokeObjectURL(state.renderedImage.preview);
        if (state.generatedVideo) URL.revokeObjectURL(state.generatedVideo.url);
        onStateChange({
            stage: 'upload',
            originalImage: null,
            renderedImage: null,
            prompt: '',
            generatedVideo: null,
            isSuggesting: false,
            isUpscaling: false,
            error: null,
        });
    };

    const buttonClasses = themeStyles.button;
    const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';

    const { stage, originalImage, renderedImage, prompt, generatedVideo, error, isSuggesting } = state;
    const isProcessing = stage === 'editing' || stage === 'generating_video' || isSuggesting;
    
    const renderContent = () => {
        switch (stage) {
            case 'upload':
            case 'editing':
                return (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
                        <div className={`lg:col-span-5 flex flex-col gap-6 p-6 rounded-lg ${themeStyles.panelBg}`}>
                            <div className="flex-grow min-h-0">
                                <SimpleImageUploader image={originalImage} onImageChange={(image) => onStateChange({ ...state, originalImage: image })} label={t('sketchToRealityImageLabel')} t={t} />
                            </div>
                            <div className="mt-auto pt-4">
                                <button onClick={handleGenerateSketch} disabled={!originalImage || isProcessing} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${buttonClasses}`}>
                                    {stage === 'editing' ? <><Spinner /><span className='ml-2'>{t('sketchToRealityRenderingImage')}</span></> : t('sketchToRealityRenderImageButton')}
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
                                <label htmlFor="sketch-prompt" className="block text-sm font-medium text-gray-300 mb-2">{t('sketchToRealityPromptLabel')}</label>
                                <textarea id="sketch-prompt" value={prompt} onChange={(e) => onStateChange({ ...state, prompt: e.target.value })} rows={5} className="w-full bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2" placeholder={t('sketchToRealityPromptPlaceholder')} />
                                <button
                                    onClick={handleSuggestPrompt}
                                    disabled={isProcessing}
                                    className={`mt-2 w-full text-white px-3 py-2 text-sm rounded-md flex items-center justify-center transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed ${secondaryButtonClasses}`}
                                >
                                    {isSuggesting ? <><Spinner /><span className='ml-2'>{t('sketchToRealitySuggesting')}</span></> : t('sketchToRealitySuggestButton')}
                                </button>
                                <div className="mt-2"><p className="text-xs text-gray-400 mb-1">{t('promptSuggestionsLabel')}</p><div className="flex flex-wrap gap-1">{suggestions.map(key => (<button key={key} onClick={() => onStateChange({ ...state, prompt: t(key) })} className="px-2 py-1 text-xs text-gray-200 bg-gray-700/50 hover:bg-gray-600/50 rounded-full">{t(key)}</button>))}</div></div>
                            </div>

                            <div className="mt-auto space-y-2 pt-4">
                                <button onClick={handleGenerateVideo} disabled={isProcessing || !prompt.trim()} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 ${buttonClasses}`}>
                                    {stage === 'generating_video' ? <><Spinner /><span className='ml-2'>{t('generatingButton')}</span></> : t('sketchToRealityGenerateVideoButton')}
                                </button>
                                <button onClick={handleClear} disabled={isProcessing} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center ${secondaryButtonClasses}`}>{t('clearAndRestartButton')}</button>
                            </div>
                        </div>
                        <div className={`lg:col-span-8 grid grid-cols-2 gap-4 items-center p-4 rounded-lg bg-black/30`}>
                            <div><h4 className="text-sm font-semibold text-center mb-2">{t('sketchToRealityOriginalSketch')}</h4><img src={originalImage?.preview} alt="Original Real Image" className="w-full h-auto object-contain rounded-md border border-white/20"/></div>
                            <div><h4 className="text-sm font-semibold text-center mb-2">{t('sketchToRealityRenderedImage')}</h4><img src={renderedImage?.preview} alt="Generated Sketch" className="w-full h-auto object-contain rounded-md border border-white/20"/></div>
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
                                <a href={generatedVideo!.url} download={`sketch_to_reality_${Date.now()}.mp4`} className={`w-full text-center text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors bg-green-700 hover:bg-green-800`}>{t('downloadVideoButton')}</a>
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
            <h3 className="text-xl font-semibold text-white mb-4">{t('sketchToRealityTitle')}</h3>
            {error && <div className="max-w-xl mx-auto bg-red-500/20 text-red-300 text-sm p-3 rounded-md mb-4">{error}</div>}
            {renderContent()}
        </div>
    );
};

export default SketchToRealityPanel;
