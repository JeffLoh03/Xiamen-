import { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Line } from 'react-konva';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Undo2, Trash, Send, ChevronRight } from 'lucide-react';

interface LineData {
  tool: string;
  points: number[];
  color: string;
  size: number;
}

const COLORS = ['#000000', '#FFD700', '#FFFFFF', '#FF6B6B', '#4ECDC4', '#45B7D1'];

export default function Draw() {
  const [lines, setLines] = useState<LineData[]>([]);
  const [color, setColor] = useState('#000000');
  const [brushSize, setBrushSize] = useState(5);
  const [nickname, setNickname] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  
  const stageRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const isDrawingRef = useRef(false);

  useEffect(() => {
    const checkSize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight
        });
      }
    };

    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);

  const handleUndo = () => {
    setLines(lines.slice(0, -1));
  };

  const handleClear = () => {
    setLines([]);
  };

  const handleSubmit = async () => {
    if (!nickname.trim()) {
      alert('Please enter a nickname for your bee!');
      return;
    }
    if (lines.length === 0) {
      alert('Please draw a bee first!');
      return;
    }

    setIsSubmitting(true);
    try {
      // Get data URL from Konva stage
      const uri = stageRef.current.toDataURL({ pixelRatio: 2 });
      
      await addDoc(collection(db, 'bees'), {
        nickname: nickname.trim(),
        imageData: uri,
        likes: 0,
        createdAt: serverTimestamp()
      });
      
      navigate('/garden');
    } catch (error) {
      console.error('Error submitting bee:', error);
      alert('Failed to submit your bee. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-2 md:py-4 px-4 relative">
      {/* View Garden Button */}
      <button 
        onClick={() => navigate('/garden')}
        className="absolute top-4 left-4 md:top-6 md:left-8 px-4 py-2 md:px-6 md:py-3 bg-white/50 hover:bg-white/80 backdrop-blur-sm rounded-full shadow-md transition-all text-amber-800 font-bold z-50 flex items-center gap-2"
      >
        View Garden
        <ChevronRight size={20} />
      </button>

      {/* Header Logos */}
      <div className="flex flex-col items-center mb-2 md:mb-4 pointer-events-none w-full">
        <img src="/decoration.png" alt="UN-BEE-LIEVABLE" className="w-64 md:w-96 lg:w-[32rem] object-contain drop-shadow-lg" />
        <h2 className="text-2xl md:text-3xl font-black text-amber-500 mt-2 drop-shadow-md tracking-wider uppercase" style={{ WebkitTextStroke: '1px #b45309' }}>
          Draw A Bee
        </h2>
      </div>

      {/* Toolbar */}
      <div className="w-full max-w-4xl bg-white/80 backdrop-blur-md rounded-2xl p-2 md:p-3 shadow-xl mb-2 md:mb-4 flex flex-wrap items-center justify-between gap-2 md:gap-4 border border-amber-100">
        
        {/* Colors */}
        <div className="flex items-center gap-1.5 md:gap-2">
          {COLORS.map(c => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-6 h-6 md:w-8 md:h-8 rounded-full shadow-sm border-2 transition-transform ${color === c ? 'scale-125 border-amber-500' : 'border-transparent hover:scale-110'}`}
              style={{ backgroundColor: c }}
            />
          ))}
          <input 
            type="color" 
            value={color} 
            onChange={(e) => setColor(e.target.value)}
            className="w-6 h-6 md:w-8 md:h-8 rounded-full overflow-hidden cursor-pointer border-0 p-0"
          />
        </div>

        {/* Brush Size */}
        <div className="flex items-center gap-2 md:gap-3 flex-1 max-w-xs">
          <input 
            type="range" 
            min="1" 
            max="30" 
            value={brushSize} 
            onChange={(e) => setBrushSize(parseInt(e.target.value))}
            className="flex-1 accent-amber-500"
          />
          <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-full border border-gray-200 flex-shrink-0">
            <div 
              className="rounded-full transition-all duration-100" 
              style={{ width: brushSize, height: brushSize, backgroundColor: color }} 
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 md:gap-2">
          <button onClick={handleUndo} className="p-1.5 md:p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 transition-colors" title="Undo">
            <Undo2 size={18} className="md:w-5 md:h-5" />
          </button>
          <button onClick={handleClear} className="p-1.5 md:p-2 bg-gray-100 hover:bg-red-100 rounded-lg text-gray-700 hover:text-red-600 transition-colors" title="Clear">
            <Trash size={18} className="md:w-5 md:h-5" />
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div 
        ref={containerRef}
        className="relative w-full max-w-4xl aspect-[4/3] md:aspect-[2/1] bg-white rounded-3xl shadow-2xl overflow-hidden border-4 border-amber-200 flex-shrink-0 touch-none"
      >
        <Stage
          width={dimensions.width}
          height={dimensions.height}
          style={{ touchAction: 'none' }}
          onMouseDown={(e) => {
            isDrawingRef.current = true;
            const pos = e.target.getStage()?.getPointerPosition();
            if (pos) {
              setLines([...lines, { tool: 'pen', points: [pos.x, pos.y], color, size: brushSize }]);
            }
          }}
          onMousemove={(e) => {
            if (!isDrawingRef.current) return;
            const stage = e.target.getStage();
            const point = stage?.getPointerPosition();
            if (point) {
              let lastLine = lines[lines.length - 1];
              lastLine.points = lastLine.points.concat([point.x, point.y]);
              lines.splice(lines.length - 1, 1, lastLine);
              setLines(lines.concat());
            }
          }}
          onMouseup={() => {
            isDrawingRef.current = false;
          }}
          onTouchStart={(e) => {
            e.evt.preventDefault();
            isDrawingRef.current = true;
            const pos = e.target.getStage()?.getPointerPosition();
            if (pos) {
              setLines([...lines, { tool: 'pen', points: [pos.x, pos.y], color, size: brushSize }]);
            }
          }}
          onTouchMove={(e) => {
            e.evt.preventDefault();
            if (!isDrawingRef.current) return;
            const stage = e.target.getStage();
            const point = stage?.getPointerPosition();
            if (point) {
              let lastLine = lines[lines.length - 1];
              lastLine.points = lastLine.points.concat([point.x, point.y]);
              lines.splice(lines.length - 1, 1, lastLine);
              setLines(lines.concat());
            }
          }}
          onTouchEnd={() => {
            isDrawingRef.current = false;
          }}
          ref={stageRef}
        >
          <Layer>
            {lines.map((line, i) => (
              <Line
                key={i}
                points={line.points}
                stroke={line.color}
                strokeWidth={line.size}
                tension={0.5}
                lineCap="round"
                lineJoin="round"
                globalCompositeOperation={
                  line.tool === 'eraser' ? 'destination-out' : 'source-over'
                }
              />
            ))}
          </Layer>
        </Stage>
        
        {/* Decorative Bee */}
        <img src="/bee.png" alt="Cute Bee" className="absolute -right-8 -bottom-8 w-32 md:w-48 pointer-events-none drop-shadow-xl z-10" />
      </div>

      {/* Submission Area */}
      <div className="w-full max-w-4xl mt-6 flex flex-col sm:flex-row items-center gap-4">
        <input
          type="text"
          placeholder="Enter your bee's nickname..."
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={20}
          className="flex-1 w-full px-6 py-4 rounded-2xl border-2 border-amber-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-200/50 outline-none text-lg font-medium shadow-sm transition-all"
        />
        <button
          onClick={handleSubmit}
          disabled={isSubmitting || !nickname.trim() || lines.length === 0}
          className="w-full sm:w-auto px-8 py-4 bg-amber-500 hover:bg-amber-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-2xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-transform hover:scale-105 active:scale-95"
        >
          {isSubmitting ? (
            <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              Submit to Hive <Send size={20} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
