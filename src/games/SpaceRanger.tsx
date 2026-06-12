import React, { useEffect, useRef, useState } from 'react';

// Help synthesize awesome 8-bit sound effects using Web Audio API safely
const playFX = (type: 'shoot' | 'explosion' | 'powerup' | 'gameover') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'shoot') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.15);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'explosion') {
      // Noise-like explosion
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(10, now + 0.4);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'powerup') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(900, now + 0.3);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'gameover') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(40, now + 0.6);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  } catch (e) {
    // Ignore context blocked errors or unsupported browsers safely
  }
};

export default function SpaceRanger() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem('space_high_score') || '0');
  });
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [lives, setLives] = useState(3);

  // Use refs for dynamic keyboard controls and coordinate calculations to avoid stale state in high-rate gameloop
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const playerX = useRef(200);
  const playerY = useRef(350);
  const bullets = useRef<{ x: number; y: number; id: number }[]>([]);
  const enemies = useRef<{ x: number; y: number; speed: number; id: number; size: number }[]>([]);
  const particles = useRef<{ x: number; y: number; vx: number; vy: number; color: string; size: number; alpha: number }[]>([]);
  
  const bulletIdCounter = useRef(0);
  const enemyIdCounter = useRef(0);
  const nextEnemySpawn = useRef(0);

  // Set initial position
  const resetGame = () => {
    playerX.current = 200;
    playerY.current = 320;
    bullets.current = [];
    enemies.current = [];
    particles.current = [];
    setScore(0);
    setLives(3);
    setGameOver(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault(); // Stop page scrolling inside dashboard iframe
      }
      if (e.key === ' ' && gameStarted && !gameOver) {
        // Shoot
        bullets.current.push({
          x: playerX.current + 15, // center of player (width is 30)
          y: playerY.current - 5,
          id: bulletIdCounter.current++
        });
        playFX('shoot');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameStarted, gameOver]);

  // Main interactive render loops
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const update = (timestamp: number) => {
      if (!gameStarted || gameOver) {
        // Draw static screens
        ctx.fillStyle = '#0a0d14';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Stars background
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 40; i++) {
          const x = (Math.sin(i * 1234) * 0.5 + 0.5) * canvas.width;
          const y = (Math.cos(i * 5678) * 0.5 + 0.5) * canvas.height;
          ctx.fillRect(x, y, 1, 1);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.font = '24px "Space Grotesk", sans-serif';
        
        if (!gameStarted) {
          ctx.fillText('SPACE RANGER: ODYSSEY', canvas.width / 2, canvas.height / 2 - 40);
          ctx.font = '14px "JetBrains Mono", monospace';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('КЕРУВАННЯ: Стрілочки для руху, Кнопка ПРОБІЛ для пострілу', canvas.width / 2, canvas.height / 2 + 10);
          ctx.fillStyle = '#66c0f4';
          ctx.font = '16px "Space Grotesk", sans-serif';
          ctx.fillText('Клікніть РОЗПОЧАТИ ГРУ нижче', canvas.width / 2, canvas.height / 2 + 50);
        } else if (gameOver) {
          ctx.fillStyle = '#f43f5e';
          ctx.fillText('КІНЕЦЬ ГРИ', canvas.width / 2, canvas.height / 2 - 40);
          ctx.font = '16px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(`Ваш результат: ${score}`, canvas.width / 2, canvas.height / 2);
          ctx.font = '12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('Натисніть кнопку "Зіграти знову" для нової спроби', canvas.width / 2, canvas.height / 2 + 40);
        }

        animId = requestAnimationFrame(update);
        return;
      }

      // Handle custom movement constraints
      const spd = 4.5;
      if (keysPressed.current['ArrowLeft'] || keysPressed.current['Left']) {
        playerX.current = Math.max(5, playerX.current - spd);
      }
      if (keysPressed.current['ArrowRight'] || keysPressed.current['Right']) {
        playerX.current = Math.min(canvas.width - 35, playerX.current + spd);
      }
      if (keysPressed.current['ArrowUp'] || keysPressed.current['Up']) {
        playerY.current = Math.max(5, playerY.current - spd);
      }
      if (keysPressed.current['ArrowDown'] || keysPressed.current['Down']) {
        playerY.current = Math.min(canvas.height - 35, playerY.current + spd);
      }

      // Update bullets
      bullets.current.forEach(b => {
        b.y -= 7;
      });
      bullets.current = bullets.current.filter(b => b.y > -10);

      // Spawn procedural meteorites & spaceships
      if (timestamp > nextEnemySpawn.current) {
        enemies.current.push({
          x: Math.random() * (canvas.width - 40) + 10,
          y: -30,
          speed: Math.random() * 2 + 1.8,
          id: enemyIdCounter.current++,
          size: Math.random() * 15 + 15
        });
        nextEnemySpawn.current = timestamp + Math.max(500, 1800 - score * 10);
      }

      // Update enemies
      enemies.current.forEach(e => {
        e.y += e.speed;
      });

      // Collision checks: Bullet versus enemies
      enemies.current.forEach(enemy => {
        bullets.current.forEach(bullet => {
          const dx = bullet.x - enemy.x;
          const dy = bullet.y - enemy.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < enemy.size) {
            // Explode!
            playFX('explosion');
            setScore(prev => {
              const next = prev + 10;
              if (next > highScore) {
                setHighScore(next);
                localStorage.setItem('space_high_score', String(next));
              }
              return next;
            });

            // Create explosion particles
            for (let p = 0; p < 8; p++) {
              particles.current.push({
                x: enemy.x,
                y: enemy.y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                color: '#38bdf8',
                size: Math.random() * 3 + 1,
                alpha: 1
              });
            }

            // Remove enemy and bullet
            enemy.y = canvas.height + 100; // triggers out of bounds cleanup
            bullet.y = -100;
          }
        });
      });

      // Collision checks: Enemy versus player
      enemies.current.forEach(enemy => {
        const dx = (playerX.current + 15) - enemy.x;
        const dy = (playerY.current + 15) - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < enemy.size + 12) {
          // Player hit
          playFX('explosion');
          setLives(prev => {
            const next = prev - 1;
            if (next <= 0) {
              setGameOver(true);
              playFX('gameover');
            }
            return next;
          });

          // Red hit particles
          for (let p = 0; p < 15; p++) {
            particles.current.push({
              x: playerX.current + 15,
              y: playerY.current + 15,
              vx: (Math.random() - 0.5) * 6,
              vy: (Math.random() - 0.5) * 6,
              color: '#ef4444',
              size: Math.random() * 4 + 2,
              alpha: 1
            });
          }

          enemy.y = canvas.height + 100; // cleanup
        }
      });

      // Cleanup offscreen enemies
      enemies.current = enemies.current.filter(e => e.y < canvas.height + 20);

      // Update particles
      particles.current.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.03;
      });
      particles.current = particles.current.filter(p => p.alpha > 0);

      // Rendering logic
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Galactic background dust
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let i = 0; i < 40; i++) {
        const x = (Math.sin(i * 900) * 0.5 + 0.5) * canvas.width;
        const y = ((Math.cos(i * 300) * 0.5 + 0.5) * canvas.height + timestamp / 10) % canvas.height;
        ctx.fillRect(x, y, 1.2, 1.2);
      }

      // Draw player ship
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(playerX.current + 15, playerY.current); // nose
      ctx.lineTo(playerX.current, playerY.current + 30); // left wing
      ctx.lineTo(playerX.current + 30, playerY.current + 30); // right wing
      ctx.closePath();
      ctx.fill();

      // Wing engines heat stream
      ctx.fillStyle = Math.random() > 0.5 ? '#f97316' : '#ef4444';
      ctx.fillRect(playerX.current + 4, playerY.current + 30, 6, 6 + Math.random() * 5);
      ctx.fillRect(playerX.current + 20, playerY.current + 30, 6, 6 + Math.random() * 5);

      // Draw bullets
      ctx.fillStyle = '#34d399';
      bullets.current.forEach(b => {
        ctx.fillRect(b.x - 2, b.y, 4, 10);
      });

      // Draw asteroid enemies
      enemies.current.forEach(e => {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size / 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Craggy meteorite line detail
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(e.x - e.size/4, e.y - e.size/4, e.size/3, e.size/3);
      });

      // Draw particles
      particles.current.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      ctx.globalAlpha = 1.0; // Reset alpha

      animId = requestAnimationFrame(update);
    };

    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [gameStarted, gameOver, score]);

  const handleStartButton = () => {
    resetGame();
    setGameStarted(true);
    playFX('powerup');
  };

  return (
    <div className="flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-2xl w-full" ref={containerRef}>
      <div className="flex justify-between items-center w-full max-w-md mb-2 bg-slate-900 px-4 py-2 rounded-lg border border-slate-700 font-mono text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <span className="text-emerald-400">SCORE:</span>
          <span className="text-white font-bold text-sm">{score}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-rose-400">LIVES:</span>
          <div className="flex gap-1">
            {[...Array(3)].map((_, i) => (
              <span key={i} className={`text-sm ${i < lives ? 'text-rose-500' : 'text-slate-700'}`}>❤️</span>
            ))}
          </div>
        </div>
        <div>
          <span className="text-amber-400">HIGH:</span> <span className="text-white">{highScore}</span>
        </div>
      </div>

      <div className="relative border-4 border-slate-800 rounded-lg overflow-hidden bg-black shadow-inner">
        <canvas 
          ref={canvasRef} 
          width={400} 
          height={380} 
          className="block cursor-crosshair max-w-full"
        />
        
        {!gameStarted && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <h3 className="text-xl font-bold text-sky-400 mb-1 tracking-wider uppercase font-sans">Одіссея Космо-Рейнджера</h3>
            <p className="text-xs text-slate-400 max-w-xs mb-4">Вбудована демо-гра хмарного стрімінгу через Vapor Stream Engine!</p>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded font-bold transition duration-200 transform hover:scale-105 select-none text-sm cursor-pointer shadow-lg shadow-sky-500/20"
            >
              Розпочати Грати
            </button>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-rose-950/90 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <p className="text-rose-400 text-sm font-mono mb-1">Оверлоад Хмарного Потоку</p>
            <h3 className="text-2xl font-bold text-white mb-4 uppercase">КОСМІЧНИЙ КОРАБЕЛЬ ЗНИЩЕНО</h3>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2 bg-rose-500 hover:bg-rose-400 text-white rounded font-bold transition duration-200 text-sm cursor-pointer"
            >
              Зіграти знову
            </button>
          </div>
        )}
      </div>

      <span className="mt-2 text-[10px] text-slate-500 font-mono">
        Підказка: Фокусуйте гру кліком, використовуйте стрілочки та пробіл
      </span>
    </div>
  );
}
