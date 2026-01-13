import React, { useState, useEffect, useCallback } from 'react';
import ImageUploader from './components/ImageUploader';
import Timeline from './components/Timeline';
import Spinner from './components/Spinner';
import VideoResultCard from './components/VideoResultCard';
import SplashScreen from './components/SplashScreen';
import ThemeSwitcher from './components/ThemeSwitcher';
import LanguageSwitcher from './components/LanguageSwitcher';
import CharacterInserter from './components/CharacterInserter';
import SideNav from './components/SideNav';
import Modal from './components/Modal';
import SettingsPanel from './components/SettingsPanel';
import ApiKeyManagerModal from './components/ApiKeyManagerModal';
import FrameTransitionPanel from './components/FrameTransitionPanel';
import ElementComposerPanel from './components/ElementComposerPanel';
import ExtendVideoPanel from './components/ExtendVideoPanel';
import TimelapsePanel from './components/TimelapsePanel';
import FurniturePopInPanel from './components/FurniturePopInPanel';
import ImageToVideoPanel from './components/ImageToVideoPanel';
import SkyReplacerPanel from './components/SkyReplacerPanel';
import FloorPlanTo3DPanel from './components/FloorPlanTo3DPanel';
import MaterialSwapPanel from './components/MaterialSwapPanel';
import SketchToRealityPanel from './components/SketchToRealityPanel';
import TextToVideoPanel from './components/TextToVideoPanel';
import ConstructionTimelapsePanel from './components/ConstructionTimelapsePanel';
import SalesVideoPanel from './components/SalesVideoPanel';
import { themes, ThemeStyles } from './themes';
import { generateCharacterImage, generateScriptAndPrompts, generateVideo, generateVideoWithCharacter, translateTextsToVietnamese, generateCharacterActionPrompt, extendVideo, getCharacterGender, splitScriptForScenes, generateSpeech, combineVideoAndAudio } from './services/geminiService';
import { rotateToNextKey } from './services/apiKeyService';
import type { ImageFile, ScriptAndPrompts, TimelineClip, ImagePrompt, VideoSettings, GeneratedVideo, FrameTransitionState, ElementComposerState, TimelapseState, FurniturePopInState, ImageToVideoState, SkyReplacerState, FloorPlanTo3DState, MaterialSwapState, SketchToRealityState, TextToVideoState, ConstructionTimelapseState, SalesVideoState } from './types';
import { translations } from './translations';

const getThumbnailUrl = (imageId: string, images: ImageFile[]): string => {
  return images.find(img => img.id === imageId)?.preview || '';
};

type Language = 'vi' | 'en';
type TranslationKey = keyof (typeof translations)['vi'];

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [images, setImages] = useState<ImageFile[]>([]);
  const [characterImage, setCharacterImage] = useState<ImageFile | null>(null);
  const [generatingCharacter, setGeneratingCharacter] = useState(false);
  const [characterScenes, setCharacterScenes] = useState<string[]>([]);
  const [scriptAndPrompts, setScriptAndPrompts] = useState<ScriptAndPrompts | null>(null);
  const [timelineClips, setTimelineClips] = useState<TimelineClip[]>([]);
  const [generatedVideos, setGeneratedVideos] = useState<{ [id: string]: GeneratedVideo }>({});
  const [generatingVideos, setGeneratingVideos] = useState<{ [imageId: string]: boolean }>({});
  const [upscalingVideos, setUpscalingVideos] = useState<{ [imageId: string]: boolean }>({});
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [updatingPrompts, setUpdatingPrompts] = useState<{ [imageId: string]: boolean }>({});
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<string>('dark');
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [language, setLanguage] = useState<Language>('vi');
  const [activePanel, setActivePanel] = useState<string>('architecturalFilm');
  const [videoSettings, setVideoSettings] = useState<VideoSettings>({
    aspectRatio: '16:9',
    model: 'veo-3.1-fast-generate-preview',
    duration: 8,
  });
  const [extendingVideoInfo, setExtendingVideoInfo] = useState<ImagePrompt | null>(null);
  const [enlargedImageUrl, setEnlargedImageUrl] = useState<string | null>(null);
  const [mcScript, setMcScript] = useState('');
  const [isAssigningDialogue, setIsAssigningDialogue] = useState(false);
  const [characterGender, setCharacterGender] = useState<'male' | 'female' | 'neutral' | null>(null);
  const [isCheckingGender, setIsCheckingGender] = useState(false);
  const [frameTransitionState, setFrameTransitionState] = useState<FrameTransitionState>({
    startImage: null,
    endImage: null,
    prompt: '',
    generatedVideo: null,
    isGenerating: false,
    isSuggesting: false,
    isUpscaling: false,
    error: null,
  });
  const [elementComposerState, setElementComposerState] = useState<ElementComposerState>({
    elements: [null, null, null],
    prompt: '',
    generatedVideo: null,
    isGenerating: false,
    isSuggesting: false,
    isUpscaling: false,
    error: null,
  });
  const [timelapseState, setTimelapseState] = useState<TimelapseState>({
    image: null,
    prompt: '',
    generatedVideo: null,
    isGenerating: false,
    isSuggesting: null,
    isUpscaling: false,
    error: null,
  });
  const [furniturePopInState, setFurniturePopInState] = useState<FurniturePopInState>({
    stage: 'upload',
    originalImage: null,
    emptyRoomImage: null,
    prompt: '',
    generatedVideo: null,
    isUpscaling: false,
    error: null,
  });
  const [imageToVideoState, setImageToVideoState] = useState<ImageToVideoState>({
    image: null,
    userPrompt: '',
    cameraMotion: 'static',
    generatedVideo: null,
    isGenerating: false,
    isUpscaling: false,
    error: null,
  });
  const [skyReplacerState, setSkyReplacerState] = useState<SkyReplacerState>({
    image: null,
    prompt: '',
    generatedVideo: null,
    isGenerating: false,
    isUpscaling: false,
    error: null,
  });
  const [floorPlanTo3DState, setFloorPlanTo3DState] = useState<FloorPlanTo3DState>({
    image: null,
    prompt: '',
    generatedVideo: null,
    isGenerating: false,
    isUpscaling: false,
    error: null,
  });
  const [materialSwapState, setMaterialSwapState] = useState<MaterialSwapState>({
    stage: 'upload',
    originalImage: null,
    editedImage: null,
    prompt: '',
    generatedVideo: null,
    isUpscaling: false,
    error: null,
  });
  const [sketchToRealityState, setSketchToRealityState] = useState<SketchToRealityState>({
    stage: 'upload',
    originalImage: null,
    renderedImage: null,
    prompt: '',
    generatedVideo: null,
    isSuggesting: false,
    isUpscaling: false,
    error: null,
  });
  const [constructionTimelapseState, setConstructionTimelapseState] = useState<ConstructionTimelapseState>({
    stage: 'upload',
    originalImage: null,
    emptySiteImage: null,
    prompt: '',
    generatedVideo: null,
    isUpscaling: false,
    error: null,
  });
  const [textToVideoState, setTextToVideoState] = useState<TextToVideoState>({
    prompt: '',
    generatedVideo: null,
    isGenerating: false,
    isUpscaling: false,
    error: null,
  });
  const [salesVideoState, setSalesVideoState] = useState<SalesVideoState>({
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


  const currentTheme = themes[theme];

  const t = useCallback((key: TranslationKey, vars: Record<string, string | number> = {}) => {
    let text = translations[language][key] || key;
    for (const [varKey, varValue] of Object.entries(vars)) {
      text = text.replace(`{${varKey}}`, String(varValue));
    }
    return text;
  }, [language]);

  const handleApiError = useCallback((e: any, defaultMessageKey: TranslationKey = 'errorUnknownScript') => {
    console.error("API Error:", e);
    let errorMessage = (e instanceof Error ? e.message : String(e)) || t(defaultMessageKey);
    if (errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
      errorMessage = t('errorRateLimit');
    } else if (errorMessage.includes('Requested entity was not found') || errorMessage.includes('API key not valid') || errorMessage.includes('API_KEY_INVALID')) {
      // Try rotating to next key
      const rotated = rotateToNextKey();
      if (rotated) {
        errorMessage = t('apiKeyRotated');
      } else {
        errorMessage = t('errorApiKey');
      }
    }
    setError(errorMessage);
  }, [t]);

  useEffect(() => {
    const styleTag = document.getElementById('dynamic-theme-style');
    if (styleTag) {
      styleTag.innerHTML = `
        body::before {
          content: '';
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background-image: url('${currentTheme.backgroundImage}');
          background-size: cover; background-position: center;
          filter: blur(8px) brightness(0.6);
          z-index: -1;
        }
      `;
    }
  }, [theme]);



  const handleStart = () => setShowSplash(false);
  const handleGoToSplash = () => setShowSplash(true);

  const handleBack = () => {
    if (activePanel !== 'architecturalFilm') {
      setActivePanel('architecturalFilm');
    } else {
      handleGoToSplash();
    }
  };



  const [generatingScript, setGeneratingScript] = useState(false);
  const handleGenerateScript = useCallback(async () => {
    if (images.length === 0) {
      setError(t("errorNoImages"));
      return;
    }
    setError(null);
    setGeneratingScript(true);
    setScriptAndPrompts(null);
    setTimelineClips([]);
    setGeneratedVideos({});
    setCharacterScenes([]);
    try {
      const result = await generateScriptAndPrompts(images);
      const [vietnameseScript, ...vietnamesePrompts] = await translateTextsToVietnamese([result.script, ...result.imagePrompts.map(p => p.originalEnglishPrompt)]);
      const finalImagePrompts: ImagePrompt[] = result.imagePrompts.map((p, index) => ({
        ...p,
        prompt: vietnamesePrompts[index] || p.originalEnglishPrompt,
        originalVietnamesePrompt: vietnamesePrompts[index] || p.originalEnglishPrompt,
      }));
      setScriptAndPrompts({ script: vietnameseScript, imagePrompts: finalImagePrompts });
    } catch (e: any) {
      handleApiError(e, 'errorUnknownScript');
    } finally {
      setGeneratingScript(false);
    }
  }, [images, t, handleApiError]);

  const handlePromptChange = useCallback((imageId: string, newPrompt: string) => {
    setScriptAndPrompts(prev => prev ? { ...prev, imagePrompts: prev.imagePrompts.map(p => p.imageId === imageId ? { ...p, prompt: newPrompt } : p) } : null);
  }, []);

  const handleCharacterSceneToggle = useCallback(async (imageId: string) => {
    if (mcScript.trim() && characterImage) return; // Disable manual toggle in MC mode

    const isCurrentlySelected = characterScenes.includes(imageId);
    const scenePromptData = scriptAndPrompts?.imagePrompts.find(p => p.imageId === imageId);
    if (!scenePromptData || !characterImage) return;

    if (!isCurrentlySelected) {
      setCharacterScenes(prev => [...prev, imageId]);
      setUpdatingPrompts(prev => ({ ...prev, [imageId]: true }));
      try {
        const sceneImage = images.find(img => img.id === imageId);
        if (!sceneImage) throw new Error("Scene image not found");
        const newEnglishPrompt = await generateCharacterActionPrompt(sceneImage, characterImage, scenePromptData.originalEnglishPrompt, '');
        const [newVietnamesePrompt] = await translateTextsToVietnamese([newEnglishPrompt]);
        setScriptAndPrompts(prev => prev ? { ...prev, imagePrompts: prev.imagePrompts.map(p => p.imageId === imageId ? { ...p, prompt: newVietnamesePrompt || newEnglishPrompt, characterModifiedEnglishPrompt: newEnglishPrompt } : p) } : null);
      } catch (e: any) {
        handleApiError(e);
        setCharacterScenes(prev => prev.filter(id => id !== imageId));
      } finally {
        setUpdatingPrompts(prev => ({ ...prev, [imageId]: false }));
      }
    } else {
      setCharacterScenes(prev => prev.filter(id => id !== imageId));
      setScriptAndPrompts(prev => prev ? { ...prev, imagePrompts: prev.imagePrompts.map(p => p.imageId === imageId ? { ...p, prompt: p.originalVietnamesePrompt, characterModifiedEnglishPrompt: null } : p) } : null);
    }
  }, [characterScenes, scriptAndPrompts, characterImage, images, handleApiError, mcScript]);

  const handleCharacterImageChange = (image: ImageFile | null) => {
    setCharacterImage(image);
    setMcScript(''); // Reset MC script when character changes
    if (scriptAndPrompts) {
      // Reset all dialogues and character-modified prompts
      const resetPrompts = scriptAndPrompts.imagePrompts.map(p => ({
        ...p,
        dialogue: '',
        prompt: p.originalVietnamesePrompt,
        characterModifiedEnglishPrompt: null,
      }));
      setScriptAndPrompts({ ...scriptAndPrompts, imagePrompts: resetPrompts });
    }
    setCharacterScenes([]); // Clear manual selections

    if (image) {
      setIsCheckingGender(true);
      getCharacterGender(image).then(setCharacterGender).catch(e => {
        console.error("Failed to get character gender", e);
        setCharacterGender('neutral');
        handleApiError(e);
      }).finally(() => setIsCheckingGender(false));
    } else {
      setCharacterGender(null);
    }
  };

  const handleGenerateCharacter = useCallback(async (prompt: string) => {
    setError(null);
    setGeneratingCharacter(true);
    try {
      const base64Data = await generateCharacterImage(prompt);
      const mimeType = 'image/jpeg';
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mimeType });
      const file = new File([blob], "generated_character.jpeg", { type: mimeType });
      handleCharacterImageChange({ id: `gen-${Date.now()}`, file, preview: URL.createObjectURL(blob) });
    } catch (e: any) {
      handleApiError(e);
    } finally {
      setGeneratingCharacter(false);
    }
  }, [handleApiError]);

  const executeVideoGeneration = useCallback(async (imagePrompt: ImagePrompt, isUpscale: boolean = false) => {
    const imageFile = images.find(img => img.id === imagePrompt.imageId);
    if (!imageFile) {
      setError(t("errorImageNotFound", { prompt: imagePrompt.prompt }));
      return;
    }

    if (isUpscale) {
      setUpscalingVideos(prev => ({ ...prev, [imagePrompt.imageId]: true }));
    } else {
      setGeneratingVideos(prev => ({ ...prev, [imagePrompt.imageId]: true }));
    }
    setError(null);

    try {
      const isMcMode = mcScript.trim() && characterImage;
      const useCharacter = characterImage && (characterScenes.includes(imagePrompt.imageId) || (isMcMode && imagePrompt.dialogue && imagePrompt.dialogue.trim().length > 0));
      const hasDialogue = characterGender && useCharacter && imagePrompt.dialogue && imagePrompt.dialogue.trim().length > 0;

      const englishPrompt = useCharacter ? imagePrompt.characterModifiedEnglishPrompt || imagePrompt.originalEnglishPrompt : imagePrompt.originalEnglishPrompt;
      if (!englishPrompt) throw new Error(`Could not find an English prompt for image ID ${imagePrompt.imageId}.`);

      const modelToUse = useCharacter ? 'veo-3.1-generate-preview' : videoSettings.model;
      const resolution = isUpscale ? '1080p' : '720p';

      if (hasDialogue) {
        const [silentVideoResult, audioBase64] = await Promise.all([
          generateVideoWithCharacter(englishPrompt, imageFile, characterImage!, videoSettings.aspectRatio, videoSettings.duration, resolution),
          generateSpeech(imagePrompt.dialogue!, characterGender)
        ]);
        const finalVideoUrl = await combineVideoAndAudio(silentVideoResult.url, audioBase64);
        URL.revokeObjectURL(silentVideoResult.url);
        setGeneratedVideos(prev => ({ ...prev, [imagePrompt.imageId]: { url: finalVideoUrl, videoObject: silentVideoResult.videoObject } }));
      } else if (useCharacter) {
        const videoResult = await generateVideoWithCharacter(englishPrompt, imageFile, characterImage!, videoSettings.aspectRatio, videoSettings.duration, resolution);
        setGeneratedVideos(prev => ({ ...prev, [imagePrompt.imageId]: videoResult }));
      } else {
        const videoResult = await generateVideo(englishPrompt, imageFile, modelToUse, videoSettings.aspectRatio, videoSettings.duration, resolution);
        setGeneratedVideos(prev => ({ ...prev, [imagePrompt.imageId]: videoResult }));
      }
    } catch (e: any) {
      handleApiError(e, 'errorUnknownVideo');
      throw e;
    } finally {
      if (isUpscale) {
        setUpscalingVideos(prev => ({ ...prev, [imagePrompt.imageId]: false }));
      } else {
        setGeneratingVideos(prev => ({ ...prev, [imagePrompt.imageId]: false }));
      }
    }
  }, [images, t, characterImage, characterScenes, videoSettings, handleApiError, characterGender, mcScript]);

  const handleGenerateVideo = useCallback((imagePrompt: ImagePrompt) => {
    executeVideoGeneration(imagePrompt, false).catch(err => console.error("Video generation failed:", err));
  }, [executeVideoGeneration]);

  const handleUpscaleVideo = useCallback((imagePrompt: ImagePrompt) => {
    executeVideoGeneration(imagePrompt, true).catch(err => console.error("Video upscale failed:", err));
  }, [executeVideoGeneration]);

  const executeGenerateAllVideos = useCallback(async () => {
    if (!scriptAndPrompts) return;
    setIsGeneratingAll(true);
    setError(null);
    const promptsToGenerate = scriptAndPrompts.imagePrompts.filter(p => !generatedVideos[p.imageId]);
    for (const imagePrompt of promptsToGenerate) {
      try {
        await executeVideoGeneration(imagePrompt);
      } catch (e) {
        setError(prevError => `${prevError} (in scene "${imagePrompt.prompt.substring(0, 30)}...")`);
        break;
      }
    }
    setIsGeneratingAll(false);
  }, [scriptAndPrompts, generatedVideos, executeVideoGeneration]);

  const handleGenerateAllVideos = useCallback(() => {
    if (!scriptAndPrompts || scriptAndPrompts.imagePrompts.filter(p => !generatedVideos[p.imageId]).length === 0) return;
    executeGenerateAllVideos().catch(err => console.error("Batch video generation failed:", err));
  }, [scriptAndPrompts, generatedVideos, executeGenerateAllVideos]);

  const handleAddToTimeline = useCallback((imagePrompt: ImagePrompt) => {
    const videoData = generatedVideos[imagePrompt.imageId];
    const imageFile = images.find(img => img.id === imagePrompt.imageId);
    if (!videoData || !imageFile || timelineClips.some(clip => clip.id === imagePrompt.imageId)) return;
    const newClip: TimelineClip = { id: imagePrompt.imageId, prompt: imagePrompt.prompt, thumbnailUrl: imageFile.preview, videoUrl: videoData.url };
    setTimelineClips(prev => {
      const newClips = [...prev, newClip];
      const promptOrder = scriptAndPrompts?.imagePrompts.map(p => p.imageId) || [];
      newClips.sort((a, b) => promptOrder.indexOf(a.id) - promptOrder.indexOf(b.id));
      return newClips;
    });
  }, [generatedVideos, images, timelineClips, scriptAndPrompts]);

  const handleRemoveFromTimeline = (clipId: string) => setTimelineClips(prev => prev.filter(clip => clip.id !== clipId));
  const handleStartExtend = useCallback((imagePrompt: ImagePrompt) => setExtendingVideoInfo(imagePrompt), []);

  const handleExtendVideo = async (imageId: string, extensionPrompt: string) => {
    const originalVideoData = generatedVideos[imageId];
    if (!originalVideoData) throw new Error("Original video data not found for extension.");
    setGeneratingVideos(prev => ({ ...prev, [imageId]: true }));
    setError(null);
    try {
      const newVideoData = await extendVideo(extensionPrompt, originalVideoData.videoObject, videoSettings.aspectRatio);
      setGeneratedVideos(prev => ({ ...prev, [imageId]: newVideoData }));
    } catch (e: any) {
      handleApiError(e);
      throw e;
    } finally {
      setGeneratingVideos(prev => ({ ...prev, [imageId]: false }));
    }
  };

  const handleEnlargeCharacterImage = (url: string) => setEnlargedImageUrl(url);
  const handleAssignDialogue = useCallback(async () => {
    if (!mcScript.trim() || !scriptAndPrompts || !characterImage) return;
    setIsAssigningDialogue(true);
    setError(null);

    try {
      const promptsWithDialogue = await splitScriptForScenes(mcScript, scriptAndPrompts.imagePrompts);
      const newCharacterScenes: string[] = [];
      const finalPrompts: ImagePrompt[] = [...promptsWithDialogue];

      for (let i = 0; i < finalPrompts.length; i++) {
        const p = finalPrompts[i];
        const hasDialogue = p.dialogue && p.dialogue.trim().length > 0;
        setUpdatingPrompts(prev => ({ ...prev, [p.imageId]: hasDialogue }));

        if (hasDialogue) {
          newCharacterScenes.push(p.imageId);
          try {
            const sceneImage = images.find(img => img.id === p.imageId);
            if (!sceneImage) throw new Error("Scene image not found");
            const newEnglishPrompt = await generateCharacterActionPrompt(sceneImage, characterImage, p.originalEnglishPrompt, p.dialogue!);
            const [newVietnamesePrompt] = await translateTextsToVietnamese([newEnglishPrompt]);

            finalPrompts[i] = {
              ...p,
              prompt: newVietnamesePrompt || newEnglishPrompt,
              characterModifiedEnglishPrompt: newEnglishPrompt
            };
          } catch (e) {
            console.error(`Failed to update prompt for scene ${p.imageId}`, e);
            // Keep original prompt if action generation fails
            finalPrompts[i] = {
              ...p,
              prompt: p.originalVietnamesePrompt,
              characterModifiedEnglishPrompt: null
            };
          }
        } else {
          finalPrompts[i] = {
            ...p,
            prompt: p.originalVietnamesePrompt,
            characterModifiedEnglishPrompt: null
          };
        }
        setUpdatingPrompts(prev => ({ ...prev, [p.imageId]: false }));
      }

      setScriptAndPrompts(prev => prev ? { ...prev, imagePrompts: finalPrompts } : null);
      setCharacterScenes(newCharacterScenes);

    } catch (e: any) {
      handleApiError(e);
    } finally {
      setIsAssigningDialogue(false);
    }
  }, [mcScript, scriptAndPrompts, characterImage, images, handleApiError]);


  const handleDialogueChange = useCallback((imageId: string, newDialogue: string) => {
    setScriptAndPrompts(prev => prev ? { ...prev, imagePrompts: prev.imagePrompts.map(p => p.imageId === imageId ? { ...p, dialogue: newDialogue } : p) } : null);
  }, []);

  const currentThemeStyles: ThemeStyles = currentTheme.styles;
  const panelTitles: { [key: string]: TranslationKey } = {
    architecturalFilm: 'mainTitle', textToVideo: 'textToVideoTitle', imageToVideo: 'imageToVideoTitle',
    frameTransition: 'frameTransitionTitle', elementComposer: 'elementComposerTitle',
    timelapse: 'timelapseTitle', furniturePopIn: 'furniturePopInTitle',
    skyReplacer: 'skyReplacerTitle', floorPlanTo3D: 'floorPlanTo3DTitle',
    materialSwap: 'materialSwapTitle', sketchToReality: 'sketchToRealityTitle',
    constructionTimelapse: 'constructionTimelapseTitle', salesVideo: 'salesVideoTitle',
  };

  const renderActivePanel = () => {
    switch (activePanel) {
      case 'architecturalFilm': return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 flex flex-col gap-6">
            <section className={`p-6 rounded-lg h-[40vh] lg:h-auto lg:flex-grow ${currentThemeStyles.panelBg}`}>
              <ImageUploader images={images} onImagesChange={setImages} themeStyles={currentThemeStyles} t={t} />
            </section>
            <section className={`p-6 rounded-lg ${currentThemeStyles.panelBg}`}>
              <CharacterInserter
                characterImage={characterImage}
                onCharacterImageChange={handleCharacterImageChange}
                onGenerateCharacter={handleGenerateCharacter}
                isGeneratingCharacter={generatingCharacter}
                characterScenes={characterScenes}
                onSceneToggle={handleCharacterSceneToggle}
                onPromptChange={handlePromptChange}
                updatingPrompts={updatingPrompts}
                scriptAndPrompts={scriptAndPrompts}
                images={images}
                themeStyles={currentThemeStyles}
                t={t}
                onEnlargeCharacterImage={handleEnlargeCharacterImage}
                mcScript={mcScript}
              />
            </section>
            <section className={`p-6 rounded-lg ${currentThemeStyles.panelBg}`}>
              <h3 className="text-lg font-semibold text-white mb-4">{t('realEstateHostTitle')}</h3>
              <textarea value={mcScript} onChange={(e) => setMcScript(e.target.value)} rows={5} className="w-full bg-black/30 text-sm text-gray-200 resize-y border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 disabled:opacity-50" placeholder={t('realEstateHostScriptPlaceholder')} disabled={!characterImage || isCheckingGender} />
              <button onClick={handleAssignDialogue} disabled={isAssigningDialogue || !mcScript.trim() || !scriptAndPrompts || !characterImage || isCheckingGender} className={`w-full mt-3 text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${currentThemeStyles.button}`}>
                {isAssigningDialogue ? <><Spinner /><span className="ml-2">{t('realEstateHostAssignButtonWorking')}</span></> : t('realEstateHostAssignButton')}
              </button>
            </section>
            <section className={`p-6 rounded-lg ${currentThemeStyles.panelBg}`}>
              <h2 className="text-xl font-semibold text-white mb-4">{t('scriptTitle')}</h2>
              <button onClick={handleGenerateScript} disabled={generatingScript || images.length === 0} className={`w-full text-white px-4 py-2 rounded-md flex items-center justify-center disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${currentThemeStyles.button}`}>
                {generatingScript ? <><Spinner /><span className="ml-2">{t('scriptButtonGenerating')}</span></> : t('scriptButton')}
              </button>
              {scriptAndPrompts?.script && <div className="mt-4 p-4 bg-black/30 rounded-md max-h-60 overflow-y-auto"><h3 className="font-bold text-white mb-2">{t('scriptGeneratedTitle')}</h3><p className="text-sm whitespace-pre-wrap">{scriptAndPrompts.script}</p></div>}
            </section>
          </div>
          <div className="lg:col-span-8 flex flex-col gap-6">
            <section className={`p-6 rounded-lg ${currentThemeStyles.panelBg}`}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">{t('videoClipsTitle')}</h2>
                {scriptAndPrompts && scriptAndPrompts.imagePrompts.length > 0 && <button onClick={handleGenerateAllVideos} disabled={isGeneratingAll || generatingScript} className={`text-white px-4 py-2 rounded-md flex items-center justify-center text-sm disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${currentThemeStyles.button}`}>{isGeneratingAll ? <><Spinner /><span className="ml-2">{t('generateAllButtonGenerating')}</span></> : t('generateAllButton')}</button>}
              </div>
              {scriptAndPrompts ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 max-h-[70vh] overflow-y-auto pr-2">
                  {scriptAndPrompts.imagePrompts.map(p => <VideoResultCard key={p.imageId} imagePrompt={p} thumbnailUrl={getThumbnailUrl(p.imageId, images)} onGenerate={handleGenerateVideo} onAddToTimeline={handleAddToTimeline} onPromptChange={handlePromptChange} onStartExtend={handleStartExtend} onUpscale={handleUpscaleVideo} isGenerating={generatingVideos[p.imageId] || false} isBatchGenerating={isGeneratingAll} isUpscaling={upscalingVideos[p.imageId] || false} isInTimeline={timelineClips.some(c => c.id === p.imageId)} generatedVideo={generatedVideos[p.imageId]} themeStyles={currentThemeStyles} t={t} dialogue={p.dialogue} onDialogueChange={handleDialogueChange} characterImage={characterImage} />)}
                </div>
              ) : (
                <div className="w-full h-48 flex items-center justify-center text-gray-500 text-center rounded-lg bg-black/20"><div><svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mx-auto text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg><p className="mt-2">{t('videoClipsPlaceholder')}</p></div></div>
              )}
            </section>
            <section className={`h-[35vh] lg:h-auto lg:flex-grow rounded-lg ${currentThemeStyles.panelBg}`}>
              <Timeline clips={timelineClips} onClipsChange={setTimelineClips} onRemoveClip={handleRemoveFromTimeline} themeStyles={currentThemeStyles} t={t} />
            </section>
          </div>
        </div>
      );
      case 'textToVideo': return <TextToVideoPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={textToVideoState} onStateChange={setTextToVideoState} />;
      case 'imageToVideo': return <ImageToVideoPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={imageToVideoState} onStateChange={setImageToVideoState} />;
      case 'frameTransition': return <FrameTransitionPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={frameTransitionState} onStateChange={setFrameTransitionState} />;
      case 'elementComposer': return <ElementComposerPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={elementComposerState} onStateChange={setElementComposerState} />;
      case 'timelapse': return <TimelapsePanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={timelapseState} onStateChange={setTimelapseState} />;
      case 'furniturePopIn': return <FurniturePopInPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={furniturePopInState} onStateChange={setFurniturePopInState} />;
      case 'skyReplacer': return <SkyReplacerPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={skyReplacerState} onStateChange={setSkyReplacerState} />;
      case 'floorPlanTo3D': return <FloorPlanTo3DPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={floorPlanTo3DState} onStateChange={setFloorPlanTo3DState} />;
      case 'materialSwap': return <MaterialSwapPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={materialSwapState} onStateChange={setMaterialSwapState} />;
      case 'sketchToReality': return <SketchToRealityPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={sketchToRealityState} onStateChange={setSketchToRealityState} />;
      case 'constructionTimelapse': return <ConstructionTimelapsePanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={constructionTimelapseState} onStateChange={setConstructionTimelapseState} />;
      case 'salesVideo': return <SalesVideoPanel t={t} themeStyles={currentThemeStyles} videoSettings={videoSettings} state={salesVideoState} onStateChange={setSalesVideoState} />;
      default: return null;
    }
  };

  if (showSplash) {
    return <><LanguageSwitcher language={language} onLanguageChange={setLanguage} /><SplashScreen onStart={handleStart} themeStyles={currentThemeStyles} t={t} /><ThemeSwitcher currentTheme={theme} onThemeChange={setTheme} t={t} /></>;
  }


  return (
    <div className="flex h-screen w-full bg-transparent overflow-hidden">
      <SideNav onPanelChange={setActivePanel} t={t} activePanel={activePanel} />
      <div className="relative flex-grow h-screen overflow-y-auto">
        <LanguageSwitcher language={language} onLanguageChange={setLanguage} />
        <main className={`min-h-screen w-full p-4 md:p-6 transition-colors duration-500 ${currentThemeStyles.bg} ${currentThemeStyles.text}`}>
          <div className="container mx-auto max-w-screen-2xl">
            <header className={`flex justify-between items-center mb-6 pb-4 border-b ${currentThemeStyles.headerBorder}`}>
              <button onClick={handleBack} className="text-gray-300 hover:text-white transition-colors" aria-label={t('backToHome')}>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <div className="text-center">
                <h1 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-red-400" style={{ textShadow: '0 2px 8px rgba(220, 38, 38, 0.5)' }}>{t(panelTitles[activePanel] || 'mainTitle')}</h1>
                {activePanel === 'architecturalFilm' && (
                  <>
                    <p className="text-xs text-gray-400 mt-1">{t('createdBy')}</p>
                    <div className="flex justify-center gap-4 mt-2">
                      {/* Website */}
                      <a href="https://academy.nboxvietnam.vn/" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
                      </a>
                      {/* Facebook */}
                      <a href="https://www.facebook.com/tran.minh.nhat.406322" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                      </a>
                      {/* TikTok */}
                      <a href="https://www.tiktok.com/@nbox.ai" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93v6.16c0 2.52-1.12 4.88-2.91 6.15-1.36.97-3.03 1.52-4.79 1.52-4.42 0-8-3.58-8-8s3.58-8 8-8c.45 0 .9.06 1.31.14v3.86c-.17-.03-.35-.06-.51-.06-1.78 0-3.22 1.44-3.22 3.22 0 1.78 1.44 3.22 3.22 3.22.86 0 1.63-.34 2.19-.89.57-.56.89-1.33.89-2.13V.02z" /></svg>
                      </a>
                    </div>
                  </>
                )}
              </div>
              <button
                onClick={() => setShowApiKeyModal(true)}
                className="text-gray-300 hover:text-white transition-colors flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-white/10"
                title={t('apiKeyManagerButton')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                <span className="text-sm hidden md:inline">{t('apiKeyManagerButton')}</span>
              </button>
            </header>
            {error && <div className="bg-red-500/80 border border-red-700 text-white px-4 py-3 rounded-md relative mb-6" role="alert"><strong className="font-bold">{t('errorTitle')} </strong><span className="block sm:inline">{error}</span><span className="absolute top-0 bottom-0 right-0 px-4 py-3" onClick={() => setError(null)}><svg className="fill-current h-6 w-6 text-white" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>{t('close')}</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z" /></svg></span></div>}
            {renderActivePanel()}
          </div>
        </main>
        <ThemeSwitcher currentTheme={theme} onThemeChange={setTheme} t={t} />
      </div>
      <Modal isOpen={activePanel === 'settings'} onClose={() => setActivePanel('architecturalFilm')} title={t('settingsTitle')} themeStyles={currentThemeStyles}><SettingsPanel settings={videoSettings} onSettingsChange={setVideoSettings} t={t} /></Modal>
      <Modal isOpen={!!extendingVideoInfo} onClose={() => setExtendingVideoInfo(null)} title={t('extendVideoTitle')} themeStyles={currentThemeStyles}>{extendingVideoInfo && <ExtendVideoPanel videoInfo={extendingVideoInfo} sceneImage={images.find(img => img.id === extendingVideoInfo.imageId)!} onExtend={handleExtendVideo} onClose={() => setExtendingVideoInfo(null)} t={t} themeStyles={currentThemeStyles} />}</Modal>
      <Modal isOpen={!!enlargedImageUrl} onClose={() => setEnlargedImageUrl(null)} title={t('enlargeCharacterTitle')} themeStyles={currentThemeStyles}>{enlargedImageUrl && <div className="flex justify-center items-center p-4"><img src={enlargedImageUrl} alt={t('enlargeCharacterTitle')} className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-lg" /></div>}</Modal>
      <ApiKeyManagerModal isOpen={showApiKeyModal} onClose={() => setShowApiKeyModal(false)} themeStyles={currentThemeStyles} t={t} />
    </div>
  );
};

export default App;
