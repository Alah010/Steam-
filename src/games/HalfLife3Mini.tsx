import React, { useEffect, useRef, useState } from 'react';

// Web Audio API Synthesizer for Half Life themed sounds
const playHLFX = (type: 'gravity_pull' | 'gravity_launch' | 'hev_charge' | 'hev_damage' | 'reactor_hit' | 'alien_blast' | 'gameover') => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (type === 'gravity_pull') {
      // Humming sci-fi sound
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, now);
      osc.frequency.linearRampToValueAtTime(320, now + 0.3);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0.02, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'gravity_launch') {
      // Kinetic energy blast
      osc.type = 'square';
      osc.frequency.setValueAtTime(250, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.15);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'hev_charge') {
      // Recharging chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'hev_damage') {
      // HEV warning beep
      osc.type = 'square';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.setValueAtTime(90, now + 0.1);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'reactor_hit') {
      // Spark/Chime combo
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(2000, now + 0.2);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'alien_blast') {
      // Squash synth
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(50, now + 0.2);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'gameover') {
      // HEV flatline heartbeat
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.setValueAtTime(0.2, now + 1.2);
      gain.gain.linearRampToValueAtTime(0.001, now + 1.5);
      osc.start(now);
      osc.stop(now + 1.5);
    }
  } catch (err) {}
};

interface PhysicsObject {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  type: 'core' | 'headcrab' | 'barrel';
  isCaught: boolean; // Held in the gravity pocket
  health: number;
}

export default function HalfLife3Mini() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem('hl3_high_score') || '0');
  });
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [hevPower, setHevPower] = useState(100);
  const [reactorLoad, setReactorLoad] = useState(0); // 0% to 100%

  // Gravity Gun tracking fields
  const mouseX = useRef(200);
  const mouseY = useRef(300);
  const isHoldingPull = useRef(false);
  const physicsObjects = useRef<PhysicsObject[]>([]);
  const objectIdCounter = useRef(0);
  const particles = useRef<{ x: number; y: number; vx: number; vy: number; color: string; size: number; alpha: number }[]>([]);
  const hitIndicators = useRef<{ x: number; y: number; text: string; color: string; alpha: number }[]>([]);
  const targetReactors = useRef<{ x: number; y: number; radius: number; angle: number; speed: number }[]>([
    { x: 200, y: 70, radius: 35, angle: 0, speed: 0.02 }
  ]);

  const resetGame = () => {
    setScore(0);
    setHevPower(100);
    setReactorLoad(0);
    setGameOver(false);
    physicsObjects.current = [];
    particles.current = [];
    hitIndicators.current = [];
    isHoldingPull.current = false;
    spawnInitialObjects();
  };

  const spawnInitialObjects = () => {
    // Drop 3 glowing core spheres initially
    for (let i = 0; i < 3; i++) {
      spawnPhysicsObject('core');
    }
  };

  const spawnPhysicsObject = (type: 'core' | 'headcrab' | 'barrel') => {
    physicsObjects.current.push({
      id: objectIdCounter.current++,
      x: Math.random() * 320 + 40,
      y: -20,
      vx: (Math.random() - 0.5) * 2,
      vy: Math.random() * 1.5 + 1,
      radius: type === 'core' ? 12 : type === 'headcrab' ? 14 : 18,
      type: type,
      isCaught: false,
      health: 100
    });
  };

  // Canvas Mouse movement tracker
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    mouseX.current = e.clientX - rect.left;
    mouseY.current = e.clientY - rect.top;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!gameStarted || gameOver) return;
    isHoldingPull.current = true;
    playHLFX('gravity_pull');
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!gameStarted || gameOver) return;
    isHoldingPull.current = false;

    // Launch any caught object!
    let launched = false;
    physicsObjects.current.forEach((obj) => {
      if (obj.isCaught) {
        obj.isCaught = false;
        
        // Calculate ejection vector from gravity gun at (200, 360) towards mouse position
        const dx = mouseX.current - 200;
        const dy = mouseY.current - 360;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        
        obj.vx = (dx / dist) * 11;
        obj.vy = (dy / dist) * 11;
        launched = true;
      }
    });

    if (launched) {
      playHLFX('gravity_launch');
      // Create launch energy burst particles
      for (let i = 0; i < 12; i++) {
        particles.current.push({
          x: 200,
          y: 350,
          vx: (Math.random() - 0.5) * 6,
          vy: (Math.random() - 0.5) * 6 - 2,
          color: '#fb923c',
          size: Math.random() * 3 + 1,
          alpha: 1
        });
      }
    }
  };

  // Right click pushes or blasts headcrabs away back into the void
  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!gameStarted || gameOver) return;

    playHLFX('alien_blast');

    // Create rapid shockwave expansion rings on canvas
    for (let d = 0; d < 360; d += 25) {
      const rad = d * Math.PI / 180;
      particles.current.push({
        x: mouseX.current,
        y: mouseY.current,
        vx: Math.cos(rad) * 4,
        vy: Math.sin(rad) * 4,
        color: '#60a5fa',
        size: 2,
        alpha: 1
      });
    }

    // Blast away objects near the cursor
    physicsObjects.current.forEach((obj) => {
      const dist = Math.sqrt((obj.x - mouseX.current) ** 2 + (obj.y - mouseY.current) ** 2);
      if (dist < 85) {
        const dx = obj.x - mouseX.current;
        const dy = obj.y - mouseY.current;
        const distNorm = Math.sqrt(dx * dx + dy * dy) || 1;

        obj.vx = (dx / distNorm) * 8;
        obj.vy = (dy / distNorm) * -5 - 2; // blast upwards
        
        if (obj.type === 'headcrab') {
          obj.health -= 60;
          hitIndicators.current.push({ x: obj.x, y: obj.y - 12, text: 'PUSHED!', color: '#ef4444', alpha: 1 });
        }
      }
    });
  };

  // Gameloop for Half Life 3 simulation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let spawnCountdown = 0;

    const gameLoop = (timestamp: number) => {
      if (!gameStarted || gameOver) {
        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Render ambient bio-hazard grid background
        ctx.strokeStyle = 'rgba(239, 104, 21, 0.05)';
        ctx.lineWidth = 1;
        for (let l = 0; l < canvas.width; l += 30) {
          ctx.beginPath();
          ctx.moveTo(l, 0);
          ctx.lineTo(l, canvas.height);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, l);
          ctx.lineTo(canvas.width, l);
          ctx.stroke();
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#ef6815'; // Half Life Orange
        ctx.font = 'bold 22px "Space Grotesk", sans-serif';
        ctx.fillText('HALF-LIFE 3: ZERO POINT ENGINE', canvas.width / 2, canvas.height / 2 - 50);

        if (!gameStarted) {
          ctx.font = '12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('КЕРУВАННЯ: Затисніть ЛКМ для притягання ядер Лямбда', canvas.width / 2, canvas.height / 2 - 10);
          ctx.fillText('Відпустіть кнопку для запуску їх у Рухомий Реактор вгорі', canvas.width / 2, canvas.height / 2 + 10);
          ctx.fillText('Клікніть ПКМ (правою кнопкою) для відштовхування Хедкрабів', canvas.width / 2, canvas.height / 2 + 30);
          ctx.fillText('Зберігайте HEV-енергію костюму вище нуля!', canvas.width / 2, canvas.height / 2 + 50);

          ctx.fillStyle = '#ef6815';
          ctx.font = 'bold 15px "Space Grotesk", sans-serif';
          ctx.fillText('Клікніть "Запустити реактор" нижче', canvas.width / 2, canvas.height / 2 + 95);
        } else {
          ctx.fillStyle = '#ef4444';
          ctx.font = 'bold 24px "Space Grotesk", sans-serif';
          ctx.fillText('HEV ЖИТТЄЗАБЕЗПЕЧЕННЯ ОФЛАЙН', canvas.width / 2, canvas.height / 2 - 20);

          ctx.font = '14px "JetBrains Mono", monospace';
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText(`Заряджено енергії: ${score} ГВт`, canvas.width / 2, canvas.height / 2 + 15);
          ctx.fillText(`Навантаження реактора: ${reactorLoad}%`, canvas.width / 2, canvas.height / 2 + 35);
          
          ctx.fillStyle = '#ef6815';
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillText('Натисніть кнопку "Спробувати знову" для завантаження сейву', canvas.width / 2, canvas.height / 2 + 75);
        }

        animId = requestAnimationFrame(gameLoop);
        return;
      }

      // --- Battle rendering scene ---
      ctx.fillStyle = '#0f131a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Reactor Vent Target Orbit rendering
      targetReactors.current.forEach((r) => {
        r.angle += r.speed;
        // Shift left and right smoothly
        r.x = 200 + Math.sin(r.angle) * 110;

        // Draw shifting reactor core ring
        ctx.fillStyle = '#1e1b4b'; // Dark blue chamber
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ef6815'; // Glowing orange frame
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = (timestamp % 300 < 150) ? '#f97316' : '#ea580c';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = 'bold 12px "Space Grotesk", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText('λ', r.x, r.y + 4);
      });

      // Draw bottom Gordon suit frame / emitting point
      ctx.fillStyle = '#ef6815'; // Orange containment shield
      ctx.beginPath();
      ctx.moveTo(170, 380);
      ctx.lineTo(230, 380);
      ctx.lineTo(210, 350);
      ctx.lineTo(190, 350);
      ctx.closePath();
      ctx.fill();

      // Zero Point Gravity gun barrel line muzzle
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(200, 355);
      ctx.lineTo(200, 345);
      ctx.stroke();

      // Draw gravity ray if holding pull button
      if (isHoldingPull.current) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
        ctx.lineWidth = 1 + Math.sin(timestamp / 30) * 1.5;
        ctx.beginPath();
        ctx.moveTo(200, 345);
        ctx.lineTo(mouseX.current, mouseY.current);
        ctx.stroke();

        ctx.fillStyle = 'rgba(96, 165, 250, 0.15)';
        ctx.beginPath();
        ctx.arc(mouseX.current, mouseY.current, 35, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Update and spawn incoming hazards / physics objects
      spawnCountdown += 1;
      if (spawnCountdown > Math.max(50, 160 - score * 3)) {
        // Spawn core or hazard
        const fate = Math.random();
        if (fate < 0.45) {
          spawnPhysicsObject('core');
        } else if (fate < 0.85) {
          spawnPhysicsObject('headcrab');
        } else {
          spawnPhysicsObject('barrel');
        }
        spawnCountdown = 0;
      }

      physicsObjects.current.forEach((obj) => {
        // Apply ambient gravity drift downwards unless caught
        if (obj.isCaught) {
          // Hover locked in the gravity grab coordinate box (200, 315)
          const targetX = 200 + (Math.sin(timestamp / 100) * 8);
          const targetY = 320 + (Math.cos(timestamp / 100) * 5);
          obj.x += (targetX - obj.x) * 0.25;
          obj.y += (targetY - obj.y) * 0.25;
          obj.vx = 0;
          obj.vy = 0;
        } else {
          // Drift coordinates
          obj.vy += 0.08; // small grav acceleration downwards
          obj.x += obj.vx;
          obj.y += obj.vy;

          // Wall bouncing
          if (obj.x - obj.radius < 0 || obj.x + obj.radius > canvas.width) {
            obj.vx *= -0.8;
            obj.x = obj.x < obj.radius ? obj.radius : canvas.width - obj.radius;
          }

          // Active gravity magnetism pull when user holds LKM
          if (isHoldingPull.current) {
            const dx = 200 - obj.x;
            const dy = 320 - obj.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            
            if (dist < 160 && obj.type === 'core') {
              // Gravitational attraction force vector!
              obj.vx += (dx / dist) * 0.45;
              obj.vy += (dy / dist) * 0.45;

              // Snaps into locked caught hold
              if (dist < 22) {
                obj.isCaught = true;
                playHLFX('hev_charge');
              }
            }
          }
        }

        // Bouncing on headcrabs touching bottom layout triggers suit health deduction
        if (obj.y > canvas.height - 25) {
          if (obj.type === 'headcrab') {
            setHevPower(prev => {
              const next = Math.max(0, prev - 15);
              if (next <= 0) {
                setGameOver(true);
                playHLFX('gameover');
              }
              return next;
            });
            playHLFX('hev_damage');
            hitIndicators.current.push({ x: obj.x, y: canvas.height - 40, text: 'SUIT IMPACT! -15%', color: '#f87171', alpha: 1 });
          } else if (obj.type === 'barrel') {
            setHevPower(prev => {
              const next = Math.max(0, prev - 25);
              if (next <= 0) {
                setGameOver(true);
                playHLFX('gameover');
              }
              return next;
            });
            playHLFX('hev_damage');
            hitIndicators.current.push({ x: obj.x, y: canvas.height - 40, text: 'RADIATION RUPTURE! -25%', color: '#22c55e', alpha: 1 });
          }
          // Remove out of bounds object
          obj.health = -9999;
        }

        // Collide ejecting cores against Moving Reactor
        if (obj.type === 'core' && !obj.isCaught && obj.vy < 0) {
          targetReactors.current.forEach((r) => {
            const distanceReactor = Math.sqrt((obj.x - r.x) ** 2 + (obj.y - r.y) ** 2);
            if (distanceReactor < r.radius + obj.radius) {
              // BOOM! ENERGY ABSORBED!
              playHLFX('reactor_hit');
              setScore(prev => {
                const next = prev + 30;
                if (next > highScore) {
                  setHighScore(next);
                  localStorage.setItem('hl3_high_score', String(next));
                }
                return next;
              });

              // Increase reactor loads
              setReactorLoad(prev => Math.min(100, prev + 10));

              hitIndicators.current.push({ x: r.x, y: r.y + 40, text: 'REACTOR ENERGIZED! +30GW', color: '#60a5fa', alpha: 1 });
              
              // Spark particles
              for (let pIdx = 0; pIdx < 15; pIdx++) {
                particles.current.push({
                  x: r.x,
                  y: r.y,
                  vx: (Math.random() - 0.5) * 6,
                  vy: (Math.random() - 0.5) * 6,
                  color: '#38bdf8',
                  size: Math.random() * 4 + 1,
                  alpha: 1
                });
              }

              // Destroy core orb
              obj.health = -9999;
            }
          });
        }

        // Render objects dynamically on context
        if (obj.health > 0) {
          if (obj.type === 'core') {
            // Shiny pulsating glowing sphere core
            ctx.fillStyle = '#60a5fa';
            ctx.beginPath();
            ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
            ctx.fill();

            // Core Energy rings
            ctx.strokeStyle = '#93c5fd';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(obj.x, obj.y, obj.radius * (1.2 + Math.sin(timestamp / 60) * 0.15), 0, Math.PI * 2);
            ctx.stroke();
          } else if (obj.type === 'headcrab') {
            // Cute pixel bouncing headcrab
            ctx.fillStyle = '#b45309'; // spider brown
            ctx.beginPath();
            ctx.ellipse(obj.x, obj.y, obj.radius + 2, obj.radius - 2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Legs
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(obj.x - 10, obj.y + 4);
            ctx.lineTo(obj.x - 16, obj.y + 12);
            ctx.moveTo(obj.x + 10, obj.y + 4);
            ctx.lineTo(obj.x + 16, obj.y + 12);
            ctx.stroke();

            // Little pink alien mouth dots
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(obj.x - 4, obj.y + 2, 3, 3);
            ctx.fillRect(obj.x + 1, obj.y + 2, 3, 3);
          } else if (obj.type === 'barrel') {
            // Heavy nuclear radioactive toxic barrel
            ctx.fillStyle = '#15803d'; // Green toxic
            ctx.fillRect(obj.x - obj.radius + 3, obj.y - obj.radius, (obj.radius - 3) * 2, obj.radius * 2);
            
            // Bands
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(obj.x - obj.radius + 2, obj.y - 6, (obj.radius - 2) * 2, 3);
            ctx.fillRect(obj.x - obj.radius + 2, obj.y + 4, (obj.radius - 2) * 2, 3);
            
            // Toxic hazard symbol
            ctx.font = '7px "JetBrains Mono", sans-serif';
            ctx.fillStyle = '#fbbf24';
            ctx.fillText('TOXIC', obj.x, obj.y - 1);
          }
        }
      });

      // Purge dead or off-screen physics objects
      physicsObjects.current = physicsObjects.current.filter((o) => o.health > 0 && o.y < canvas.height + 40);

      // Sparkle Particle renderings
      particles.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.035;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      ctx.globalAlpha = 1.0;
      particles.current = particles.current.filter(p => p.alpha > 0);

      // Draw Floating indicator text elements
      hitIndicators.current.forEach((item) => {
        item.y -= 0.8;
        item.alpha -= 0.015;
        ctx.fillStyle = item.color;
        ctx.globalAlpha = item.alpha;
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(item.text, item.x, item.y);
      });
      ctx.globalAlpha = 1.0;
      hitIndicators.current = hitIndicators.current.filter(item => item.alpha > 0);

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [gameStarted, gameOver, score, reactorLoad]);

  const handleStartButton = () => {
    resetGame();
    setGameStarted(true);
    playHLFX('hev_charge');
  };

  return (
    <div className="flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-2xl w-full">
      
      {/* HUD metrics dashboard */}
      <div className="flex justify-between items-center w-full max-w-md mb-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700 font-mono text-xs text-slate-350 gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[#ef6815] font-black">ЕНЕРГІЯ:</span>
          <span className="text-white font-extrabold text-sm">{score} ГВт</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-emerald-400 font-bold">HEV SUIT:</span>
          <span className={`font-bold ${hevPower < 35 ? 'text-red-500 animate-pulse' : 'text-emerald-400 font-mono'}`}>{hevPower}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-sky-400 font-bold">РЕАКТОР:</span>
          <span className="text-white">{reactorLoad}%</span>
        </div>
      </div>

      {/* Canvas Viewport frame */}
      <div className="relative border-4 border-slate-800 rounded-lg overflow-hidden bg-black shadow-inner select-none">
        
        <canvas 
          ref={canvasRef} 
          width={400} 
          height={380} 
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onContextMenu={handleContextMenu}
          className="block cursor-crosshair max-w-full"
        />

        {/* Start Game screen */}
        {!gameStarted && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <span className="text-[10px] bg-[#ef6815]/20 text-[#ef6815] font-black border border-[#ef6815]/45 px-2.5 py-1 rounded uppercase tracking-widest mb-2 font-mono">
              ★ VALVE PRE-ALPHA BUILD ★
            </span>
            <h3 className="text-xl font-bold text-white mb-2 tracking-wide uppercase font-sans">Half-Life 3: Gravity Gun Sandbox</h3>
            <p className="text-xs text-slate-350 max-w-xs mb-4">
              Пориньте у симуляцію гравітаційної взаємодії з темною матерією та Combine Core. Рятуйте костюм від кислотних токсинів і стрибаючих хедкрабів.
            </p>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2.5 bg-[#ef6815] hover:bg-orange-500 text-white rounded-lg font-bold tracking-widest text-xs uppercase shadow-lg shadow-orange-500/20 transition-all transform hover:scale-105"
            >
              Запустити Реактор λ
            </button>
          </div>
        )}

        {/* Critical Heartbeat flatline */}
        {gameOver && (
          <div className="absolute inset-0 bg-red-950/90 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <span className="text-[11px] bg-red-500/20 text-red-300 font-bold uppercase tracking-widest mb-1.5 font-mono">
              ⚠️ HEV SUIT DEAD ⚠️
            </span>
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-2">ПОМИЛКА ЖИТТЄЗАБЕЗПЕЧЕННЯ</h3>
            <p className="text-xs text-slate-200 max-w-xs mb-4">
              Поглинайте ядра Лямбда у хмарі швидше та вчасно відштовхуйте прибульців правою кнопкою миші.
            </p>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2 bg-[#ef6815] text-white rounded-lg text-xs font-bold uppercase tracking-widest transition-all transform hover:scale-105"
            >
              Завантажити сейв λ
            </button>
          </div>
        )}
      </div>

      {/* Manual details indicator panel */}
      <div className="mt-3 bg-slate-900 border border-[#ef6815]/20 p-2.5 rounded-lg w-full max-w-md text-slate-400 space-y-1 text-[10px] font-mono leading-relaxed">
        <p className="text-amber-400 font-bold uppercase">💡 ІНСТРУКЦІЯ РОБОТИ З РЕАКТОРОМ:</p>
        <p>1. <span className="text-white font-semibold">Утримуйте ЛКМ</span> над блакитними ядрами щоб підтягнути в утримувач.</p>
        <p>2. Наведіть курсор на діючий реактор вгорі та <span className="text-white font-semibold">відпустіть ЛКМ</span> для потужного кидка і генерації ГВт.</p>
        <p>3. <span className="text-rose-450 font-semibold">ПКМ (правий клік)</span> викликає енергетичний імпульс, що здуває назад ворогів!</p>
      </div>
      
    </div>
  );
}
