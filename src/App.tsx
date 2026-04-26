import React, { useState, useEffect, useRef, useCallback } from 'react';

const TRACKS = [
  { id: 1, title: 'CYBER_PULSE.exe', artist: 'AI_GEN.X', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'NEON_SHADOWS.bin', artist: 'DEEP_DREAM', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'RETRO_OVERDRIVE.bat', artist: 'AUTO_ENCODER', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

export default function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const [hexLog, setHexLog] = useState<string[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
       setHexLog(prev => {
         const newLog = [...prev, `0x${Math.floor(Math.random()*16777215).toString(16).toUpperCase().padStart(6,'0')} ... OK`];
         if(newLog.length > 8) newLog.shift();
         return newLog;
       });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();

    if (e.key === ' ') {
      if (gameOver) resetGame();
      else if (hasStarted) setIsPaused(p => !p);
      else setHasStarted(true);
      return;
    }

    if (!hasStarted && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      setHasStarted(true);
    }

    setDirection(prev => {
      switch(e.key) {
        case 'ArrowUp': return prev.y !== 1 ? { x: 0, y: -1 } : prev;
        case 'ArrowDown': return prev.y !== -1 ? { x: 0, y: 1 } : prev;
        case 'ArrowLeft': return prev.x !== 1 ? { x: -1, y: 0 } : prev;
        case 'ArrowRight': return prev.x !== -1 ? { x: 1, y: 0 } : prev;
        default: return prev;
      }
    });
  }, [hasStarted, gameOver]);

  const directionRef = useRef(direction);
  useEffect(() => { directionRef.current = direction; }, [direction]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) break;
    }
    return newFood;
  }, []);

  useEffect(() => {
    if (gameOver || isPaused || !hasStarted) return;
    const moveSnake = () => {
      setSnake(prev => {
        const head = prev[0];
        const currentDir = directionRef.current;
        const newHead = { x: head.x + currentDir.x, y: head.y + currentDir.y };

        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true); return prev;
        }
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true); return prev;
        }

        const newSnake = [newHead, ...prev];
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); 
        }
        return newSnake;
      });
    };

    const speed = Math.max(60, INITIAL_SPEED - Math.floor(score / 50) * 10);
    const interval = setTimeout(moveSnake, speed);
    return () => clearTimeout(interval);
  }, [snake, food, gameOver, isPaused, hasStarted, score, generateFood]);

  useEffect(() => {
    if (gameOver && score > highScore) setHighScore(score);
  }, [gameOver, score, highScore]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    setHasStarted(false);
    setFood(generateFood(INITIAL_SNAKE));
    boardRef.current?.focus();
  };

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error(e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const handlePlayPause = () => setIsPlaying(!isPlaying);
  const handleSkipForward = () => { setCurrentTrackIndex(p => (p + 1) % TRACKS.length); setIsPlaying(true); };
  const handleSkipBack = () => { setCurrentTrackIndex(p => (p - 1 + TRACKS.length) % TRACKS.length); setIsPlaying(true); };
  const handleBoardClick = () => boardRef.current?.focus();

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="font-vt323 min-h-screen bg-black text-[#00ffff] p-4 flex flex-col items-center relative overflow-hidden">
      <div className="noise-bg"></div>
      <div className="crt-overlay"></div>
      
      <div className="w-full max-w-6xl screen-tear z-10 flex flex-col items-center mt-4">
        {/* Header */}
        <div className="w-full border-4 border-[#00ffff] bg-black p-4 mb-6 shadow-[8px_8px_0_0_#ff00ff] flex flex-col md:flex-row justify-between items-start md:items-center relative">
          <div className="absolute top-0 right-0 w-4 h-4 border-l-2 border-b-2 border-[#fff]"></div>
          <h1 className="font-pixel glitch text-2xl md:text-3xl text-white" data-text="TERMINAL.SYS // ROOT">
            TERMINAL.SYS // ROOT
          </h1>
          <div className="font-pixel text-[10px] md:text-xs text-[#ff00ff] mt-2 md:mt-0 flex gap-4">
             <span className="animate-pulse">NET://SECURE</span>
             <span>LATENCY.9MS</span>
          </div>
        </div>

        {/* Matrix Area */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 border-2 border-[#fff] p-1 bg-[#0a0a0a] relative">
          
          {/* LOG TOWER */}
          <div className="lg:col-span-3 border-b-2 lg:border-b-0 lg:border-r-2 border-dashed border-[#00ffff] p-4 flex flex-col justify-between min-h-[300px]">
            <div>
              <h2 className="font-pixel text-[#ff00ff] mb-4 text-xs"> &gt; MEM_DUMP</h2>
              <div className="space-y-6 mb-8">
                <div className="border-2 border-[#00ffff] bg-black p-2 relative shadow-[4px_4px_0_0_#fff]">
                  <span className="absolute -top-3 left-2 bg-black px-1 text-[10px] text-[#ff00ff]">CURRENT_ALLOC</span>
                  <p className="font-pixel text-xl text-[#00ffff] tracking-widest text-right mt-2">{score.toString().padStart(6, '0')}</p>
                </div>
                <div className="border-2 border-[#ff00ff] bg-black p-2 relative shadow-[4px_4px_0_0_#fff]">
                  <span className="absolute -top-3 left-2 bg-black px-1 text-[10px] text-[#00ffff]">PEAK_ALLOC</span>
                  <p className="font-pixel text-xl text-[#ff00ff] tracking-widest text-right mt-2">{highScore.toString().padStart(6, '0')}</p>
                </div>
              </div>
            </div>
            <div className="text-xs text-[#00ffff] space-y-1 opacity-80 mt-auto hidden md:block">
               <p className="text-[#ff00ff] mb-2 font-pixel text-[10px]"> &gt; READOUT</p>
               {hexLog.map((log, i) => ( <p key={i}>{log}</p> ))}
            </div>
          </div>

          {/* SIMULATION BOARD */}
          <div className="lg:col-span-6 border-b-2 lg:border-b-0 lg:border-r-2 border-dashed border-[#00ffff] p-2 sm:p-4 flex flex-col items-center justify-center bg-[#050505]">
            <div 
              className="aspect-square w-full max-w-[500px] border-4 border-[#ff00ff] relative flex flex-col items-center justify-center focus:outline-none focus:border-[#fff] shadow-[0_0_0_4px_#000,0_0_0_6px_#00ffff]"
              tabIndex={0} ref={boardRef} onClick={handleBoardClick}
            >
              <div className="absolute inset-0 z-0 pointer-events-none opacity-20"
                   style={{ backgroundImage: `linear-gradient(#00ffff 1px, transparent 1px), linear-gradient(90deg, #00ffff 1px, transparent 1px)`, backgroundSize: `${100 / GRID_SIZE}% ${100 / GRID_SIZE}%` }} />

              <div className="absolute inset-0 z-10 flex flex-col">
                {Array.from({ length: GRID_SIZE }).map((_, y) => (
                  <div key={y} className="flex flex-1">
                    {Array.from({ length: GRID_SIZE }).map((_, x) => {
                      const isHead = snake[0].x === x && snake[0].y === y;
                      const isBody = snake.some((seg, idx) => idx !== 0 && seg.x === x && seg.y === y);
                      const isFood = food.x === x && food.y === y;

                      return (
                        <div key={`${x}-${y}`} className="flex-1 relative p-[1px]">
                          {isHead && <div className="w-full h-full bg-[#fff] border-2 border-[#00ffff] z-20 shadow-[0_0_10px_#fff]" />}
                          {isBody && <div className="w-full h-full bg-[#00ffff] border border-[#000] z-10 opacity-[0.85]" />}
                          {isFood && <div className="w-full h-full bg-[#ff00ff] animate-[pulse_0.4s_steps(2)_infinite] z-10 shadow-[0_0_8px_#ff00ff]" />}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {(!hasStarted || gameOver || isPaused) && (
                <div className="absolute inset-4 sm:inset-10 bg-black/90 border-2 border-[#00ffff] z-30 flex flex-col items-center justify-center text-center p-4">
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,255,255,0.05)_50%)] bg-[length:100%_4px] pointer-events-none"></div>

                  <h2 className={`font-pixel text-[10px] sm:text-sm md:text-lg mb-6 glitch ${gameOver ? 'text-[#ff00ff]' : 'text-[#fff]'}`} 
                      data-text={!hasStarted ? 'AWAITING_INPUT' : gameOver ? 'SYSTEM_HALT' : 'THREAD_SUSPEND'}>
                    {!hasStarted ? 'AWAITING_INPUT' : gameOver ? 'SYSTEM_HALT' : 'THREAD_SUSPEND'}
                  </h2>
                  
                  {gameOver && (
                    <div className="mb-6 animate-pulse">
                       <span className="font-pixel text-xs text-white">FATAL_ERROR_AT_SCORE </span>
                       <span className="font-pixel text-xl text-[#00ffff] block mt-2">{score}</span>
                    </div>
                  )}

                  <button onClick={() => { if(!hasStarted) { setHasStarted(true); } else if(gameOver){ resetGame(); } else { setIsPaused(false); } boardRef.current?.focus(); }}
                          className="font-pixel text-[10px] sm:text-xs px-4 py-3 bg-[#00ffff] text-black border-4 border-white hover:bg-white hover:text-black hover:border-[#ff00ff] transition-all active:scale-95 uppercase group relative">
                     <span className="absolute -top-1 -left-1 w-2 h-2 bg-[#ff00ff]"></span>
                     {gameOver ? '[REBOOT_SEQUENCE]' : !hasStarted ? '[START_PROGRAM]' : '[RESUME_EXEC]'}
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4 w-full max-w-[500px] border-t-2 border-dashed border-[#00ffff] pt-3 hidden md:block">
              <div className="flex justify-between font-pixel text-[8px] text-[#ff00ff]">
                <span>VEC_CTRL: [ARROW_KEYS]</span>
                <span>OP_INTERRUPT: [SPACEBAR]</span>
              </div>
            </div>
          </div>

          {/* AUDIO DECK */}
          <div className="lg:col-span-3 p-4 flex flex-col justify-between min-h-[300px]">
            <div>
              <h2 className="font-pixel text-[#fff] mb-4 text-xs"> &gt; AURAL_INTERFACE</h2>
              
              <div className="border border-[#ff00ff] bg-black p-4 relative mb-6 shadow-[inset_0_0_20px_rgba(255,0,255,0.2)]">
                <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#fff]"></div>
                <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#fff]"></div>
                <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-[#fff]"></div>
                <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#fff]"></div>
                
                <div className="flex justify-between items-center mb-4 border-b border-dashed border-[#ff00ff] pb-2">
                   <p className="text-[#00ffff] font-pixel text-[8px]">ACTIVE_NODE</p>
                   <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-sm ${isPlaying ? 'bg-[#ff00ff] shadow-[0_0_5px_#ff00ff]' : 'bg-gray-600'}`}></span>
                      <span className="text-[10px]">{isPlaying ? 'TX_ON' : 'TX_OFF'}</span>
                   </div>
                </div>

                <div className="bg-[#111] border border-[#333] p-2 overflow-hidden mb-2 relative h-12 flex items-center whitespace-nowrap">
                   {isPlaying ? (
                      <marquee scrollamount="5" className="font-pixel text-[#00ffff] text-xs w-full">
                         <span className="text-white">STREAMING_PAYLOAD:</span> {currentTrack.title} by {currentTrack.artist} // BUFFERING... //
                      </marquee>
                   ) : (
                      <p className="font-pixel text-gray-500 text-[10px] text-center w-full animate-pulse">AWAITING_SIGNAL...</p>
                   )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-6 w-full">
              <div className="flex font-pixel text-xs bg-black w-full border-2 border-white shadow-[4px_4px_0_0_#ff00ff]">
                <button onClick={handleSkipBack} className="w-1/4 py-3 hover:bg-[#00ffff] hover:text-black border-r-2 border-white transition-colors">{"<<"}</button>
                <button onClick={handlePlayPause} className="w-2/4 py-3 text-[#ff00ff] font-bold hover:bg-[#ff00ff] hover:text-black transition-colors relative overflow-hidden" 
                        style={{ textShadow: isPlaying ? "none" : "1px 1px 0 #00ffff" }}>
                  {!isPlaying ? "EXEC" : "PAUSE"}
                  {isPlaying && <span className="absolute inset-0 bg-white/20 animate-ping"></span>}
                </button>
                <button onClick={handleSkipForward} className="w-1/4 py-3 hover:bg-[#00ffff] hover:text-black border-l-2 border-white transition-colors">{">>"}</button>
              </div>

              <div className="border border-dashed border-[#00ffff] p-3 w-full bg-[#050505] flex flex-col items-stretch">
                <div className="flex justify-between items-center mb-4">
                  <span className="font-pixel text-[8px] text-[#ff00ff]">AMP_LEVEL</span>
                  <button onClick={() => setIsMuted(!isMuted)} className="text-[10px] px-1 border border-[#00ffff] hover:bg-[#00ffff] hover:text-black">
                    {isMuted || volume === 0 ? '[MUTED]' : '[ACTIVE]'}
                  </button>
                </div>
                <div className="w-full">
                   <input type="range" min="0" max="1" step="0.01" value={isMuted ? 0 : volume}
                     onChange={(e) => { setVolume(parseFloat(e.target.value)); if (isMuted) setIsMuted(false); }} className="w-full block" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
      
      <audio ref={audioRef} src={currentTrack.url} onEnded={handleSkipForward} />

      <div className="w-full max-w-6xl mt-4 font-pixel text-[8px] flex justify-between text-[#00ffff] opacity-50 z-10 px-2 lg:px-0">
         <span>// NEON_SNAKE_RADIO_V1.X</span>
         <span>// TERMINAL_END</span>
      </div>

    </div>
  );
}
