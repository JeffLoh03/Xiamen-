/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import Garden from './components/Garden';
import Draw from './components/Draw';

export default function App() {
  const [isPlaying, setIsPlaying] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    // Attempt to play audio on mount
    if (audioRef.current) {
      audioRef.current.volume = 0.3;
      audioRef.current.play().catch(() => {
        // Autoplay was prevented, user needs to interact first
        setIsPlaying(false);
      });
    }
  }, []);

  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <Router>
      <div className="min-h-screen bg-[#fdf5d3] relative overflow-hidden font-sans text-gray-800">
        {/* Global Audio */}
        <audio ref={audioRef} src="/bee.mp3" loop />
        
        {/* Audio Toggle Button */}
        <button 
          onClick={toggleAudio}
          className="absolute top-4 right-4 z-50 p-3 bg-white/50 hover:bg-white/80 backdrop-blur-sm rounded-full shadow-md transition-all"
          title={isPlaying ? "Mute Music" : "Play Music"}
        >
          {isPlaying ? <Volume2 size={24} className="text-amber-600" /> : <VolumeX size={24} className="text-gray-500" />}
        </button>

        <Routes>
          <Route path="/" element={<Draw />} />
          <Route path="/garden" element={<Garden />} />
        </Routes>
      </div>
    </Router>
  );
}
