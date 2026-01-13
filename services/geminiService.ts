
import { GoogleGenAI, Type, VideoGenerationReferenceImage, VideoGenerationReferenceType, Modality, GenerateContentResponse } from "@google/genai";
import type { ImageFile, ScriptAndPrompts, GeneratedVideo, VideoSettings, ImagePrompt } from '../types';
import { getActiveKey, rotateToNextKey } from './apiKeyService';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpeg: FFmpeg | null = null;
let ffmpegLoadingPromise: Promise<void> | null = null;


// Helper to convert File object to base64 string
const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            // remove "data:mime/type;base64," prefix
            resolve(result.split(',')[1]);
        };
        reader.onerror = (error) => reject(error);
    });
};

// Helper to resize an image for AI analysis to prevent "Request Entity Too Large" errors.
const resizeImageForAnalysis = (file: File, maxDimension: number = 768): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            if (!event.target?.result) {
                return reject(new Error("FileReader did not return a result."));
            }
            const img = new Image();
            img.src = event.target.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let { width, height } = img;

                if (width > height) {
                    if (width > maxDimension) {
                        height *= maxDimension / width;
                        width = maxDimension;
                    }
                } else {
                    if (height > maxDimension) {
                        width *= maxDimension / height;
                        height = maxDimension;
                    }
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    return reject(new Error('Could not get canvas context'));
                }
                ctx.drawImage(img, 0, 0, width, height);

                const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
                resolve(dataUrl.split(',')[1]);
            };
            img.onerror = (error) => reject(error);
        };
        reader.onerror = (error) => reject(error);
    });
};


const getAi = () => {
    const apiKey = getActiveKey();
    if (!apiKey) {
        throw new Error('No API key configured. Please add a Gemini API key in settings.');
    }
    return new GoogleGenAI({ apiKey });
};

// Helper function to retry operations on 429 errors
const retryOperation = async <T>(
    operation: () => Promise<T>,
    maxRetries: number = 5,
    baseDelay: number = 3000
): Promise<T> => {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await operation();
        } catch (error: any) {
            const isRateLimit = error.message?.includes('429') ||
                error.status === 429 ||
                error.message?.includes('RESOURCE_EXHAUSTED') ||
                error.message?.includes('quota');

            const isAuthError = error.message?.includes('API_KEY_INVALID') ||
                error.message?.includes('API key not valid') ||
                error.message?.includes('Requested entity was not found') ||
                error.status === 401 ||
                error.status === 403;

            // Try rotating to another key on auth errors
            if (isAuthError && attempt < maxRetries - 1) {
                const rotated = rotateToNextKey();
                if (rotated) {
                    console.warn(`API key error. Rotating to next key and retrying (attempt ${attempt + 1}/${maxRetries})...`);
                    await new Promise(resolve => setTimeout(resolve, 500));
                    continue;
                }
            }

            if (isRateLimit && attempt < maxRetries - 1) {
                const delay = baseDelay * Math.pow(1.5, attempt); // Exponential backoff
                console.warn(`Rate limit hit. Retrying attempt ${attempt + 1}/${maxRetries} in ${delay}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }
            throw error;
        }
    }
    throw new Error("Operation failed after max retries");
};

export const fetchVideoAndCreateObjectURL = async (videoUri: string): Promise<string> => {
    const apiKey = getActiveKey();
    if (!apiKey) {
        throw new Error('No API key configured. Please add a Gemini API key in settings.');
    }
    const downloadLink = `${videoUri}&key=${apiKey}`;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            const response = await fetch(downloadLink);

            if (!response.ok) {
                let errorBody = 'Could not read error body.';
                try {
                    errorBody = await response.text();
                } catch (e) {
                    console.error("Could not read response body for failed fetch.", e);
                }

                console.error(`Attempt ${attempt} failed. Status: ${response.status}`, errorBody);
                lastError = new Error(`Failed to fetch video data. Status: ${response.status}. Body: ${errorBody.substring(0, 300)}`);

                if (response.status >= 400 && response.status < 500 && response.status !== 429) {
                    break;
                }

                if (attempt < 3) {
                    const delay = Math.pow(2, attempt) * 1000;
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
                continue;
            }

            const videoBlob = await response.blob();
            if (videoBlob.type.startsWith('text/') || videoBlob.type.startsWith('application/json')) {
                const errorText = await videoBlob.text();
                console.error("Received non-video content:", errorText);
                lastError = new Error(`Expected a video file but received content of type ${videoBlob.type}. Content: ${errorText.substring(0, 300)}`);
                break;
            }

            if (videoBlob.type !== 'video/mp4') {
                console.warn(`Unexpected video MIME type: ${videoBlob.type}. Proceeding anyway.`);
            }
            return URL.createObjectURL(videoBlob);
        } catch (error) {
            console.error(`Attempt ${attempt} fetch threw an error:`, error);
            lastError = error instanceof Error ? error : new Error(String(error));
            if (attempt < 3) {
                const delay = Math.pow(2, attempt) * 1000;
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }

    console.error("Error fetching video from URI after all attempts:", lastError);
    if (lastError) {
        throw new Error(`Could not retrieve video data. After 3 attempts, the last error was: ${lastError.message}`);
    }
    throw new Error("Could not retrieve video data from the generated link after multiple attempts.");
};


export const generateScriptAndPrompts = async (images: ImageFile[]): Promise<ScriptAndPrompts> => {
    const ai = getAi();
    if (images.length === 0) throw new Error("No images provided.");

    const imageParts = (await Promise.all(
        images.map(async (image, index) => ([
            { text: `Image ${index + 1} (ID: ${image.id}):` },
            {
                inlineData: {
                    mimeType: 'image/jpeg',
                    data: await resizeImageForAnalysis(image.file),
                },
            },
        ]))
    )).flat();

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: {
            parts: [
                { text: "Analyze the following sequence of architectural/interior design images. Based on these images, create a short, compelling narrative or story that flows logically from one image to the next. The story should be suitable for a short video script. After writing the story, generate a detailed, descriptive prompt for each image that could be used to generate a short video clip. The prompt should capture the essence of the image and its role in the story. Ensure the number of prompts exactly matches the number of images. Refer to each image by its ID. Return the result as a JSON object with two keys: 'script' (a string containing the story) and 'imagePrompts' (an array of objects, where each object has 'imageId' and 'prompt' keys)." },
                ...imageParts
            ]
        },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    script: { type: Type.STRING },
                    imagePrompts: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                imageId: { type: Type.STRING },
                                prompt: { type: Type.STRING }
                            },
                            required: ["imageId", "prompt"]
                        }
                    }
                },
                required: ["script", "imagePrompts"]
            }
        }
    })) as GenerateContentResponse;

    try {
        const jsonText = response.text || '{}';
        const result = JSON.parse(jsonText);

        if (!result.script || !result.imagePrompts) {
            throw new Error("Invalid JSON structure from AI.");
        }

        const formattedPrompts = result.imagePrompts.map((p: any) => ({
            imageId: p.imageId,
            prompt: p.prompt,
            originalEnglishPrompt: p.prompt,
            originalVietnamesePrompt: '',
        }));

        return {
            script: result.script,
            imagePrompts: formattedPrompts
        };

    } catch (e) {
        console.error("Failed to parse script from AI response:", response.text);
        throw new Error("Failed to parse script and prompts from AI response.");
    }
};

export const getCharacterGender = async (characterImage: ImageFile): Promise<'male' | 'female' | 'neutral'> => {
    const ai = getAi();
    const imagePart = {
        inlineData: {
            mimeType: 'image/jpeg',
            data: await resizeImageForAnalysis(characterImage.file, 512),
        },
    };

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: {
            parts: [
                { text: "Analyze the person in this image and determine their gender. Respond with only one word in JSON format: 'male', 'female', or 'neutral'. Example: {\"gender\": \"female\"}" },
                imagePart
            ]
        },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    gender: { type: Type.STRING, enum: ['male', 'female', 'neutral'] }
                },
                required: ["gender"]
            }
        }
    })) as GenerateContentResponse;

    try {
        const result = JSON.parse(response.text || '{}');
        return result.gender;
    } catch (e) {
        console.error("Failed to parse gender from AI response:", response.text);
        return 'neutral';
    }
};

export const splitScriptForScenes = async (fullScript: string, imagePrompts: ImagePrompt[]): Promise<ImagePrompt[]> => {
    const ai = getAi();
    if (!fullScript.trim()) {
        return imagePrompts.map(p => ({ ...p, dialogue: '' }));
    }

    const promptContext = imagePrompts.map((p, index) =>
        `Scene ${index + 1} (ID: ${p.imageId}):\nVisuals: "${p.originalEnglishPrompt}"`
    ).join('\n\n');

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: {
            parts: [{ text: `You are a script director. Here is a full script for a real estate video tour:\n\n---\n${fullScript}\n---\n\nBelow is a list of video scenes with their visual descriptions. Your task is to intelligently split the full script and assign a logical portion of dialogue to each scene. The dialogue must be in the original language of the script. Some scenes might not have dialogue if it doesn't fit; in that case, assign an empty string. The total dialogue across all scenes should reflect the full script. Return a JSON object with a single key "sceneDialogues", which is an array of objects, each containing "imageId" and "dialogue". The order and IDs must match the input scenes.\n\nScenes:\n${promptContext}` }]
        },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    sceneDialogues: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                imageId: { type: Type.STRING },
                                dialogue: { type: Type.STRING }
                            },
                            required: ["imageId", "dialogue"]
                        }
                    }
                },
                required: ["sceneDialogues"]
            }
        }
    })) as GenerateContentResponse;

    try {
        const result = JSON.parse(response.text || '{}');
        const dialogueMap = new Map(result.sceneDialogues.map((item: any) => [item.imageId, item.dialogue]));
        return imagePrompts.map(p => ({
            ...p,
            dialogue: String(dialogueMap.get(p.imageId) || '')
        }));
    } catch (e) {
        console.error("Failed to parse dialogues from AI response:", response.text);
        throw new Error("Failed to assign dialogues to scenes.");
    }
};

export const generateSpeech = async (text: string, gender: 'male' | 'female' | 'neutral'): Promise<string> => {
    const ai = getAi();
    const voiceName = gender === 'male' ? 'Kore' : gender === 'female' ? 'Puck' : 'Zephyr';

    const response = await retryOperation(() => ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: text }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: voiceName },
                },
            },
        },
    })) as GenerateContentResponse;

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("TTS generation failed, no audio data received.");
    }
    return base64Audio;
};


const base64ToUint8Array = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
};

export const loadFfmpeg = async (): Promise<FFmpeg> => {
    if (ffmpeg) {
        return ffmpeg;
    }
    if (!ffmpegLoadingPromise) {
        ffmpegLoadingPromise = (async () => {
            const newFfmpeg = new FFmpeg();
            const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.10/dist/esm';
            await newFfmpeg.load({
                coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
                wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
            });
            ffmpeg = newFfmpeg;
        })();
    }
    await ffmpegLoadingPromise;
    return ffmpeg!;
};

export const combineVideoAndAudio = async (videoUrl: string, audioBase64: string): Promise<string> => {
    const ffmpegInstance = await loadFfmpeg();

    const videoData = await fetchFile(videoUrl);
    const audioData = base64ToUint8Array(audioBase64);

    await ffmpegInstance.writeFile('input.mp4', videoData);
    await ffmpegInstance.writeFile('input.pcm', audioData);

    await ffmpegInstance.exec(['-y', '-i', 'input.mp4', '-f', 's16le', '-ar', '24k', '-ac', '1', '-i', 'input.pcm', '-c:v', 'copy', '-c:a', 'aac', '-shortest', 'output.mp4']);

    const outputData = await ffmpegInstance.readFile('output.mp4');
    const blob = new Blob([(outputData as Uint8Array).buffer], { type: 'video/mp4' });

    return URL.createObjectURL(blob);
};

export const translateTextToEnglish = async (text: string): Promise<string> => {
    if (!text.trim()) return '';
    const ai = getAi();
    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [{ text: `Translate the following Vietnamese text to English:\n\n---\n${text}\n---` }] },
        config: { temperature: 0.2 }
    })) as GenerateContentResponse;
    return (response.text || '').trim();
};

export const translateTextsToVietnamese = async (texts: string[]): Promise<string[]> => {
    if (texts.every(t => !t.trim())) return texts.map(() => '');
    const ai = getAi();
    const content = `Translate each of the following English texts to Vietnamese. Return the result as a JSON array of strings, with the same number of elements as the input.
Input:
${JSON.stringify(texts)}
`;
    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [{ text: content }] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
            }
        }
    })) as GenerateContentResponse;
    try {
        const result = JSON.parse(response.text || '[]');
        return Array.isArray(result) ? result : texts;
    } catch (e) {
        console.error("Failed to parse translation from AI response:", response.text);
        return texts;
    }
};

export const generateVideo = async (
    prompt: string,
    image: ImageFile,
    model: VideoSettings['model'],
    aspectRatio: VideoSettings['aspectRatio'],
    duration: number,
    resolution: '720p' | '1080p' = '720p'
): Promise<GeneratedVideo> => {
    const ai = getAi();
    const imageBase64 = await fileToBase64(image.file);

    // Fallback to fast model for 1080p if a non-supported model is requested for 1080p
    const effectiveModel = resolution === '1080p' ? 'veo-3.1-fast-generate-preview' : model;

    let operation = await retryOperation(() => ai.models.generateVideos({
        model: effectiveModel,
        prompt: prompt,
        image: { imageBytes: imageBase64, mimeType: image.file.type },
        config: { numberOfVideos: 1, resolution: resolution, aspectRatio, duration }
    })) as any;

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await retryOperation(() => ai.operations.getVideosOperation({ operation: operation })) as any;
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation failed, no URI returned.");

    const videoUrl = await fetchVideoAndCreateObjectURL(videoUri);
    return { url: videoUrl, videoObject: operation.response?.generatedVideos?.[0]?.video };
};

export const generateCharacterImage = async (prompt: string): Promise<string> => {
    const ai = getAi();
    const response = await retryOperation(() => ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: `${prompt}, full body shot, plain white background, photorealistic`,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: '1:1',
        },
    })) as any;
    const base64ImageBytes = response.generatedImages[0].image.imageBytes;
    if (!base64ImageBytes) throw new Error("Character image generation failed.");
    return base64ImageBytes;
};

export const generateCharacterActionPrompt = async (sceneImage: ImageFile, characterImage: ImageFile, originalPrompt: string, dialogue: string): Promise<string> => {
    const ai = getAi();
    const sceneImagePart = { inlineData: { mimeType: 'image/jpeg', data: await resizeImageForAnalysis(sceneImage.file) } };
    const characterImagePart = { inlineData: { mimeType: 'image/jpeg', data: await resizeImageForAnalysis(characterImage.file) } };

    const englishDialogue = await translateTextToEnglish(dialogue);

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: {
            parts: [
                { text: `You are a film director. The original prompt for a scene is: "${originalPrompt}". In this scene, the character will say: "${englishDialogue}". Rewrite the original prompt to include the person from the character image into the scene image. The new prompt must describe a natural action for the character that fits what they are saying. For example, if they are talking about a kitchen, they could be gesturing towards the counter. Respond with only the new prompt text.` },
                { text: "Scene Image:" },
                sceneImagePart,
                { text: "Character Image:" },
                characterImagePart
            ]
        }
    })) as GenerateContentResponse;
    return (response.text || '').trim();
};

export const generateVideoWithCharacter = async (
    prompt: string,
    sceneImage: ImageFile,
    characterImage: ImageFile,
    aspectRatio: VideoSettings['aspectRatio'],
    duration: number,
    resolution: '720p' | '1080p' = '720p'
): Promise<GeneratedVideo> => {
    const ai = getAi();
    const sceneImageBase64 = await fileToBase64(sceneImage.file);
    const characterImageBase64 = await fileToBase64(characterImage.file);

    const referenceImagesPayload: VideoGenerationReferenceImage[] = [
        { image: { imageBytes: sceneImageBase64, mimeType: sceneImage.file.type }, referenceType: VideoGenerationReferenceType.ASSET },
        { image: { imageBytes: characterImageBase64, mimeType: characterImage.file.type }, referenceType: VideoGenerationReferenceType.ASSET }
    ];

    // Reference images generally require veo-3.1-generate-preview and 720p, 16:9.
    // If 1080p is requested, we might try but it is likely to fail or be ignored by API for this specific mode.
    // We will attempt to use the requested resolution.

    let operation = await retryOperation(() => ai.models.generateVideos({
        model: 'veo-3.1-generate-preview', // This model is required for referenceImages
        prompt: prompt,
        config: {
            numberOfVideos: 1,
            referenceImages: referenceImagesPayload,
            resolution: resolution === '1080p' ? '720p' : '720p', // Enforce 720p for ref images to avoid errors
            aspectRatio: aspectRatio,
            duration: duration
        }
    })) as any;

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await retryOperation(() => ai.operations.getVideosOperation({ operation: operation })) as any;
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation with character failed.");

    const videoUrl = await fetchVideoAndCreateObjectURL(videoUri);
    return { url: videoUrl, videoObject: operation.response?.generatedVideos?.[0]?.video };
};

export const extendVideo = async (prompt: string, previousVideoObject: any, aspectRatio: VideoSettings['aspectRatio']): Promise<GeneratedVideo> => {
    if (!previousVideoObject) throw new Error("Previous video object is required to extend.");
    const ai = getAi();

    let operation = await retryOperation(() => ai.models.generateVideos({
        model: 'veo-3.1-generate-preview',
        prompt: prompt,
        video: previousVideoObject,
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: aspectRatio
        }
    })) as any;

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await retryOperation(() => ai.operations.getVideosOperation({ operation: operation })) as any;
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video extension failed.");

    const videoUrl = await fetchVideoAndCreateObjectURL(videoUri);
    return { url: videoUrl, videoObject: operation.response?.generatedVideos?.[0]?.video };
};

export const generateTransitionVideo = async (
    prompt: string,
    startImage: ImageFile,
    endImage: ImageFile,
    settings: VideoSettings,
    resolution: '720p' | '1080p' = '720p'
): Promise<GeneratedVideo> => {
    const ai = getAi();
    const startImageBase64 = await fileToBase64(startImage.file);
    const endImageBase64 = await fileToBase64(endImage.file);

    // Fallback to fast model for 1080p if a non-supported model is requested for 1080p
    const effectiveModel = resolution === '1080p' ? 'veo-3.1-fast-generate-preview' : settings.model;

    let operation = await retryOperation(() => ai.models.generateVideos({
        model: effectiveModel,
        prompt: prompt,
        image: { imageBytes: startImageBase64, mimeType: startImage.file.type },
        config: {
            numberOfVideos: 1,
            resolution: resolution,
            aspectRatio: settings.aspectRatio,
            duration: settings.duration,
            lastFrame: { imageBytes: endImageBase64, mimeType: endImage.file.type }
        }
    })) as any;

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await retryOperation(() => ai.operations.getVideosOperation({ operation: operation })) as any;
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Transition video generation failed.");

    const videoUrl = await fetchVideoAndCreateObjectURL(videoUri);
    return { url: videoUrl, videoObject: operation.response?.generatedVideos?.[0]?.video };
};

export const generateTransitionPrompt = async (startImage: ImageFile, endImage: ImageFile, userHint: string = ''): Promise<string> => {
    const ai = getAi();
    const startImagePart = { inlineData: { mimeType: 'image/jpeg', data: await resizeImageForAnalysis(startImage.file) } };
    const endImagePart = { inlineData: { mimeType: 'image/jpeg', data: await resizeImageForAnalysis(endImage.file) } };

    const prompt = `You are a film director creating a video that transitions smoothly from a start image to an end image. Describe a creative and visually interesting camera movement or effect for this transition. ${userHint ? `The user has suggested: "${userHint}". Refine this idea.` : ''} Respond with only the prompt text.`;

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [{ text: prompt }, startImagePart, endImagePart] }
    })) as GenerateContentResponse;
    return (response.text || '').trim();
};

export const generateComposedVideo = async (
    prompt: string,
    elements: ImageFile[],
    settings: VideoSettings,
    resolution: '720p' | '1080p' = '720p'
): Promise<GeneratedVideo> => {
    const ai = getAi();
    const referenceImagesPayload: VideoGenerationReferenceImage[] = [];
    for (const img of elements) {
        referenceImagesPayload.push({
            image: { imageBytes: await fileToBase64(img.file), mimeType: img.file.type },
            referenceType: VideoGenerationReferenceType.ASSET,
        });
    }

    let operation = await retryOperation(() => ai.models.generateVideos({
        model: 'veo-3.1-generate-preview',
        prompt: prompt,
        config: {
            numberOfVideos: 1,
            referenceImages: referenceImagesPayload,
            resolution: resolution === '1080p' ? '720p' : '720p', // Enforce 720p for ref images
            aspectRatio: settings.aspectRatio,
            duration: settings.duration,
        }
    })) as any;

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await retryOperation(() => ai.operations.getVideosOperation({ operation: operation })) as any;
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Composed video generation failed.");

    const videoUrl = await fetchVideoAndCreateObjectURL(videoUri);
    return { url: videoUrl, videoObject: operation.response?.generatedVideos?.[0]?.video };
};

export const generateCompositionPrompt = async (elements: ImageFile[], userHint: string): Promise<string> => {
    const ai = getAi();
    const imageParts = (await Promise.all(
        elements.map(async (image, index) => ([
            { text: `Element ${index + 1}:` },
            { inlineData: { mimeType: 'image/jpeg', data: await resizeImageForAnalysis(image.file) } },
        ]))
    )).flat();

    const prompt = `You are a creative director. You have been given several image elements and a hint about the desired video. Combine these elements into a single, cohesive scene and write a detailed prompt to generate a video. The user hint is: "${userHint}". Respond with only the new, detailed prompt.`;

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [{ text: prompt }, ...imageParts] }
    })) as GenerateContentResponse;
    return (response.text || '').trim();
};

export const generateTimelapsePrompt = async (image: ImageFile, direction: 'day-to-night' | 'night-to-day'): Promise<string> => {
    const ai = getAi();
    const imagePart = { inlineData: { mimeType: 'image/jpeg', data: await resizeImageForAnalysis(image.file) } };
    const promptText = direction === 'day-to-night'
        ? "Generate a video prompt for a timelapse of this scene transitioning from day to night. The prompt should be cinematic and descriptive, mentioning the changing light, shadows, and artificial lights turning on."
        : "Generate a video prompt for a timelapse of this scene transitioning from night to day. The prompt should be cinematic and descriptive, mentioning the city lights turning off and the sun rising.";

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [{ text: promptText }, imagePart] }
    })) as GenerateContentResponse;
    return (response.text || '').trim();
};

export const removeFurnitureFromImage = async (image: ImageFile): Promise<string> => {
    const ai = getAi();
    const imageBase64 = await resizeImageForAnalysis(image.file);

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { data: imageBase64, mimeType: 'image/jpeg' } },
                { text: 'Remove every single piece of furniture and interior object to leave the room completely empty. Specifically remove: beds, bed frames, mattresses, pillows, blankets, bedside tables, wardrobes, cabinets, shelves, tables, chairs, sofas, armchairs, rugs, carpets, curtains, blinds, lamps, light fixtures, chandeliers, electronics, decorations, wall art, and plants. The result should be a vacant architectural shell with only walls, floor, ceiling, windows, and doors visible. Inpaint the background to look like a pristine, empty room. Remove all cast shadows and reflections.' },
            ],
        },
        config: { responseModalities: [Modality.IMAGE] },
    })) as GenerateContentResponse;

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }
    throw new Error("Failed to remove furniture from image.");
};

export const generateEmptySiteImage = async (image: ImageFile): Promise<string> => {
    const ai = getAi();
    const imageBase64 = await resizeImageForAnalysis(image.file);

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { data: imageBase64, mimeType: 'image/jpeg' } },
                { text: 'Remove the main building, front gate, fence, and any garden structures in the center. Transform the area into a clean, flat, empty construction site with dirt or concrete ground. Keep the surrounding context (neighboring buildings, trees, sky, street) exactly the same. Ensure the perspective and lighting match the original.' },
            ],
        },
        config: { responseModalities: [Modality.IMAGE] },
    })) as GenerateContentResponse;

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }
    throw new Error("Failed to generate empty site image.");
};


export const getFurnitureAnimationPrompt = (style: 'fly-in' | 'rise-up' | 'explode' | 'zigzag'): string => {
    switch (style) {
        case 'fly-in': return "Cinematic visual effect where furniture flies into the room from behind the camera and sides in a chaotic whirlwind, then settles perfectly into place.";
        case 'rise-up': return "Visual effect where furniture slides vertically upward from the floor, growing from the ground up to fill the empty space.";
        case 'explode': return "A dynamic video where furniture magically assembles itself from scattered parts. Cushions, legs, and surfaces fly together from all directions to form the final furniture pieces in the room.";
        case 'zigzag': return "Playful stop-motion style video where furniture slides across the floor in rapid zigzag patterns to reach their spots.";
        default: return "A video where furniture appears in the empty room.";
    }
};

export const swapMaterialOnImage = async (image: ImageFile, prompt: string): Promise<string> => {
    const ai = getAi();
    const imageBase64 = await resizeImageForAnalysis(image.file);

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { data: imageBase64, mimeType: 'image/jpeg' } },
                { text: `In this image, perform the following material change: "${prompt}". Only change the specified material, keeping the rest of the image identical.` },
            ],
        },
        config: { responseModalities: [Modality.IMAGE] },
    })) as GenerateContentResponse;

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }
    throw new Error("Failed to swap material on image.");
};

export const generateSketchFromImage = async (image: ImageFile): Promise<string> => {
    const ai = getAi();
    const imageBase64 = await resizeImageForAnalysis(image.file);

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { data: imageBase64, mimeType: 'image/jpeg' } },
                { text: `Convert this image into a high-quality, black and white pencil sketch. Maintain all architectural details, perspective, and composition exactly as they are. The style should look like a hand-drawn architectural drawing on white paper.` },
            ],
        },
        config: { responseModalities: [Modality.IMAGE] },
    })) as GenerateContentResponse;

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }
    throw new Error("Failed to generate sketch from image.");
};

export const renderSketchToImage = async (image: ImageFile, prompt: string): Promise<string> => {
    const ai = getAi();
    const imageBase64 = await resizeImageForAnalysis(image.file);

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { data: imageBase64, mimeType: 'image/jpeg' } },
                { text: `Turn this sketch into a realistic image based on the following description: "${prompt}".` },
            ],
        },
        config: { responseModalities: [Modality.IMAGE] },
    })) as GenerateContentResponse;

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }
    throw new Error("Failed to render sketch to image.");
};

export const generateSketchToRealityPrompt = async (realImage: ImageFile): Promise<string> => {
    const ai = getAi();
    const imagePart = { inlineData: { mimeType: 'image/jpeg', data: await resizeImageForAnalysis(realImage.file) } };

    const prompt = "Analyze this image. Describe the scene in detail (architecture, environment, lighting, mood). Then, generate a video prompt that starts with a hand holding a pencil or paintbrush, gently coloring over a black-and-white sketch of this exact scene. As the hand paints, the sketch transforms into the realistic, full-color version shown in the image. Mention dynamic elements like moving clouds, swaying trees, or passing cars to make the final reality feel alive. Respond with only the final video prompt text.";

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [{ text: prompt }, imagePart] }
    })) as GenerateContentResponse;
    return (response.text || '').trim();
};

export const generateExtensionPrompt = async (lastFrameImage: ImageFile, originalPrompt: string): Promise<string> => {
    const ai = getAi();
    const imagePart = { inlineData: { mimeType: 'image/jpeg', data: await resizeImageForAnalysis(lastFrameImage.file) } };

    const prompt = `Based on the last frame of a video and its original prompt, suggest a short, descriptive prompt for what should happen next to extend the video. The original prompt was: "${originalPrompt}". Respond with only the new prompt text.`;

    const response = await retryOperation(() => ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [{ text: prompt }, imagePart] }
    })) as GenerateContentResponse;
    return (response.text || '').trim();
};

export const generateVideoFromText = async (
    prompt: string,
    settings: VideoSettings,
    resolution: '720p' | '1080p' = '720p'
): Promise<GeneratedVideo> => {
    const ai = getAi();
    // Fallback to fast model for 1080p if a non-supported model is requested for 1080p
    const effectiveModel = resolution === '1080p' ? 'veo-3.1-fast-generate-preview' : settings.model;

    let operation = await retryOperation(() => ai.models.generateVideos({
        model: effectiveModel,
        prompt: prompt,
        config: {
            numberOfVideos: 1,
            resolution: resolution,
            aspectRatio: settings.aspectRatio,
            duration: settings.duration
        }
    })) as any;

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await retryOperation(() => ai.operations.getVideosOperation({ operation: operation })) as any;
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Text to video generation failed, no URI returned.");

    const videoUrl = await fetchVideoAndCreateObjectURL(videoUri);
    return { url: videoUrl, videoObject: operation.response?.generatedVideos?.[0]?.video };
};

export const generateSalesVideo = async (
    characterImage: ImageFile,
    productImage: ImageFile,
    prompt: string,
    dialogue: string,
    pose: string,
    settings: VideoSettings,
    resolution: '720p' | '1080p' = '720p'
): Promise<GeneratedVideo> => {
    const ai = getAi();
    const characterBase64 = await fileToBase64(characterImage.file);
    const productBase64 = await fileToBase64(productImage.file);

    const fullVisualPrompt = `A high quality commercial video. The character (reference image 1) is ${pose} and interacting with the product (reference image 2). ${prompt}`;

    const referenceImagesPayload: VideoGenerationReferenceImage[] = [
        {
            image: { imageBytes: characterBase64, mimeType: characterImage.file.type },
            referenceType: VideoGenerationReferenceType.ASSET,
        },
        {
            image: { imageBytes: productBase64, mimeType: productImage.file.type },
            referenceType: VideoGenerationReferenceType.ASSET,
        }
    ];

    // VEO 3.1 Generate Preview requirement for ref images: 720p, 16:9.
    let operation = await retryOperation(() => ai.models.generateVideos({
        model: 'veo-3.1-generate-preview',
        prompt: fullVisualPrompt,
        config: {
            numberOfVideos: 1,
            referenceImages: referenceImagesPayload,
            resolution: resolution === '1080p' ? '720p' : '720p', // Force 720p to avoid errors with ref images
            aspectRatio: '16:9', // Strict requirement per docs
            duration: settings.duration,
        }
    })) as any;

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await retryOperation(() => ai.operations.getVideosOperation({ operation: operation })) as any;
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Sales video generation failed.");

    let videoUrl = await fetchVideoAndCreateObjectURL(videoUri);
    let videoObject = operation.response?.generatedVideos?.[0]?.video;

    // Handle Dialogue
    if (dialogue.trim()) {
        const gender = await getCharacterGender(characterImage);
        const audioBase64 = await generateSpeech(dialogue, gender);
        const combinedUrl = await combineVideoAndAudio(videoUrl, audioBase64);
        URL.revokeObjectURL(videoUrl); // clean up silent video
        videoUrl = combinedUrl;
    }

    return { url: videoUrl, videoObject };
};