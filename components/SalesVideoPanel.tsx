
import React from 'react';
import type { ThemeStyles } from '../themes';
import type { VideoSettings, SalesVideoState } from '../types';
import SimpleImageUploader from './SimpleImageUploader';
import Spinner from './Spinner';
import { generateSalesVideo } from '../services/geminiService';
import VideoPlayer from './VideoPlayer';

interface SalesVideoPanelProps {
  t: (key: any, vars?: Record<string, string | number>) => string;
  themeStyles: ThemeStyles;
  videoSettings: VideoSettings;
  state: SalesVideoState;
  onStateChange: (newState: SalesVideoState) => void;
}

const poses = [
    { key: 'salesVideoPoseStanding', value: 'standing and introducing' },
    { key: 'salesVideoPoseSitting', value: 'sitting next to the product' },
    { key: 'salesVideoPoseWalking', value: 'walking naturally' },
    { key: 'salesVideoPoseHolding', value: 'holding the product' },
    { key: 'salesVideoPoseUsing', value: 'using the product' },
    { key: 'salesVideoPosePointing', value: 'pointing at the product' },
];

const SalesVideoPanel: React.FC<SalesVideoPanelProps> = ({ t, themeStyles, videoSettings, state, onStateChange }) => {

    const handleGenerate = async () => {
        if (!state.characterImage || !state.productImage || !state.prompt.trim() || !state.pose) return;
        onStateChange({ ...state, isGenerating: true, error: null, generatedVideo: null });
        try {
            const result = await generateSalesVideo(
                state.characterImage,
                state.productImage,
                state.prompt,
                state.dialogue,
                state.pose,
                videoSettings,
                '720p'
            );
            onStateChange({ ...state, isGenerating: false, generatedVideo: result });
        } catch (e: any) {
            console.error("Failed to generate sales video:", e);
            onStateChange({ ...state, isGenerating: false, error: e.message || "Failed to generate video." });
        }
    };

    const handleUpscale = async () => {
        if (!state.characterImage || !state.productImage || !state.prompt.trim() || !state.pose) return;
        onStateChange({ ...state, isUpscaling: true, error: null });
        try {
            const result = await generateSalesVideo(
                state.characterImage,
                state.productImage,
                state.prompt,
                state.dialogue,
                state.pose,
                videoSettings,
                '1080p'
            );
            onStateChange({ ...state, isUpscaling: false, generatedVideo: result });
        } catch (e: any) {
            console.error("Failed to upscale sales video:", e);
            onStateChange({ ...state, isUpscaling: false, error: e.message || "Failed to upscale video." });
        }
    };

    const handleClear = () => {
        onStateChange({
            characterImage: null,
            productImage: null,
            prompt: '',
            dialogue: '',
            pose: 'standing and introducing',
            generatedVideo: null,
            isGenerating: false,
            isUpscaling: false,
            error: null,
        });
    };

    const buttonClasses = themeStyles.button;
    const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';
    const isDisabled = !state.characterImage || !state.productImage || !state.prompt.trim() || state.isGenerating || state.isUpscaling;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-150px)]">
            {/* Left Column: Controls */}
            <div className={`lg:col-span-5 flex flex-col gap-6 p-6 rounded-lg overflow-y-auto ${themeStyles.panelBg}`}>
                {state.error && <div className="bg-red-500/20 text-red-300 text-sm p-3 rounded-md">{state.error}</div>}

                <div className="grid grid-cols-2 gap-4 min-h-0">
                    <div className="h-48">
                        <SimpleImageUploader
                            image={state.characterImage}
                            onImageChange={(image) => onStateChange({ ...state, characterImage: image })}
                            label={t('salesVideoCharacterLabel')}
                            t={t}
                        />
                    </div>
                    <div className="h-48">
                        <SimpleImageUploader
                            image={state.productImage}
                            onImageChange={(image) => onStateChange({ ...state, productImage: image })}
                            label={t('salesVideoProductLabel')}
                            t={t}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">{t('salesVideoPoseLabel')}</label>
                    <div className="flex flex-wrap gap-2">
                        {poses.map((p) => (
                            <button
                                key={p.key}
                                onClick={() => onStateChange({ ...state, pose: p.value })}
                                className={`px-3 py-1.5 text-xs rounded-md transition-colors border ${state.pose === p.value ? 'bg-red-600 border-red-600 text-white' : 'bg-black/30 border-gray-600 text-gray-300 hover:border-gray-400'}`}
                            >
                                {t(p.key)}
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <label htmlFor="sales-prompt" className="block text-sm font-medium text-gray-300 mb-2">{t('salesVideoPromptLabel')}</label>
                    <textarea
                        id="sales-prompt"
                        value={state.prompt}
                        onChange={(e) => onStateChange({ ...state, prompt: e.target.value })}
                        rows={3}
                        className="w-full bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500"
                        placeholder={t('salesVideoPromptPlaceholder')}
                    />
                </div>

                <div>
                    <label htmlFor="sales-dialogue" className="block text-sm font-medium text-gray-300 mb-2">{t('salesVideoDialogueLabel')}</label>
                    <textarea
                        id="sales-dialogue"
                        value={state.dialogue}
                        onChange={(e) => onStateChange({ ...state, dialogue: e.target.value })}
                        rows={2}
                        className="w-full bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500"
                    />
                </div>

                <div className="mt-auto space-y-2 pt-4">
                    <button
                        onClick={handleGenerate}
                        disabled={isDisabled}
                        className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${buttonClasses}`}
                    >
                        {state.isGenerating ? <><Spinner /><span className='ml-2'>{t('generatingButton')}</span></> : t('salesVideoGenerateButton')}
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
                            <a href={state.generatedVideo.url} download={`sales_video_${Date.now()}.mp4`} className={`w-full text-center text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors bg-green-700 hover:bg-green-800`}>{t('downloadVideoButton')}</a>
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

export default SalesVideoPanel;
