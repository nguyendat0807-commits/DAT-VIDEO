
import React from 'react';
import type { ThemeStyles } from '../themes';
import type { ImageToVideoState, VideoSettings } from '../types';
import SimpleImageUploader from './SimpleImageUploader';
import Spinner from './Spinner';
import { generateVideo, translateTextToEnglish } from '../services/geminiService';
import VideoPlayer from './VideoPlayer';

interface ImageToVideoPanelProps {
  t: (key: any, vars?: Record<string, string | number>) => string;
  themeStyles: ThemeStyles;
  videoSettings: VideoSettings;
  state: ImageToVideoState;
  onStateChange: (newState: ImageToVideoState) => void;
}

const cameraMotionOptions: { [key: string]: { en: string, vi_key: string, vi_desc_key: string } } = {
    'static': { en: 'The camera is static.', vi_key: 'cameraMotionStatic', vi_desc_key: 'cameraMotionStaticDesc' },
    'pan-left': { en: 'The camera slowly pans from right to left.', vi_key: 'cameraMotionPanLeft', vi_desc_key: 'cameraMotionPanLeftDesc' },
    'pan-right': { en: 'The camera slowly pans from left to right.', vi_key: 'cameraMotionPanRight', vi_desc_key: 'cameraMotionPanRightDesc' },
    'pan-up': { en: 'The camera slowly pans up.', vi_key: 'cameraMotionPanUp', vi_desc_key: 'cameraMotionPanUpDesc' },
    'pan-down': { en: 'The camera slowly pans down.', vi_key: 'cameraMotionPanDown', vi_desc_key: 'cameraMotionPanDownDesc' },
    'orbit-left': { en: 'The camera slowly orbits counter-clockwise around the center of the scene.', vi_key: 'cameraMotionOrbitLeft', vi_desc_key: 'cameraMotionOrbitLeftDesc' },
    'orbit-right': { en: 'The camera slowly orbits clockwise around the center of the scene.', vi_key: 'cameraMotionOrbitRight', vi_desc_key: 'cameraMotionOrbitRightDesc' },
    'zoom-in': { en: 'The camera slowly zooms in on the center of the image.', vi_key: 'cameraMotionZoomIn', vi_desc_key: 'cameraMotionZoomInDesc' },
    'zoom-out': { en: 'The camera slowly zooms out from the center of the image.', vi_key: 'cameraMotionZoomOut', vi_desc_key: 'cameraMotionZoomOutDesc' },
    'dolly': { en: 'A smooth dolly shot moving forward into the scene.', vi_key: 'cameraMotionDolly', vi_desc_key: 'cameraMotionDollyDesc' },
    'crane-up': { en: 'A crane shot, moving up and away from the subject.', vi_key: 'cameraMotionCraneUp', vi_desc_key: 'cameraMotionCraneUpDesc' },
};

const ImageToVideoPanel: React.FC<ImageToVideoPanelProps> = ({ t, themeStyles, videoSettings, state, onStateChange }) => {

    const allMotionDescriptions = React.useMemo(() => 
        Object.values(cameraMotionOptions).map(({ vi_desc_key }) => t(vi_desc_key)),
        [t]
    );

    const handleCameraMotionChange = (newMotionKey: string) => {
        let currentPrompt = state.userPrompt.trim();
        for (const desc of allMotionDescriptions) {
            if (currentPrompt.endsWith(desc)) {
                currentPrompt = currentPrompt.substring(0, currentPrompt.length - desc.length).trim();
                break; 
            }
        }
        const newMotionDesc = t(cameraMotionOptions[newMotionKey].vi_desc_key);
        const finalPrompt = currentPrompt ? `${currentPrompt} ${newMotionDesc}` : newMotionDesc;
        onStateChange({ ...state, cameraMotion: newMotionKey, userPrompt: finalPrompt });
    };

    const handleGenerate = async () => {
        if (!state.image || !state.userPrompt.trim()) return;
        onStateChange({ ...state, isGenerating: true, error: null, generatedVideo: null });
        try {
            const finalPromptInEnglish = await translateTextToEnglish(state.userPrompt);
            const result = await generateVideo(finalPromptInEnglish, state.image, videoSettings.model, videoSettings.aspectRatio, videoSettings.duration, '720p');
            onStateChange({ ...state, isGenerating: false, generatedVideo: result });
        } catch (e: any) {
            console.error("Failed to generate video from image:", e);
            onStateChange({ ...state, isGenerating: false, error: e.message || "Failed to generate video." });
        }
    };

    const handleUpscale = async () => {
        if (!state.image || !state.userPrompt.trim()) return;
        onStateChange({ ...state, isUpscaling: true, error: null });
        try {
            const finalPromptInEnglish = await translateTextToEnglish(state.userPrompt);
            const result = await generateVideo(finalPromptInEnglish, state.image, videoSettings.model, videoSettings.aspectRatio, videoSettings.duration, '1080p');
            onStateChange({ ...state, isUpscaling: false, generatedVideo: result });
        } catch (e: any) {
            console.error("Failed to upscale video from image:", e);
            onStateChange({ ...state, isUpscaling: false, error: e.message || "Failed to upscale video." });
        }
    };
    
    const handleClear = () => {
        onStateChange({
            image: null,
            userPrompt: '',
            cameraMotion: 'static',
            generatedVideo: null,
            isGenerating: false,
            isUpscaling: false,
            error: null,
        });
    };

    const buttonClasses = themeStyles.button;
    const secondaryButtonClasses = 'bg-gray-600 hover:bg-gray-700';
    const isDisabled = !state.image || !state.userPrompt.trim() || state.isGenerating || state.isUpscaling;
    
    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-150px)]">
            {/* Left Column: Controls */}
            <div className={`lg:col-span-5 flex flex-col gap-6 p-6 rounded-lg overflow-y-auto ${themeStyles.panelBg}`}>
                {state.error && <div className="bg-red-500/20 text-red-300 text-sm p-3 rounded-md">{state.error}</div>}

                <div className="flex-grow min-h-0">
                    <SimpleImageUploader
                        image={state.image}
                        onImageChange={(image) => onStateChange({ ...state, image })}
                        label={t('imageToVideoImageLabel')}
                        t={t}
                    />
                </div>

                <div>
                    <label htmlFor="image-to-video-prompt" className="block text-sm font-medium text-gray-300 mb-2">
                        {t('imageToVideoPromptLabel')}
                    </label>
                    <textarea
                        id="image-to-video-prompt"
                        value={state.userPrompt}
                        onChange={(e) => onStateChange({ ...state, userPrompt: e.target.value })}
                        rows={5}
                        className="w-full bg-gray-900/50 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"
                        placeholder={t('imageToVideoPromptPlaceholder')}
                    />
                </div>
                
                <div>
                    <label htmlFor="camera-motion" className="block text-sm font-medium text-gray-300 mb-2">
                        {t('imageToVideoMotionLabel')}
                    </label>
                    <select
                        id="camera-motion"
                        value={state.cameraMotion}
                        onChange={(e) => handleCameraMotionChange(e.target.value)}
                        className="w-full bg-gray-900/50 border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:border-red-500 transition"
                    >
                        {Object.entries(cameraMotionOptions).map(([key, { vi_key }]) => (
                        <option key={key} value={key}>{t(vi_key)}</option>
                        ))}
                    </select>
                </div>

                <div className="mt-auto space-y-2 pt-4">
                    <button
                        onClick={handleGenerate}
                        disabled={isDisabled}
                        className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${buttonClasses}`}
                    >
                        {state.isGenerating ? <><Spinner /><span className='ml-2'>{t('generatingButton')}</span></> : t('imageToVideoGenerateButton')}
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
                            <a href={state.generatedVideo.url} download={`video_from_image_${Date.now()}.mp4`} className={`w-full text-center text-white px-4 py-2 rounded-md flex items-center justify-center transition-colors bg-green-700 hover:bg-green-800`}>{t('downloadVideoButton')}</a>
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

export default ImageToVideoPanel;
