import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, SkipForward, Volume2, VolumeX } from 'lucide-react';

const Player = ({ song, isPlaying, setIsPlaying, queue, setQueue, onNext }) => {
  const audioRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(err => console.error('Playback error:', err));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, song]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume / 100;
    }
  }, [volume, isMuted]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (value) => {
    if (audioRef.current) {
      audioRef.current.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  const handleVolumeChange = (value) => {
    setVolume(value[0]);
    if (value[0] === 0) {
      setIsMuted(true);
    } else {
      setIsMuted(false);
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="music-player bg-white/95 backdrop-blur-md border-t border-rose-100 shadow-2xl" data-testid="music-player">
      <audio
        ref={audioRef}
        src={song.file_url}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={onNext}
      />
      
      <div className="container mx-auto px-4 py-4">
        {/* Progress Bar */}
        <div className="mb-4">
          <Slider
            value={[currentTime]}
            max={duration || 100}
            step={1}
            onValueChange={handleSeek}
            className="cursor-pointer"
            data-testid="seek-slider"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span data-testid="current-time">{formatTime(currentTime)}</span>
            <span data-testid="duration-time">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          {/* Song Info */}
          <div className="flex items-center space-x-4 flex-1">
            <div className="w-14 h-14 bg-gradient-to-br from-rose-100 to-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
              {song.cover_image_url ? (
                <img src={song.cover_image_url} alt={song.title} className="w-full h-full object-cover rounded-lg" />
              ) : (
                <span className="text-2xl">🎵</span>
              )}
            </div>
            <div className="min-w-0">
              <h4 className="font-semibold text-gray-900 truncate" data-testid="player-song-title">{song.title}</h4>
              <p className="text-sm text-gray-600 truncate" data-testid="player-song-artist">{song.artist_name}</p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="icon"
              className="w-12 h-12 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white"
              onClick={() => setIsPlaying(!isPlaying)}
              data-testid="play-pause-btn"
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
            </Button>
            
            {queue.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-600 hover:text-rose-600"
                onClick={onNext}
                data-testid="next-btn"
              >
                <SkipForward className="w-5 h-5" />
              </Button>
            )}
          </div>

          {/* Volume */}
          <div className="flex items-center space-x-3 flex-1 justify-end">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleMute}
              className="text-gray-600 hover:text-rose-600"
              data-testid="mute-btn"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </Button>
            <div className="w-24">
              <Slider
                value={[isMuted ? 0 : volume]}
                max={100}
                step={1}
                onValueChange={handleVolumeChange}
                data-testid="volume-slider"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Player;