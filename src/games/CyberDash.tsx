import React, { useEffect, useRef, useState } from 'react';

const playSound = (freq: number, duration: number, type: OscillatorType = 'sine') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
};

export default function CyberDash() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem('dash_high_score') || '0');
  });
  const [gameOver, setGameOver] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Dynamic references for game coordinates and keystorages
  const keys = useRef<{ [key: string]: boolean }>({});
  const carY = useRef(190);
  const obstacles = useRef<{ x: number; y: number; width: number; height: number; speed: number }[]>([]);
  const lastSpawnTime = useRef(0);
  const speedMultiplier = useRef(1.0);

  const startNewGame = () => {
    carY.current = 190;
    obstacles.current = [];
    lastSpawnTime.current = 0;
    speedMultiplier.current = 1.0;
    setScore(0);
    setGameOver(false);
    setIsPlaying(true);
    playSound(400, 0.4, 'sine');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current[e.key] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.key] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const gameLoop = (timestamp: number) => {
      if (!isPlaying || gameOver) {
        // Simple screen
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Render abstract background grid
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        for (let i = 0; i < canvas.width; i += 30) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, canvas.height);
          ctx.stroke();
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#10b981';
        ctx.font = '24px "Space Grotesk", sans-serif';

        if (!isPlaying) {
          ctx.fillText('CYBER DASH 2026', canvas.width / 2, canvas.height / 2 - 30);
          ctx.font = '13px "JetBrains Mono", monospace';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('Ціль - ухилятись від плазмових блоків', canvas.width / 2, canvas.height / 2 + 10);
          ctx.fillText('КЕРУВАННЯ: Стрілка ВГОРУ / ВНИЗ', canvas.width / 2, canvas.height / 2 + 30);
          ctx.fillStyle = '#34d399';
          ctx.fillText('Доступно через хмару Vapor Engine', canvas.width / 2, canvas.height / 2 + 70);
        } else if (gameOver) {
          ctx.fillStyle = '#f43f5e';
          ctx.fillText('СІТЬ ПЕРЕВАНТАЖЕНО', canvas.width / 2, canvas.height / 2 - 20);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '16px "Space Grotesk", sans-serif';
          ctx.fillText(`Фінальний Рахунок: ${score}`, canvas.width / 2, canvas.height / 2 + 15);
        }

        animId = requestAnimationFrame(gameLoop);
        return;
      }

      // 1. Move Player Pod
      if (keys.current['ArrowUp'] || keys.current['Up']) {
        carY.current = Math.max(20, carY.current - 6);
      }
      if (keys.current['ArrowDown'] || keys.current['Down']) {
        carY.current = Math.min(canvas.height - 40, carY.current + 6);
      }

      // 2. Spawn electric hazards procedural mechanics
      if (timestamp - lastSpawnTime.current > Math.max(900, 1800 - score * 2)) {
        const height = Math.random() * 40 + 30;
        const positionY = Math.random() * (canvas.height - height - 20) + 10;
        obstacles.current.push({
          x: canvas.width + 10,
          y: positionY,
          width: 25,
          height: height,
          speed: (Math.random() * 1.5 + 4) * speedMultiplier.current
        });
        lastSpawnTime.current = timestamp;
        // Gradual increase difficulty multiplier
        speedMultiplier.current += 0.012;
      }

      // 3. Move obstacles and check score updates
      obstacles.current.forEach(obs => {
        obs.x -= obs.speed;
      });

      // Score for dodging things
      const startingCount = obstacles.current.length;
      obstacles.current = obstacles.current.filter(obs => {
        if (obs.x < -30) {
          setScore(prev => {
            const next = prev + 5;
            if (next > highScore) {
              setHighScore(next);
              localStorage.setItem('dash_high_score', String(next));
            }
            return next;
          });
          playSound(600, 0.05, 'triangle');
          return false;
        }
        return true;
      });

      // 4. Collision check player bounds vs obstacles
      const pX = 50;
      const pY = carY.current;
      const pW = 20;
      const pH = 20;

      obstacles.current.forEach(obs => {
        if (
          pX < obs.x + obs.width &&
          pX + pW > obs.x &&
          pY < obs.y + obs.height &&
          pY + pH > obs.y
        ) {
          setGameOver(true);
          setIsPlaying(false);
          playSound(150, 0.8, 'sawtooth');
        }
      });

      // Render Canvas Graphic Output
      // Sky lines
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid scroll effect lines
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2;
      const lineOffset = (timestamp / 15) % 40;
      for (let x = -40; x < canvas.width + 40; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x + lineOffset, 0);
        ctx.lineTo(x + lineOffset - 30, canvas.height);
        ctx.stroke();
      }

      // Cyber lane neon boundaries
      ctx.fillStyle = '#4f46e5';
      ctx.fillRect(0, 0, canvas.width, 8);
      ctx.fillRect(0, canvas.height - 8, canvas.width, 8);

      // Draw player plasma ship pod
      ctx.fillStyle = '#10b981';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#10b981';
      
      ctx.beginPath();
      ctx.moveTo(pX, pY + pH/2);
      ctx.lineTo(pX - 10, pY);
      ctx.lineTo(pX - 5, pY + pH/2);
      ctx.lineTo(pX - 10, pY + pH);
      ctx.closePath();
      ctx.fill();

      // Front nose core emitter
      ctx.fillStyle = '#34d399';
      ctx.fillRect(pX, pY + pH/2 - 2, 8, 4);

      // Draw Laser obstacles
      obstacles.current.forEach(obs => {
        ctx.fillStyle = '#f43f5e';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        
        // Solid core
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        
        // Inner highlights
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(obs.x + 2, obs.y + 4, obs.width - 4, obs.height - 8);
      });

      // Score tag in upper right
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`ШВИДКІСТЬ VAPOR: ${(speedMultiplier.current * 100).toFixed(0)} MB/S`, canvas.width - 15, 25);

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, gameOver, score]);

  return (
    <div className="flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-2xl w-full">
      <div className="flex justify-between items-center w-full max-w-md mb-2 bg-slate-900 px-4 py-2 rounded-lg border border-slate-700 font-mono text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <span className="text-emerald-400">MULTIPLIER:</span>
          <span className="text-white font-bold">{speedMultiplier.current.toFixed(2)}x</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-emerald-400">SCORE:</span>
          <span className="text-white font-bold">{score}</span>
        </div>
        <div>
          <span className="text-amber-400">RECORD:</span> <span className="text-white">{highScore}</span>
        </div>
      </div>

      <div className="relative border-4 border-slate-850 rounded-lg overflow-hidden bg-black shadow-inner">
        <canvas 
          ref={canvasRef} 
          width={400} 
          height={380} 
          className="block cursor-pointer max-w-full"
        />
        
        {!isPlaying && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <h3 className="text-xl font-bold text-teal-400 mb-1 tracking-wider uppercase font-sans">CYBER DASH 2026</h3>
            <p className="text-xs text-slate-400 max-w-xs mb-4">Уникайте стрімких енергетичних імпульсів!</p>
            <button 
              onClick={startNewGame}
              className="px-6 py-2 bg-teal-500 hover:bg-teal-400 text-white rounded font-bold transition duration-200 transform hover:scale-105 select-none text-sm cursor-pointer shadow-lg shadow-teal-500/20"
            >
              Підключитись до Стріму
            </button>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-rose-950/90 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <p className="text-rose-400 text-sm font-mono mb-1">З\'єднання Розірвано</p>
            <h3 className="text-2xl font-bold text-white mb-2 uppercase">ПОД СПАЛАХНУВ</h3>
            <p className="text-xs text-slate-300 mb-4">Plasma barrier collision. Multicast cloud package failed.</p>
            <button 
              onClick={startNewGame}
              className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-white rounded font-bold transition duration-200 text-sm cursor-pointer"
            >
              Спробувати знову
            </button>
          </div>
        )}
      </div>

      <span className="mt-2 text-[10px] text-slate-500 font-mono">
        Керування: Стрілочки ВГОРУ та ВНИЗ на вашій клавіатурі
      </span>
    </div>
  );
}
