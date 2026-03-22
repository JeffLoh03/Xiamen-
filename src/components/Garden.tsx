import { useEffect, useState, useRef } from 'react';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { motion, AnimatePresence, useMotionValue, useAnimationFrame } from 'framer-motion';
import { Heart, Trash2, PenTool } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { playClickSound, playLikeSound, playDeleteSound } from '../utils/sounds';

interface Bee {
  id: string;
  nickname: string;
  imageData: string;
  likes: number;
  createdAt: any;
}

export default function Garden() {
  const [bees, setBees] = useState<Bee[]>([]);
  const [activeBee, setActiveBee] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, 'bees'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const beeData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Bee[];
      setBees(beeData);
    }, (error) => {
      console.error("Firestore Error: ", error);
    });

    return () => unsubscribe();
  }, []);

  const handleLike = async (e: React.MouseEvent, bee: Bee) => {
    e.stopPropagation();
    playLikeSound();
    try {
      await updateDoc(doc(db, 'bees', bee.id), {
        likes: bee.likes + 1
      });
    } catch (error) {
      console.error("Error liking bee:", error);
    }
  };

  const handleDelete = async (e: React.MouseEvent, beeId: string) => {
    e.stopPropagation();
    playDeleteSound();
    try {
      await deleteDoc(doc(db, 'bees', beeId));
    } catch (error) {
      console.error("Error deleting bee:", error);
    }
  };

  return (
    <div 
      className="w-full h-screen relative overflow-hidden" 
      onClick={() => setActiveBee(null)}
    >
      {/* Falling Honey Drops */}
      <div 
        className="absolute inset-0 pointer-events-none"
      >
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1.5 h-2 md:w-2 md:h-3 bg-amber-400 rounded-full opacity-30"
            style={{
              left: `${Math.random() * 100}%`,
              top: -20,
              filter: 'blur(1px)',
            }}
            animate={{
              y: ['0vh', '100vh'],
            }}
            transition={{
              duration: Math.random() * 5 + 5,
              repeat: Infinity,
              ease: 'linear',
              delay: Math.random() * 5,
            }}
          />
        ))}
      </div>

      {/* Bee Counter */}
      <div className="absolute top-8 right-8 z-40 bg-white/80 backdrop-blur-md px-4 py-2 md:px-6 md:py-3 rounded-full shadow-lg border border-amber-200 text-amber-800 font-bold flex items-center gap-2">
        <span className="text-xl md:text-2xl">🐝</span>
        <span className="text-sm md:text-base">{bees.length} Bees in the Hive</span>
      </div>

      {/* Header Logos */}
      <div className="absolute top-8 left-0 right-0 flex flex-col items-center z-10 pointer-events-none">
        <img src="/decoration.png" alt="UN-BEE-LIEVABLE" className="w-64 md:w-96 lg:w-[32rem] object-contain drop-shadow-lg" />
      </div>

      {/* Bees */}
      <div className="absolute inset-0 z-20">
        <AnimatePresence>
          {bees.map((bee) => (
            <BeeComponent 
              key={bee.id} 
              bee={bee} 
              isActive={activeBee === bee.id}
              onClick={(e) => {
                e.stopPropagation();
                playClickSound();
                setActiveBee(activeBee === bee.id ? null : bee.id);
              }}
              onLike={(e) => handleLike(e, bee)}
              onDelete={(e) => handleDelete(e, bee.id)}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Grass Background */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-48 md:h-64 bg-repeat-x bg-bottom z-30 pointer-events-none"
        style={{ backgroundImage: 'url(/grass.png)', backgroundSize: 'contain' }}
      />

      {/* Draw Button */}
      <button
        onClick={() => {
          playClickSound();
          navigate('/');
        }}
        className="absolute bottom-8 right-8 z-40 bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-full font-bold shadow-lg flex items-center gap-2 transition-transform hover:scale-105"
      >
        <PenTool size={20} />
        Draw a Bee
      </button>
    </div>
  );
}

function BeeComponent({ bee, isActive, onClick, onLike, onDelete }: { 
  bee: Bee, 
  isActive: boolean, 
  onClick: (e: React.MouseEvent) => void,
  onLike: (e: React.MouseEvent) => void,
  onDelete: (e: React.MouseEvent) => void
}) {
  // Random starting position
  const [startX] = useState(Math.random() * (window.innerWidth - 150));
  const [startY] = useState(Math.random() * (window.innerHeight - 300) + 100);
  
  const [position, setPosition] = useState({ x: startX, y: startY });

  const divX = useMotionValue(startX);
  const divY = useMotionValue(startY);
  const imgX = useMotionValue(0);
  const imgY = useMotionValue(0);

  const trailRef = useRef<{x: number, y: number, timestamp: number}[]>([]);
  const pathRef = useRef<SVGPathElement>(null);

  useAnimationFrame(() => {
    if (isActive) {
      if (pathRef.current) pathRef.current.setAttribute('d', "");
      return;
    }

    // Calculate center of bee (approximate based on average size)
    const cx = divX.get() + imgX.get() + 140; 
    const cy = divY.get() + imgY.get() + 140;
    
    const now = Date.now();
    // Keep trail points for 1.5 seconds
    trailRef.current = trailRef.current.filter(p => now - p.timestamp < 1500);
    
    const lastPoint = trailRef.current[trailRef.current.length - 1];
    // Only add point if it moved a bit to save memory and path complexity
    if (!lastPoint || Math.hypot(lastPoint.x - cx, lastPoint.y - cy) > 2) {
      trailRef.current.push({ x: cx, y: cy, timestamp: now });
    }

    if (pathRef.current) {
      if (trailRef.current.length > 2) {
        const path = trailRef.current.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(" ");
        pathRef.current.setAttribute('d', path);
      } else {
        pathRef.current.setAttribute('d', "");
      }
    }
  });

  useEffect(() => {
    if (isActive) return;

    const updatePosition = () => {
      setPosition({
        x: Math.random() * (window.innerWidth - 200),
        y: Math.random() * (window.innerHeight - 300) + 50,
      });
    };

    // Start moving after a tiny delay
    const timeout = setTimeout(updatePosition, 500);
    
    // Update position every 6 to 10 seconds to create continuous wandering
    const interval = setInterval(updatePosition, 6000 + Math.random() * 4000);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [isActive]);

  // Randomize the bobbing animation slightly for each bee so they don't sync up
  const [bobbing] = useState({
    y: [0, -40, 20, -20, 0].map(v => v + (Math.random() * 20 - 10)),
    x: [0, 30, -30, 15, 0].map(v => v + (Math.random() * 20 - 10)),
    rotate: [-8, 8, -4, 4, -8].map(v => v + (Math.random() * 4 - 2)),
    duration: 5 + Math.random() * 4
  });

  return (
    <>
      {/* Trail SVG */}
      <svg className="fixed inset-0 pointer-events-none overflow-visible" style={{ zIndex: 15 }}>
        <path
          ref={pathRef}
          stroke="rgba(251, 191, 36, 0.3)" // Faint amber color
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="4 16" // Dotted line effect
          fill="none"
        />
      </svg>

      <motion.div
        className="absolute cursor-pointer group"
        style={{ x: divX, y: divY }}
        initial={{ scale: 0 }}
        animate={isActive ? { scale: 1.3, zIndex: 50 } : {
          x: position.x,
          y: position.y,
          scale: 1,
          zIndex: 20
        }}
      whileHover={{ scale: isActive ? 1.3 : 1.15 }}
      transition={isActive ? { type: 'spring', damping: 20, stiffness: 100 } : {
        x: { duration: 8 + Math.random() * 4, ease: "easeInOut" },
        y: { duration: 8 + Math.random() * 4, ease: "easeInOut" },
        scale: { duration: 0.3 }
      }}
      onClick={(e) => {
        onClick(e);
        onLike(e);
      }}
    >
      <div className="relative">
        {/* The Bee Image */}
        <motion.img 
          src={bee.imageData} 
          alt={bee.nickname} 
          className="w-56 h-56 md:w-72 md:h-72 lg:w-96 lg:h-96 object-contain drop-shadow-2xl"
          draggable={false}
          style={{ x: imgX, y: imgY }}
          animate={isActive ? { y: 0, x: 0, rotate: 0 } : { 
            y: bobbing.y, 
            x: bobbing.x,
            rotate: bobbing.rotate 
          }}
          transition={isActive ? { type: 'spring' } : { 
            duration: bobbing.duration, 
            repeat: Infinity, 
            ease: "easeInOut" 
          }}
        />
        
        {/* Nickname Label */}
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm md:text-base font-bold text-amber-800 whitespace-nowrap shadow-md border-2 border-amber-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {bee.nickname}
        </div>

        {/* Interaction Menu (Shows when active) */}
        <AnimatePresence>
          {isActive && (
            <motion.div 
              initial={{ opacity: 0, y: 40, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="absolute -top-16 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white rounded-full p-2 shadow-2xl border-2 border-amber-200"
            >
              <button 
                onClick={onLike}
                className="flex items-center gap-1 hover:bg-red-50 p-2 rounded-full transition-colors text-red-500"
              >
                <Heart size={20} className="fill-current" />
                <span className="font-bold">{bee.likes}</span>
              </button>
              <div className="w-px h-6 bg-gray-200"></div>
              <button 
                onClick={onDelete}
                className="hover:bg-gray-100 p-2 rounded-full transition-colors text-gray-500 hover:text-red-600"
              >
                <Trash2 size={20} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
    </>
  );
}
