

import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import type { TimelineClip, AudioTrack } from '../types';
import type { ThemeStyles } from '../themes';
import VideoPlayer from './VideoPlayer';
import AudioTrackEditor from './AudioTrackEditor';
import Spinner from './Spinner';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import JSZip from 'jszip';
import saveAs from 'file-saver';


interface TimelineProps {
  clips: TimelineClip[];
  onClipsChange: (clips: TimelineClip[]) => void;
  onRemoveClip: (clipId: string) => void;
  themeStyles: ThemeStyles;
  t: (key: any, vars?: Record<string, string | number>) => string;
}

const PlayAllIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m15 12 5 3-5 3v-6Z" />
    </svg>
);
const StopIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 9.563C9 9.252 9.252 9 9.563 9h4.874c.311 0 .563.252.563.563v4.874c0 .311-.252.563-.563.563H9.563A.562.562 0 0 1 9 14.437V9.564Z" />
    </svg>
);
const ImportIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
);
const DownloadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
);

const getVideoDuration = (url: string): Promise<number> => {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      resolve(video.duration);
      video.remove();
    };
    video.onerror = () => {
      console.error(`Could not load metadata for video: ${url}`);
      resolve(8); // Fallback to a default duration on error
      video.remove();
    };
    video.src = url;
  });
};


const Timeline: React.FC<TimelineProps> = ({ clips, onClipsChange, onRemoveClip, themeStyles, t }) => {
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoPlayerRef = useRef<HTMLVideoElement>(null);
  const animationFrameId = useRef<number | null>(null);

  const [activeClip, setActiveClip] = useState<TimelineClip | null>(null);
  const [audioTrack, setAudioTrack] = useState<AudioTrack | null>(null);
  const [isSequencePlaying, setIsSequencePlaying] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isCombining, setIsCombining] = useState(false);
  const [combiningProgress, setCombiningProgress] = useState(0);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);

  // New state for unified timeline
  const [clipDurations, setClipDurations] = useState<Record<string, number>>({});
  const [durationsLoading, setDurationsLoading] = useState(false);
  const [globalTime, setGlobalTime] = useState(0);

  const handleStopSequence = useCallback(() => {
    if (!isSequencePlaying) return;
    setIsSequencePlaying(false);
    if (videoPlayerRef.current) videoPlayerRef.current.pause();
    if (audioRef.current) audioRef.current.pause();
  }, [isSequencePlaying]);

  useEffect(() => {
    if (clips.length > 0 && (!activeClip || !clips.find(c => c.id === activeClip.id))) {
        setActiveClip(clips[0]);
    } else if (clips.length === 0) {
        setActiveClip(null);
        if(isSequencePlaying) handleStopSequence();
    }
  }, [clips, activeClip, isSequencePlaying, handleStopSequence]);

  useEffect(() => {
    const getDurations = async () => {
        const clipsToLoad = clips.filter(c => !clipDurations[c.id]);
        if (clipsToLoad.length === 0) return;

        setDurationsLoading(true);
        const newDurations: Record<string, number> = {};
        await Promise.all(clipsToLoad.map(async (clip) => {
            newDurations[clip.id] = await getVideoDuration(clip.videoUrl);
        }));
        
        if (Object.keys(newDurations).length > 0) {
            setClipDurations(prev => ({ ...prev, ...newDurations }));
        }
        setDurationsLoading(false);
    };
    getDurations();
  }, [clips, clipDurations]);

  const { clipStartOffsets, totalDuration } = useMemo(() => {
    const offsets: Record<string, number> = {};
    let currentOffset = 0;
    clips.forEach(clip => {
        offsets[clip.id] = currentOffset;
        const duration = clipDurations[clip.id] || 0;
        currentOffset += duration;
    });
    return { clipStartOffsets: offsets, totalDuration: currentOffset };
  }, [clips, clipDurations]);


  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    dragItem.current = index;
    e.dataTransfer.effectAllowed = 'move';
    setDraggedIndex(index);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    dragOverItem.current = index;
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
     if (dragItem.current !== null && dragOverItem.current !== null && dragItem.current !== dragOverItem.current) {
        const newClips = [...clips];
        const dragItemContent = newClips.splice(dragItem.current, 1)[0];
        newClips.splice(dragOverItem.current, 0, dragItemContent);
        onClipsChange(newClips);
    }
    dragItem.current = null;
    dragOverItem.current = null;
    setDraggedIndex(null);
  };
  
  const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    // Reset dragged state regardless of drop success
    dragItem.current = null;
    dragOverItem.current = null;
    setDraggedIndex(null);
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  // --- Audio Drag and Drop ---
  const handleAudioDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        if (file.type.startsWith('audio/')) {
            const url = URL.createObjectURL(file);
            const audio = new Audio(url);
            audio.onloadedmetadata = () => {
                const newTrack: AudioTrack = {
                    id: `${file.name}-${file.lastModified}`,
                    file: file,
                    url: url,
                    name: file.name,
                    duration: audio.duration,
                    startTime: 0,
                    endTime: audio.duration,
                };
                // Revoke old URL if it exists
                if (audioTrack) {
                    URL.revokeObjectURL(audioTrack.url);
                }
                setAudioTrack(newTrack);
            };
        }
        e.dataTransfer.clearData();
    }
  };

  // --- Sequence Playback & Playhead Logic ---
  const stopPlaybackLoop = () => {
    if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
    }
  };

  const startPlaybackLoop = useCallback(() => {
    stopPlaybackLoop();

    const loop = () => {
        const video = videoPlayerRef.current;
        if (!isSequencePlaying || !video || !activeClip) {
            stopPlaybackLoop();
            return;
        }

        const activeClipStartTime = clipStartOffsets[activeClip.id] ?? 0;
        const newGlobalTime = activeClipStartTime + video.currentTime;
        setGlobalTime(newGlobalTime);
        
        // Audio sync and play/pause logic
        if (audioRef.current && audioTrack) {
            const audioDurationOnTimeline = audioTrack.endTime - audioTrack.startTime;
            if (newGlobalTime < audioDurationOnTimeline) {
                const expectedAudioTime = newGlobalTime + audioTrack.startTime;
                if (audioRef.current.paused) {
                    audioRef.current.play().catch(console.error);
                }
                if (Math.abs(audioRef.current.currentTime - expectedAudioTime) > 0.25) {
                    audioRef.current.currentTime = expectedAudioTime;
                }
            } else {
                if (!audioRef.current.paused) {
                    audioRef.current.pause();
                }
            }
        }
        
        animationFrameId.current = requestAnimationFrame(loop);
    };
    animationFrameId.current = requestAnimationFrame(loop);
  }, [isSequencePlaying, activeClip, clipStartOffsets, audioTrack]);
  

  useEffect(() => {
    if (isSequencePlaying && activeClip) {
        startPlaybackLoop();
    } else {
        stopPlaybackLoop();
    }
    return () => stopPlaybackLoop();
  }, [isSequencePlaying, activeClip, startPlaybackLoop]);


  const handleGlobalSeek = (newTime: number) => {
    if (totalDuration === 0) return;
    const clampedTime = Math.max(0, Math.min(newTime, totalDuration));
    
    let targetClip: TimelineClip | null = null;
    let localTime = 0;
    
    for (const clip of clips) {
        const clipStart = clipStartOffsets[clip.id] ?? 0;
        const clipDuration = clipDurations[clip.id] || totalDuration / clips.length;
        const clipEnd = clipStart + clipDuration;

        if (clampedTime >= clipStart && clampedTime < clipEnd) {
            targetClip = clip;
            localTime = clampedTime - clipStart;
            break;
        }
    }
    
    if (!targetClip && clampedTime >= totalDuration && clips.length > 0) {
        targetClip = clips[clips.length - 1];
        localTime = clipDurations[targetClip.id] ?? 0;
    }

    if (targetClip) {
        if (isSequencePlaying) handleStopSequence();
        setGlobalTime(clampedTime);
        if (activeClip?.id !== targetClip.id) setActiveClip(targetClip);
        
        setTimeout(() => {
            if (videoPlayerRef.current) videoPlayerRef.current.currentTime = localTime;
        }, 50);

        if (audioRef.current && audioTrack) {
            const newAudioTime = clampedTime + audioTrack.startTime;
            const audioDurationOnTimeline = audioTrack.endTime - audioTrack.startTime;
            if (clampedTime < audioDurationOnTimeline) {
                audioRef.current.currentTime = newAudioTime;
            }
        }
    }
  };

  const handlePlayAll = () => {
    if (clips.length === 0 || isSequencePlaying) return;
    const startTime = globalTime >= totalDuration ? 0 : globalTime;
    handleGlobalSeek(startTime);
    setIsSequencePlaying(true);
    if (audioRef.current && audioTrack) {
        const audioDurationOnTimeline = audioTrack.endTime - audioTrack.startTime;
        if (startTime < audioDurationOnTimeline) {
            audioRef.current.currentTime = startTime + audioTrack.startTime;
            audioRef.current.play().catch(console.error);
        }
    }
  };

  const handleTogglePlay = () => {
    isSequencePlaying ? handleStopSequence() : handlePlayAll();
  };

  const handleVideoEnded = useCallback(() => {
    if (!isSequencePlaying || !activeClip) return;
    const currentIndex = clips.findIndex(c => c.id === activeClip.id);
    
    if (currentIndex > -1 && currentIndex < clips.length - 1) {
      setActiveClip(clips[currentIndex + 1]);
    } else {
      setGlobalTime(totalDuration);
      handleStopSequence();
    }
  }, [isSequencePlaying, activeClip, clips, totalDuration, handleStopSequence]);
  
  const handleVideoPause = useCallback(() => {
    if (isSequencePlaying) {
      handleStopSequence();
    }
  }, [isSequencePlaying, handleStopSequence]);
  
  const handleVideoSeek = useCallback((localTime: number) => {
    if (activeClip) {
        const activeClipStartTime = clipStartOffsets[activeClip.id] ?? 0;
        const newGlobalTime = activeClipStartTime + localTime;
        setGlobalTime(newGlobalTime);
        if (audioRef.current && audioTrack) {
            const newAudioTime = newGlobalTime + audioTrack.startTime;
            const audioDurationOnTimeline = audioTrack.endTime - audioTrack.startTime;
            if (newGlobalTime < audioDurationOnTimeline) {
                audioRef.current.currentTime = newAudioTime;
            }
        }
    }
  }, [activeClip, clipStartOffsets, audioTrack]);

  // --- Video Import Logic ---
  const generateVideoThumbnail = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        const objectUrl = URL.createObjectURL(file);
        video.src = objectUrl;

        video.onloadeddata = () => {
            video.currentTime = Math.min(1, video.duration / 2); 
        };
        
        video.onseeked = () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                URL.revokeObjectURL(objectUrl);
                return reject(new Error('Canvas context not available'));
            }
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const thumbnailUrl = canvas.toDataURL('image/jpeg');
            URL.revokeObjectURL(objectUrl);
            video.remove();
            resolve(thumbnailUrl);
        };

        video.onerror = (e) => {
            URL.revokeObjectURL(objectUrl);
            video.remove();
            console.error("Error loading video for thumbnail generation:", e);
            reject(new Error('Failed to load video file for thumbnail generation.'));
        };
    });
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleVideoImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    setIsImporting(true);
    try {
        const newClipsPromises = Array.from(files)
            .filter((file: File) => file.type.startsWith('video/'))
            .map(async (file: File) => {
                const thumbnailUrl = await generateVideoThumbnail(file);
                const videoUrl = URL.createObjectURL(file);
                const newClip: TimelineClip = {
                    id: `imported-${file.name}-${file.lastModified}-${Math.random()}`,
                    prompt: file.name,
                    thumbnailUrl,
                    videoUrl,
                };
                return newClip;
            });
        
        const newClips = await Promise.all(newClipsPromises);
        onClipsChange([...clips, ...newClips]);

    } catch (error) {
        console.error("Failed to import videos:", error);
        alert(`An error occurred while importing videos: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
        setIsImporting(false);
        if(event.target) event.target.value = '';
    }
  };
  
  // --- Export Logic ---
  const handleDownloadAll = async () => {
    if (clips.length === 0 || isDownloadingAll || isCombining) return;
    setIsDownloadingAll(true);
    try {
      const zip = new JSZip();
      for (const [index, clip] of clips.entries()) {
        const response = await fetch(clip.videoUrl);
        const blob = await response.blob();
        const sanitizedPrompt = clip.prompt
            .replace(/[^\p{L}\p{N}\s]/gu, '')
            .replace(/\s+/g, '_')
            .substring(0, 50);
        const sceneName = t('timelineClipScene', { index: index + 1 }).replace(/\s/g, '_');
        const fileName = `${sceneName}_${sanitizedPrompt}.mp4`;
        zip.file(fileName, blob);
      }
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, t('timelineAllClipsZipName'));
    } catch (error) {
        console.error("Failed to download all clips:", error);
        alert(error instanceof Error ? error.message : String(error));
    } finally {
        setIsDownloadingAll(false);
    }
  };

  const handleCombine = async () => {
    if (clips.length < 1 || isCombining || isDownloadingAll) return;

    setIsCombining(true);
    setCombiningProgress(0);
    try {
        const ffmpeg = new FFmpeg();
        ffmpeg.on('log', ({ message }) => {
            console.log(message); // For debugging
        });
        ffmpeg.on('progress', ({ progress }) => {
            setCombiningProgress(Math.min(1, Math.max(0, progress)));
        });

        const baseURL = 'https://aistudiocdn.com/@ffmpeg/core@0.12.6/dist/umd';
        await ffmpeg.load({
            coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
            wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
            workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
        });

        let concatList = '';
        for (const [index, clip] of clips.entries()) {
            const fileName = `input${index}.mp4`;
            await ffmpeg.writeFile(fileName, await fetchFile(clip.videoUrl));
            concatList += `file '${fileName}'\n`;
        }
        await ffmpeg.writeFile('concat.txt', concatList);

        await ffmpeg.exec(['-f', 'concat', '-safe', '0', '-i', 'concat.txt', '-c', 'copy', 'output.mp4']);

        const data = await ffmpeg.readFile('output.mp4');
        const blob = new Blob([(data as Uint8Array).buffer], { type: 'video/mp4' });
        
        saveAs(blob, t('timelineCombinedVideoName'));

    } catch (error) {
        console.error("Failed to combine videos:", error);
        alert(`An error occurred during video processing: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
        setIsCombining(false);
    }
  };
  
  const combineButtonClasses = themeStyles.button;
  const isBusy = isImporting || isDownloadingAll || isCombining || durationsLoading;

  return (
    <div className="p-6 h-full flex flex-col min-h-0">
      <div className="flex justify-between items-center mb-2 flex-shrink-0 gap-2 flex-wrap">
        <h2 className="text-xl font-semibold text-white">{t('timelineTitle')}</h2>
        <div className="flex gap-2">
            <input 
              ref={fileInputRef}
              type="file"
              multiple
              accept="video/*"
              className="hidden"
              onChange={handleVideoImport}
            />
             <button
              onClick={handleImportClick}
              disabled={isBusy}
              className={`flex items-center text-white px-3 py-2 text-sm rounded-md disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${combineButtonClasses}`}
            >
              {isImporting ? (
                  <><Spinner /><span className="ml-2">{t('timelineImporting')}</span></>
              ) : (
                  <><ImportIcon />{t('timelineImportVideo')}</>
              )}
            </button>
            <button
              onClick={handleDownloadAll}
              disabled={isBusy || clips.length < 1}
              className={`flex items-center text-white px-3 py-2 text-sm rounded-md disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${combineButtonClasses}`}
            >
              {isDownloadingAll ? (
                  <><Spinner /><span className="ml-2">{t('timelineDownloadAllLoading')}</span></>
              ) : (
                  <><DownloadIcon />{t('timelineDownloadAll')}</>
              )}
            </button>

            {isSequencePlaying ? (
                 <button
                    onClick={handleStopSequence}
                    className={`flex items-center text-white px-3 py-2 text-sm rounded-md transition-colors bg-red-700 hover:bg-red-800`}
                >
                    <StopIcon />
                    {t('timelineStopSequence')}
                </button>
            ) : (
                <button
                    onClick={handlePlayAll}
                    disabled={isBusy || clips.length < 1}
                    className={`flex items-center text-white px-3 py-2 text-sm rounded-md disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${combineButtonClasses}`}
                >
                    <PlayAllIcon />
                    {t('timelinePlayAll')}
                </button>
            )}
           
            <button
              onClick={handleCombine}
              disabled={isBusy || clips.length < 1}
              className={`text-white px-4 py-2 rounded-md disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${combineButtonClasses}`}
            >
              {isCombining ? (
                <><Spinner /><span className="ml-2">{t('timelineCombineButtonLoading')}</span></>
              ) : (
                t('timelineCombineButton')
              )}
            </button>
        </div>
      </div>
      
      {isCombining && (
        <div className="w-full bg-gray-700/50 rounded-full h-2.5 my-2 flex-shrink-0">
            <div 
                className="bg-green-500 h-2.5 rounded-full transition-all duration-150 ease-linear" 
                style={{ width: `${combiningProgress * 100}%` }}
            ></div>
        </div>
      )}

      {/* Main Video Player */}
      <div className="flex-grow rounded-lg overflow-hidden bg-black/20 relative mb-4 min-h-0">
        {activeClip ? (
            <VideoPlayer 
                ref={videoPlayerRef}
                key={activeClip.id}
                src={activeClip.videoUrl} 
                poster={activeClip.thumbnailUrl}
                autoPlay={isSequencePlaying}
                onEnded={handleVideoEnded}
                onPause={handleVideoPause}
                onSeek={handleVideoSeek}
            />
        ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-500 text-center">
                 <div>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mx-auto text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="mt-2">{t('timelinePlayerPlaceholder')}</p>
                </div>
            </div>
        )}
      </div>

      {/* Timeline Tracks Area */}
      <div className="flex-shrink-0 h-40">
        {audioTrack ? (
          <AudioTrackEditor
            track={audioTrack}
            onTrackChange={setAudioTrack}
            onRemove={() => {
              URL.revokeObjectURL(audioTrack.url);
              setAudioTrack(null);
            }}
            isPlaying={isSequencePlaying}
            onTogglePlay={handleTogglePlay}
            globalTime={globalTime}
            totalDuration={totalDuration > 0 ? totalDuration : audioTrack.duration}
            onSeek={handleGlobalSeek}
            clips={clips}
            onClipsChange={onClipsChange}
            clipDurations={clipDurations}
            clipStartOffsets={clipStartOffsets}
            activeClip={activeClip}
            t={t}
          />
        ) : (
          <div className="w-full h-full flex flex-col space-y-2">
            {/* Video Clips Track */}
            <div
              className="flex-grow bg-black/20 rounded-md p-2 flex space-x-2 overflow-x-auto relative"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
            >
              {clips.map((clip, index) => (
                <div
                  key={clip.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragEnter={(e) => handleDragEnter(e, index)}
                  onDragEnd={handleDragEnd}
                  onClick={() => setActiveClip(clip)}
                  className={`relative group flex-shrink-0 w-32 h-full rounded-md cursor-grab transition-all duration-200 ${
                    draggedIndex === index ? 'opacity-30 scale-95' : 'opacity-100'
                  } ${activeClip?.id === clip.id ? 'ring-2 ring-red-500' : ''}`}
                  title={clip.prompt}
                >
                  <img
                    src={clip.thumbnailUrl}
                    alt={clip.prompt}
                    className="w-full h-full object-cover rounded-md pointer-events-none"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-1 text-white text-xs truncate rounded-b-md">
                    {t('timelineClipScene', { index: index + 1 })}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveClip(clip.id);
                    }}
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label={t('timelineRemoveAriaLabel')}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {clips.length === 0 && (
                <div className="w-full h-full flex items-center justify-center text-gray-500 text-center p-4">
                  {t('timelineTrackPlaceholder')}
                </div>
              )}
            </div>
            {/* Audio Dropzone */}
            <div
              className="h-12 flex-shrink-0 flex items-center justify-center text-gray-500 text-center rounded-lg border-2 border-dashed border-gray-700 hover:border-red-500 transition-colors"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleAudioDrop}
            >
              <div className="flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 6l12-3" /></svg>
                  <p className="text-sm">{t('timelineDropAudioPlaceholder')}</p>
              </div>
            </div>
          </div>
        )}
        <audio ref={audioRef} src={audioTrack?.url} loop={false} />
      </div>

    </div>
  );
};

export default Timeline;
