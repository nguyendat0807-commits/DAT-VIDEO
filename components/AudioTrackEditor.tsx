

import React, { useRef, useCallback, useState, useEffect, useMemo } from 'react';
import type { AudioTrack, TimelineClip } from '../types';

interface AudioTrackEditorProps {
  track: AudioTrack;
  onTrackChange: (track: AudioTrack) => void;
  onRemove: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  globalTime: number;
  totalDuration: number;
  onSeek: (time: number) => void;
  clips: TimelineClip[];
  onClipsChange: (clips: TimelineClip[]) => void;
  clipDurations: Record<string, number>;
  clipStartOffsets: Record<string, number>;
  t: (key: any, vars?: Record<string, string | number>) => string;
  activeClip: TimelineClip | null;
}

const PlayIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z"></path></svg>
);
const PauseIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z"></path></svg>
);

const formatTime = (timeInSeconds: number) => {
  if (isNaN(timeInSeconds) || timeInSeconds < 0) return '00:00';
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const TimelineRuler = React.memo(({ duration }: { duration: number }) => {
  if (duration <= 0) return <div className="h-6" />;

  const ticks = useMemo(() => {
    const tickMarks = [];
    let interval = 1;
    if (duration > 120) interval = 15;
    else if (duration > 60) interval = 10;
    else if (duration > 30) interval = 5;
    else if (duration > 10) interval = 2;

    const numTicks = Math.floor(duration / interval);

    for (let i = 0; i <= numTicks; i++) {
      const time = i * interval;
      const position = (time / duration) * 100;
      if (position > 98 && i !== numTicks) continue;
      
      tickMarks.push(
        <div key={time} className="absolute h-full top-0" style={{ left: `${position}%` }}>
          <div className="w-px h-1/2 bg-gray-600"></div>
          <span className="absolute -bottom-0.5 transform -translate-x-1/2 text-gray-500">{formatTime(time)}</span>
        </div>
      );
    }
    return tickMarks;
  }, [duration]);

  return <div className="relative h-6 w-full text-xs mb-1">{ticks}</div>;
});


const AudioTrackEditor: React.FC<AudioTrackEditorProps> = ({ 
    track, 
    onTrackChange, 
    onRemove, 
    isPlaying, 
    onTogglePlay, 
    globalTime, 
    totalDuration,
    onSeek,
    clips,
    onClipsChange,
    clipDurations,
    clipStartOffsets,
    t,
    activeClip
}) => {
    const timelineContainerRef = useRef<HTMLDivElement>(null);
    const audioTrackRef = useRef<HTMLDivElement>(null);
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    const [draggingHandle, setDraggingHandle] = useState<'start' | 'end' | null>(null);
    const [isSeeking, setIsSeeking] = useState(false);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);


    const waveformData = useMemo(() => 
        Array.from({ length: 150 }, () => Math.random() * 0.8 + 0.2),
    []);

    const calculateTimeFromX = useCallback((clientX: number) => {
        if (!timelineContainerRef.current) return 0;
        const rect = timelineContainerRef.current.getBoundingClientRect();
        const x = clientX - rect.left;
        const percentage = Math.max(0, Math.min(1, x / rect.width));
        return percentage * totalDuration;
    }, [totalDuration]);
    
    // Video Clip Drag & Drop Handlers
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

    const handleDragEnd = () => {
        dragItem.current = null;
        dragOverItem.current = null;
        setDraggedIndex(null);
    };
    
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    const handleTimelineMouseDown = (e: React.MouseEvent) => {
      // Prevent starting a seek when dragging a trim handle
      if ((e.target as HTMLElement).closest('[data-handle="trim"]')) {
          return;
      }
      setIsSeeking(true);
      onSeek(calculateTimeFromX(e.clientX));
    };

    const handleTimelineMouseMove = useCallback((e: MouseEvent) => {
        if (!isSeeking) return;
        e.preventDefault();
        onSeek(calculateTimeFromX(e.clientX));
    }, [isSeeking, onSeek, calculateTimeFromX]);

    const handleTimelineMouseUp = useCallback(() => {
        setIsSeeking(false);
    }, []);

    const handleAudioTrimMouseMove = useCallback((e: MouseEvent) => {
        if (!draggingHandle || !audioTrackRef.current) return;
        e.preventDefault();
        const rect = audioTrackRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percentage = Math.max(0, Math.min(1, x / rect.width));
        const time = percentage * track.duration;

        const newTrack = { ...track };
        if (draggingHandle === 'start') {
            newTrack.startTime = Math.min(time, newTrack.endTime - 0.1);
        } else {
            newTrack.endTime = Math.max(time, newTrack.startTime + 0.1);
        }
        onTrackChange(newTrack);

    }, [draggingHandle, track, onTrackChange]);

    const handleAudioTrimMouseUp = useCallback(() => {
        setDraggingHandle(null);
    }, []);

    useEffect(() => {
        if (isSeeking) {
            window.addEventListener('mousemove', handleTimelineMouseMove);
            window.addEventListener('mouseup', handleTimelineMouseUp);
        }
        if (draggingHandle) {
            window.addEventListener('mousemove', handleAudioTrimMouseMove);
            window.addEventListener('mouseup', handleAudioTrimMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleTimelineMouseMove);
            window.removeEventListener('mouseup', handleTimelineMouseUp);
            window.removeEventListener('mousemove', handleAudioTrimMouseMove);
            window.removeEventListener('mouseup', handleAudioTrimMouseUp);
        };
    }, [isSeeking, draggingHandle, handleTimelineMouseMove, handleTimelineMouseUp, handleAudioTrimMouseMove, handleAudioTrimMouseUp]);

    const playheadPercentage = totalDuration > 0 ? (globalTime / totalDuration) * 100 : 0;
    const audioStartPercentage = (track.startTime / track.duration) * 100;
    const audioEndPercentage = (track.endTime / track.duration) * 100;

    return (
        <div className="w-full h-full flex items-center space-x-3 text-white">
            <div className="flex flex-col space-y-2 items-center self-stretch justify-center h-full pt-6">
                 <button onClick={onTogglePlay} className="p-2 rounded-full bg-black/30 hover:bg-black/50 transition-colors">
                    {isPlaying ? <PauseIcon /> : <PlayIcon />}
                </button>
            </div>
            
            <div className="flex-grow flex flex-col justify-center min-w-0 h-full">
                <div className="flex justify-between items-baseline">
                    <p className="text-sm truncate font-medium" title={track.name}>{track.name}</p>
                    <p className="text-xs text-gray-400 font-mono">
                        {formatTime(globalTime)} / {formatTime(totalDuration)}
                    </p>
                </div>
                
                <div className="flex-grow w-full flex flex-col min-h-0">
                    <TimelineRuler duration={totalDuration} />
                    <div ref={timelineContainerRef} className="relative w-full flex-grow cursor-pointer group flex flex-col" onMouseDown={handleTimelineMouseDown}>
                        {/* Video Track */}
                         <div 
                            className="relative h-1/2 w-full bg-gray-900/50 flex items-center overflow-hidden rounded-t-md border-b border-gray-700"
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                        >
                             {clips.map((clip, index) => {
                                const duration = clipDurations[clip.id] || 0;
                                const width = totalDuration > 0 ? (duration / totalDuration) * 100 : 0;
                                const left = totalDuration > 0 ? (clipStartOffsets[clip.id] / totalDuration) * 100 : 0;
                                return (
                                <div
                                    key={clip.id}
                                    draggable
                                    onDragStart={(e) => handleDragStart(e, index)}
                                    onDragEnter={(e) => handleDragEnter(e, index)}
                                    onDragEnd={handleDragEnd}
                                    style={{ left: `${left}%`, width: `${width}%` }}
                                    className={`absolute h-full border-x border-sky-500/50 group overflow-hidden cursor-grab transition-opacity ${
                                        draggedIndex === index ? 'opacity-30' : ''
                                    }`}
                                    title={clip.prompt}
                                >
                                    <img src={clip.thumbnailUrl} alt={`Scene ${index + 1}`} className="w-full h-full object-cover pointer-events-none" />
                                    <div className="absolute bottom-0 left-0 right-0 p-1 bg-black/60 text-white text-xs truncate">
                                        {t('timelineClipScene', { index: index + 1 })}
                                    </div>
                                    {clip.id === activeClip?.id && (
                                        <div className="absolute inset-0 ring-2 ring-red-500 ring-inset pointer-events-none"></div>
                                    )}
                                </div>
                                );
                            })}
                        </div>
                        {/* Audio Track */}
                        <div ref={audioTrackRef} className="relative h-1/2 w-full bg-gray-800/70 flex items-center overflow-hidden rounded-b-md">
                            <div className="absolute inset-0 flex items-center w-full gap-[2px] px-1">
                                {waveformData.map((h, i) => (
                                    <div key={i} className="bg-gray-500/50 w-full rounded-sm" style={{ height: `${h * 80}%` }}></div>
                                ))}
                            </div>
                            <div className="absolute inset-0 flex items-center gap-[2px] px-1" style={{ clipPath: `inset(0 ${100 - audioEndPercentage}% 0 ${audioStartPercentage}%)` }}>
                                {waveformData.map((h, i) => (
                                    <div key={i} className="bg-red-500 w-full rounded-sm" style={{ height: `${h * 80}%` }}></div>
                                ))}
                            </div>

                             {/* Start Handle */}
                            <div
                                data-handle="trim"
                                className="absolute top-0 bottom-0 -translate-x-1/2 w-2.5 h-full bg-yellow-400/80 hover:bg-yellow-300 cursor-ew-resize flex items-center justify-center group z-10"
                                style={{ left: `${audioStartPercentage}%` }}
                                onMouseDown={(e) => { e.stopPropagation(); setDraggingHandle('start'); }}
                            >
                              <div className="w-0.5 h-1/2 bg-gray-800"></div>
                            </div>
                            
                            {/* End Handle */}
                            <div
                                data-handle="trim"
                                className="absolute top-0 bottom-0 -translate-x-1/2 w-2.5 h-full bg-yellow-400/80 hover:bg-yellow-300 cursor-ew-resize flex items-center justify-center group z-10"
                                style={{ left: `${audioEndPercentage}%` }}
                                onMouseDown={(e) => { e.stopPropagation(); setDraggingHandle('end'); }}
                            >
                              <div className="w-0.5 h-1/2 bg-gray-800"></div>
                            </div>
                        </div>

                         {/* Playhead */}
                        <div className="absolute top-0 bottom-0 w-0.5 bg-yellow-400 z-20 pointer-events-none" style={{ left: `${playheadPercentage}%` }}>
                          <div className="absolute -top-1.5 -translate-x-1/2 w-3 h-3 bg-yellow-400 rounded-full"></div>
                        </div>
                    </div>
                </div>
            </div>

             <div className="flex flex-col space-y-2 items-center self-stretch justify-center h-full pt-6">
                <button
                    onClick={onRemove}
                    className="p-2 rounded-md bg-red-600/80 hover:bg-red-700 text-white transition-colors"
                    title="Remove audio"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                </button>
            </div>
        </div>
    );
};

export default AudioTrackEditor;