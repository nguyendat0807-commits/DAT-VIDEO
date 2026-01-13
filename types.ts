
export interface ImageFile {
  id: string;
  file: File;
  preview: string;
}

export interface ImagePrompt {
  imageId: string; // Corresponds to ImageFile.id
  prompt: string; // Editable, current Vietnamese prompt
  originalEnglishPrompt: string; // The initial English prompt from the director AI (base, no character)
  originalVietnamesePrompt: string; // The initial Vietnamese prompt (base, no character)
  characterModifiedEnglishPrompt?: string | null; // The modified English prompt with character action
  dialogue?: string; // Spoken dialogue for this scene
}

export interface ScriptAndPrompts {
  script: string;
  imagePrompts: ImagePrompt[];
}

export interface GeneratedVideo {
  url: string;
  videoObject: any; // The video object from the VEO API response, needed for extension
}

export interface TimelineClip {
  id: string; // Corresponds to ImageFile.id
  prompt: string;
  thumbnailUrl: string;
  videoUrl: string; // The playable URL
}

export interface AudioTrack {
  id: string; // Corresponds to ImageFile.id
  file: File;
  url: string;
  name: string;
  duration: number;
  startTime: number;
  endTime: number;
}


export interface VideoSettings {
  aspectRatio: '16:9' | '9:16';
  model: 'veo-3.1-fast-generate-preview' | 'veo-3.1-generate-preview';
  duration: number; // in seconds
}

// State interfaces for panels to persist history
export interface FrameTransitionState {
  startImage: ImageFile | null;
  endImage: ImageFile | null;
  prompt: string;
  generatedVideo: GeneratedVideo | null;
  isGenerating: boolean;
  isSuggesting: boolean;
  isUpscaling: boolean;
  error: string | null;
}

export interface ElementComposerState {
    elements: (ImageFile | null)[];
    prompt: string;
    generatedVideo: GeneratedVideo | null;
    isGenerating: boolean;
    isSuggesting: boolean;
    isUpscaling: boolean;
    error: string | null;
}

export interface TimelapseState {
    image: ImageFile | null;
    prompt: string;
    generatedVideo: GeneratedVideo | null;
    isGenerating: boolean;
    isSuggesting: 'day-to-night' | 'night-to-day' | null;
    isUpscaling: boolean;
    error: string | null;
}

export type FurniturePopInStage = 'upload' | 'analyzing' | 'preview' | 'generating' | 'result';

export interface FurniturePopInState {
    stage: FurniturePopInStage;
    originalImage: ImageFile | null;
    emptyRoomImage: ImageFile | null;
    prompt: string;
    generatedVideo: GeneratedVideo | null;
    isUpscaling: boolean;
    error: string | null;
}

export interface ImageToVideoState {
  image: ImageFile | null;
  userPrompt: string; // The user's prompt in Vietnamese
  cameraMotion: string; // The key for the selected camera motion
  generatedVideo: GeneratedVideo | null;
  isGenerating: boolean;
  isUpscaling: boolean;
  error: string | null;
}

export interface SkyReplacerState {
    image: ImageFile | null;
    prompt: string;
    generatedVideo: GeneratedVideo | null;
    isGenerating: boolean;
    isUpscaling: boolean;
    error: string | null;
}

export interface FloorPlanTo3DState {
    image: ImageFile | null;
    prompt: string;
    generatedVideo: GeneratedVideo | null;
    isGenerating: boolean;
    isUpscaling: boolean;
    error: string | null;
}

export interface MaterialSwapState {
    stage: 'upload' | 'editing' | 'preview' | 'generating_video' | 'result';
    originalImage: ImageFile | null;
    editedImage: ImageFile | null;
    prompt: string;
    generatedVideo: GeneratedVideo | null;
    isUpscaling: boolean;
    error: string | null;
}

export interface SketchToRealityState {
    stage: 'upload' | 'editing' | 'preview' | 'generating_video' | 'result';
    originalImage: ImageFile | null;
    renderedImage: ImageFile | null;
    prompt: string;
    generatedVideo: GeneratedVideo | null;
    isSuggesting: boolean;
    isUpscaling: boolean;
    error: string | null;
}

export interface ConstructionTimelapseState {
    stage: 'upload' | 'generating_empty' | 'preview' | 'generating_video' | 'result';
    originalImage: ImageFile | null; // The completed building
    emptySiteImage: ImageFile | null; // The generated empty land
    prompt: string;
    generatedVideo: GeneratedVideo | null;
    isUpscaling: boolean;
    error: string | null;
}

export interface TextToVideoState {
  prompt: string;
  generatedVideo: GeneratedVideo | null;
  isGenerating: boolean;
  isUpscaling: boolean;
  error: string | null;
}

export interface SalesVideoState {
    characterImage: ImageFile | null;
    productImage: ImageFile | null;
    prompt: string;
    dialogue: string;
    pose: string;
    generatedVideo: GeneratedVideo | null;
    isGenerating: boolean;
    isUpscaling: boolean;
    error: string | null;
}