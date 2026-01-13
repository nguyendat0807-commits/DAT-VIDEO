
import React, { useState, useRef, useEffect, useCallback, useImperativeHandle } from 'react';

const PlayIcon = () => (
  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z"></path></svg>
);
const PauseIcon = () => (
  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z"></path></svg>
);
const MutedIcon = () => (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M14.007 15.589 4.41 6.002l.004-.004L3.13 4.704a.75.75 0 00-1.06 1.06l10.5 10.5a.75.75 0 001.06-1.06l-1.28-1.28.003.003ZM15.93 11.23a.75.75 0 00-1.06-1.06l-1.127 1.127-1.14-1.14a.75.75 0 00-1.06 1.06l1.14 1.14-1.13 1.13a.75.75 0 101.06 1.06l1.13-1.13 1.127 1.127a.75.75 0 001.06-1.06L15.93 11.23Z M8.61 3.204a.75.75 0 00-1.04-.21L4.83 5H3a.75.75 0 00-.75.75v8.5c0 .414.336.75.75.75h1.83l2.74 1.986a.75.75 0 001.04-.21V3.204Z"></path></svg>
);
const UnmutedIcon = () => (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M9.588 3.204a.75.75 0 00-1.04-.21L5.808 5H4.25A1.25 1.25 0 003 6.25v7.5A1.25 1.25 0 004.25 15h1.558l2.74 1.986a.75.75 0 001.04-.21V3.204zM12.75 6.5a.75.75 0 000 1.5v4a.75.75 0 000 1.5.75.75 0 000-1.5v-4a.75.75 0 000-1.5zM15 5.75a.75.75 0 000 1.5v6a.75.75 0 000 1.5.75.75 0 000-1.5v-6a.75.75 0 000-1.5z"></path></svg>
);

const formatTime = (timeInSeconds: number) => {
  if (isNaN(timeInSeconds) || timeInSeconds < 0) return '00:00';
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const PLAYBACK_RATES = [1, 1.5, 2, 0.5];

interface VideoPlayerProps {
  src: string;
  poster?: string;
  autoPlay?: boolean;
  onPause?: () => void;
  onEnded?: () => void;
  onSeek?: (newTime: number) => void;
}

const VideoPlayer = React.forwardRef<HTMLVideoElement, VideoPlayerProps>(({ src, poster, autoPlay = false, onPause, onEnded, onSeek }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLInputElement>(null);
  
  // Expose the video element to the parent component (for timeline sync)
  useImperativeHandle(ref, () => videoRef.current as HTMLVideoElement);

  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isControlsVisible, setIsControlsVisible] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => setDuration(video.duration);
    const handleTimeUpdate = () => {
        setCurrentTime(video.currentTime);
        if (progressRef.current) {
            const progress = (video.currentTime / video.duration) * 100;
            progressRef.current.style.setProperty('--progress', `${progress}%`);
        }
    };
    const handlePause = () => {
        setIsPlaying(false);
        // A video is considered "ended" if its `ended` flag is true,
        // or if its current time is very close to its duration.
        // This prevents the onPause callback from stopping the sequence
        // when a video naturally finishes. A small tolerance is added for floating point issues.
        const isEffectivelyEnded = video.ended || (video.duration > 0 && Math.abs(video.currentTime - video.duration) < 0.2);

        if (isEffectivelyEnded) {
          return;
        }
        onPause?.();
    };
    const handlePlay = () => setIsPlaying(true);
    const handleEnded = () => {
        setIsPlaying(false);
        onEnded?.();
    };


    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('pause', handlePause);
    video.addEventListener('play', handlePlay);
    video.addEventListener('ended', handleEnded);

    // Reset state on src change
    setIsPlaying(autoPlay);
    setCurrentTime(0);
    setDuration(0);
    if (progressRef.current) progressRef.current.style.setProperty('--progress', `0%`);
    if (autoPlay) {
        const playPromise = video.play();
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                // Ignore AbortError which is expected when the user navigates away quickly
                if (error.name !== 'AbortError') {
                    console.error("Video play error:", error);
                }
            });
        }
    }


    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('ended', handleEnded);
      // Stop playback and clean up resources when component unmounts
      video.pause();
      video.removeAttribute('src'); // Detach source
      video.load();
    };
  }, [src, autoPlay, onPause, onEnded]);

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  }, []);
  
  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, []);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const time = (Number(e.target.value) / 100) * duration;
    video.currentTime = time;
    setCurrentTime(time);
    onSeek?.(time);
  };
  
  const changePlaybackRate = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const currentIndex = PLAYBACK_RATES.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % PLAYBACK_RATES.length;
    const newRate = PLAYBACK_RATES[nextIndex];
    video.playbackRate = newRate;
    setPlaybackRate(newRate);
  }, [playbackRate]);

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div 
        className="w-full h-full bg-black rounded-lg overflow-hidden relative group"
        onMouseEnter={() => setIsControlsVisible(true)}
        onMouseLeave={() => setIsControlsVisible(false)}
    >
      <style>{`
        input[type="range"].video-seek-bar {
            -webkit-appearance: none;
            appearance: none;
            background: transparent;
            cursor: pointer;
            width: 100%;
        }
        /* Track */
        input[type="range"].video-seek-bar::-webkit-slider-runnable-track {
            background: linear-gradient(to right, #ef4444 var(--progress, 0%), rgba(255,255,255,0.3) var(--progress, 0%));
            height: 0.5rem;
            border-radius: 0.5rem;
        }
        input[type="range"].video-seek-bar::-moz-range-track {
            background: linear-gradient(to right, #ef4444 var(--progress, 0%), rgba(255,255,255,0.3) var(--progress, 0%));
            height: 0.5rem;
            border-radius: 0.5rem;
        }
        /* Thumb */
        input[type="range"].video-seek-bar::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            margin-top: -4px; /* center thumb on track */
            background-color: #fff;
            height: 1rem;
            width: 1rem;
            border-radius: 50%;
            border: 2px solid #fff;
            box-shadow: 0 0 5px rgba(0,0,0,0.5);
            transition: transform 0.2s ease-in-out;
        }
        input[type="range"].video-seek-bar::-moz-range-thumb {
            background-color: #fff;
            height: 1rem;
            width: 1rem;
            border-radius: 50%;
            border: 2px solid #fff;
            box-shadow: 0 0 5px rgba(0,0,0,0.5);
        }
        input[type="range"].video-seek-bar:hover::-webkit-slider-thumb {
            transform: scale(1.2);
        }
      `}</style>
      <video
        ref={videoRef}
        key={src}
        className="w-full h-full object-contain"
        poster={poster}
        onClick={togglePlayPause}
        onDoubleClick={() => videoRef.current?.requestFullscreen()}
        autoPlay={autoPlay}
        playsInline // Important for mobile autoplay
      >
        <source src={src} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 pointer-events-none ${!isPlaying && isControlsVisible ? 'opacity-100' : 'opacity-0'}`}>
          <button onClick={togglePlayPause} className="bg-black/50 text-white rounded-full p-4 pointer-events-auto">
              <PlayIcon />
          </button>
      </div>

      <div className={`absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent backdrop-blur-sm text-white transition-opacity duration-300 ${isControlsVisible || !isPlaying ? 'opacity-100' : 'opacity-0'}`}>
        <input
          ref={progressRef}
          type="range"
          min="0"
          max="100"
          value={progressPercentage}
          onChange={handleSeek}
          className="video-seek-bar w-full h-2 mb-2"
          style={{ '--progress': `${progressPercentage}%` } as React.CSSProperties}
        />
        <div className="flex items-center justify-between text-xs font-mono">
            <div className="flex items-center space-x-3">
                <button onClick={togglePlayPause} className="hover:text-red-300 transition-colors">
                    {isPlaying ? <PauseIcon /> : <PlayIcon />}
                </button>
                 <button onClick={toggleMute} className="hover:text-red-300 transition-colors">
                    {isMuted ? <MutedIcon/> : <UnmutedIcon/>}
                </button>
                <span>
                    {formatTime(currentTime)} / {formatTime(duration)}
                </span>
            </div>
            <div className="flex items-center space-x-3">
                 <button 
                    onClick={changePlaybackRate} 
                    className="w-10 text-center font-semibold text-sm hover:text-red-300 transition-colors"
                >
                    {playbackRate}x
                </button>
                 <button onClick={() => videoRef.current?.requestFullscreen()} className="hover:text-red-300 transition-colors">
                     <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M20.25 20.25v-4.5m0 4.5h-4.5m4.5 0L15 15m-6 0l-5.25 5.25m5.25-5.25L3.75 20.25" /></svg>
                 </button>
            </div>
        </div>
      </div>
    </div>
  );
});

export default VideoPlayer;
