import React, { useEffect, useRef, useState } from 'react';

// Custom Web Audio API Synthesizer for CS2-themed sounds
const playCSFX = (type: 'deagle' | 'ak47' | 'awp' | 'defuse' | 'bomb_beep' | 'headshot' | 'hit' | 'miss' | 'gameover') => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (type === 'deagle') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.1);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'ak47') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.08);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'awp') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.3);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'headshot') {
      // High-pitched satisfying ding!
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.setValueAtTime(1800, now + 0.05);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'hit') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'miss') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(100, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'bomb_beep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2000, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'defuse') {
      // Radio tick sound
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.03);
      osc.start(now);
      osc.stop(now + 0.03);
    } else if (type === 'gameover') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(30, now + 1.0);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 1.0);
      osc.start(now);
      osc.stop(now + 1.0);
    }
  } catch (err) {}
};

interface Target {
  id: number;
  x: number;
  y: number;
  size: number;
  health: number;
  headingX: number; // For walking movement
  speed: number;
  type: 'terrorist' | 'headshot_balloon' | 'bomb';
  maxTime: number; // Time left before they disappear/shoot back
  timeLeft: number;
  isHeadshotZone: (mx: number, my: number) => boolean;
}

export default function CounterStrikeMini() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem('cs2_high_score') || '0');
  });
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [currentWeapon, setCurrentWeapon] = useState<'deagle' | 'ak47' | 'awp'>('ak47');
  const [ammo, setAmmo] = useState(30);
  const [maxAmmo, setMaxAmmo] = useState(30);
  const [hp, setHp] = useState(100);
  const [accuracy, setAccuracy] = useState(100);
  const [isReloading, setIsReloading] = useState(false);

  // Stats Counters
  const totalShots = useRef(0);
  const hitShots = useRef(0);
  const headshotsCount = useRef(0);

  // References for rendering
  const targets = useRef<Target[]>([]);
  const targetIdCounter = useRef(0);
  const lastSpawnTime = useRef(0);
  const particles = useRef<{ x: number; y: number; vx: number; vy: number; color: string; size: number; alpha: number }[]>([]);
  const hitEffects = useRef<{ x: number; y: number; text: string; alpha: number; color: string }[]>([]);
  
  // Tactical Bomb C4 State
  const bombPlanted = useRef(false);
  const bombTimeLeft = useRef(35); // Seconds to tick
  const lastBombTick = useRef(0);

  const resetGame = () => {
    setScore(0);
    setHp(100);
    setGameOver(false);
    targets.current = [];
    particles.current = [];
    hitEffects.current = [];
    totalShots.current = 0;
    hitShots.current = 0;
    headshotsCount.current = 0;
    bombPlanted.current = false;
    setAccuracy(100);
    triggerWeaponChange(currentWeapon);
  };

  const triggerWeaponChange = (weapon: 'deagle' | 'ak47' | 'awp') => {
    setCurrentWeapon(weapon);
    if (weapon === 'deagle') {
      setAmmo(7);
      setMaxAmmo(7);
    } else if (weapon === 'ak47') {
      setAmmo(30);
      setMaxAmmo(30);
    } else {
      setAmmo(5);
      setMaxAmmo(5);
    }
  };

  const reloadWeapon = () => {
    if (isReloading || ammo === maxAmmo) return;
    setIsReloading(true);
    playCSFX('defuse');
    setTimeout(() => {
      setAmmo(maxAmmo);
      setIsReloading(false);
    }, currentWeapon === 'awp' ? 1500 : currentWeapon === 'ak47' ? 1000 : 700);
  };

  // Canvas Mouse interaction handler
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!gameStarted || gameOver || isReloading) return;
    if (ammo <= 0) {
      reloadWeapon();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Fire bullet
    setAmmo(prev => prev - 1);
    totalShots.current += 1;
    playCSFX(currentWeapon);

    // Create muzzle spark particles
    for (let i = 0; i < 5; i++) {
      particles.current.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        color: '#fbbf24',
        size: Math.random() * 2 + 1,
        alpha: 1
      });
    }

    // Check hit collision against active targets
    let hitSomething = false;
    targets.current.forEach((t) => {
      // Calculate distances to target
      const headDist = Math.sqrt((x - t.x) ** 2 + (y - (t.y - 15)) ** 2);
      const bodyDist = Math.sqrt((x - t.x) ** 2 + (y - t.y) ** 2);

      if (t.type === 'bomb' && bodyDist < t.size) {
        // Disarm bomb
        hitSomething = true;
        t.health -= 50; 
        playCSFX('hit');
        if (t.health <= 0) {
          bombPlanted.current = false;
          setScore(prev => prev + 150);
          hitEffects.current.push({ x: t.x, y: t.y, text: 'BOMB DEFUSED! +150', alpha: 1, color: '#34d399' });
        }
      } else if (bodyDist < t.size) {
        // We registered a body or head coordinate path
        hitSomething = true;
        const isHeadshot = headDist < (t.size * 0.4);
        const damage = currentWeapon === 'awp' ? 120 : currentWeapon === 'ak47' ? 35 : 45;
        
        const finalDamage = isHeadshot ? damage * 3 : damage;
        t.health -= finalDamage;

        // Visual Hit Splash Particles
        for (let j = 0; j < 10; j++) {
          particles.current.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            color: isHeadshot ? '#ef4444' : '#f87171',
            size: Math.random() * 3 + 1,
            alpha: 1
          });
        }

        if (t.health <= 0) {
          // Dead
          let reward = 20;
          if (isHeadshot) {
            reward = 50;
            headshotsCount.current += 1;
            playCSFX('headshot');
            hitEffects.current.push({ x: t.x, y: t.y - 12, text: 'HEADSHOT! +50', alpha: 1, color: '#fbbf24' });
          } else {
            playCSFX('hit');
            hitEffects.current.push({ x: t.x, y: t.y, text: `KILL! +20`, alpha: 1, color: '#38bdf8' });
          }
          setScore(prev => {
            const next = prev + reward;
            if (next > highScore) {
              setHighScore(next);
              localStorage.setItem('cs2_high_score', String(next));
            }
            return next;
          });
          // Remove target
          t.y = 9999;
        } else {
          // Survived bullet
          playCSFX('hit');
          hitEffects.current.push({ x: t.x, y: t.y, text: `-${Math.round(finalDamage)}HP`, alpha: 1, color: '#e2e8f0' });
        }
      }
    });

    if (hitSomething) {
      hitShots.current += 1;
    } else {
      playCSFX('miss');
      hitEffects.current.push({ x: x, y: y, text: 'MISS', alpha: 1, color: '#64748b' });
    }

    // Refresh accuracy calculation
    setAccuracy(Math.round((hitShots.current / totalShots.current) * 100));
  };

  // Infinite interactive simulation ticks
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const gameLoop = (timestamp: number) => {
      // 1. Check if game started
      if (!gameStarted || gameOver) {
        ctx.fillStyle = '#0f1115';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Grid-inspired HUD map layout lines
        ctx.strokeStyle = 'rgba(102, 192, 244, 0.08)';
        ctx.lineWidth = 1;
        for (let l = 0; l < canvas.width; l += 40) {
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
        if (!gameStarted) {
          ctx.font = 'bold 22px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#ff9900';
          ctx.fillText('COUNTER-STRIKE 2: CLOUD TRAINER', canvas.width / 2, canvas.height / 2 - 50);
          
          ctx.font = '12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('КЕРУВАННЯ: Наведіть мишку та стріляйте лівим кліком', canvas.width / 2, canvas.height / 2 - 10);
          ctx.fillText('Використовуйте кнопки для гарячої зміни девайсів', canvas.width / 2, canvas.height / 2 + 10);
          ctx.fillText('Остерігайтесь уколів терористів та дефузьте C4 по центру!', canvas.width / 2, canvas.height / 2 + 30);

          ctx.fillStyle = '#ff9900';
          ctx.font = 'bold 15px "Space Grotesk", sans-serif';
          ctx.fillText('Клікніть "Розпочати катку" нижче', canvas.width / 2, canvas.height / 2 + 75);
        } else {
          ctx.font = 'bold 24px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#ef4444';
          ctx.fillText('КАТКА ЗАКІНЧЕНА', canvas.width / 2, canvas.height / 2 - 50);

          ctx.font = '14px "JetBrains Mono", monospace';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(`Набрано балів: ${score}`, canvas.width / 2, canvas.height / 2 - 10);
          ctx.fillText(`Точність стрільби: ${accuracy}%`, canvas.width / 2, canvas.height / 2 + 12);
          ctx.fillText(`Гедшоти: 🎯 ${headshotsCount.current}`, canvas.width / 2, canvas.height / 2 + 34);

          ctx.fillStyle = '#94a3b8';
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillText('Натисніть "Розпочати катку знову" для розминки!', canvas.width / 2, canvas.height / 2 + 75);
        }

        animId = requestAnimationFrame(gameLoop);
        return;
      }

      // 2. Play active battle scene rendering
      ctx.fillStyle = '#141a24';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Background Environment: Dust II "A-Site" walls & architecture details
      ctx.fillStyle = '#2d2319'; // Sandy warm concrete pillars
      ctx.fillRect(80, 80, 50, 300); // Left pillar
      ctx.fillRect(270, 80, 50, 300); // Right pillar
      
      // Connecting beams
      ctx.fillStyle = '#4c3f35';
      ctx.fillRect(0, 80, canvas.width, 30);

      // Yellow site markers "A"
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.4)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(canvas.width / 2, 220, 75, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = 'black 28px "Space Grotesk", sans-serif';
      ctx.fillStyle = 'rgba(234, 179, 8, 0.15)';
      ctx.textAlign = 'center';
      ctx.fillText('A', canvas.width / 2, 230);

      // Wooden shipping boxes for cover
      ctx.fillStyle = '#854d0e'; // Dark brown box
      ctx.fillRect(20, 240, 70, 140);
      ctx.fillStyle = '#a16207'; // Highlights
      ctx.fillRect(25, 245, 60, 130);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 240, 70, 140);

      ctx.fillStyle = '#854d0e'; // Small box rightside
      ctx.fillRect(310, 260, 70, 120);
      ctx.fillStyle = '#a16207';
      ctx.fillRect(315, 265, 60, 110);
      ctx.strokeRect(310, 260, 70, 120);

      // 3. Spawning reflex enemy target bots
      if (timestamp - lastSpawnTime.current > Math.max(800, 2400 - score * 6)) {
        // Decides spawn location
        const poses = [
          { x: 55, y: 220 }, // Behind left box
          { x: 345, y: 240 }, // Behind right box
          { x: 105, y: 150 }, // Left pillar top
          { x: 295, y: 150 }, // Right pillar top
          { x: 200, y: 190 }, // Mid-ground
        ];
        const chosen = poses[Math.floor(Math.random() * poses.length)];
        
        // Ensure not too many targets are active on screen to allow reactively tapping them
        if (targets.current.length < 4) {
          targets.current.push({
            id: targetIdCounter.current++,
            x: chosen.x + (Math.random() - 0.5) * 30,
            y: chosen.y,
            size: 26,
            health: 100,
            headingX: Math.random() > 0.5 ? 0.8 : -0.8,
            speed: 0.5 + Math.random() * 0.5,
            type: 'terrorist',
            maxTime: Math.max(1000, 3000 - score * 8),
            timeLeft: Math.max(1000, 3000 - score * 8),
            isHeadshotZone: function(mx, my) {
              const headY = this.y - 15;
              const dist = Math.sqrt((mx - this.x) ** 2 + (my - headY) ** 2);
              return dist < this.size * 0.4;
            }
          });
        }
        lastSpawnTime.current = timestamp;
      }

      // Procedural Bomb planting mechanic for variety!
      if (!bombPlanted.current && Math.random() < 0.003 && score > 60) {
        bombPlanted.current = true;
        bombTimeLeft.current = 25;
        lastBombTick.current = timestamp;
        
        // Spawn actual Bomb target
        targets.current.push({
          id: targetIdCounter.current++,
          x: canvas.width / 2,
          y: 280,
          size: 22,
          health: 150, // Needs multiple taps to defuse!
          headingX: 0,
          speed: 0,
          type: 'bomb',
          maxTime: 25000,
          timeLeft: 25000,
          isHeadshotZone: () => false
        });
        playCSFX('bomb_beep');
      }

      // Tick C4 bomb counts
      if (bombPlanted.current) {
        if (timestamp - lastBombTick.current > 1000) {
          bombTimeLeft.current -= 1;
          lastBombTick.current = timestamp;
          playCSFX('bomb_beep');
          
          if (bombTimeLeft.current <= 0) {
            // EXPLODED
            setGameOver(true);
            playCSFX('gameover');
          }
        }
      }

      // Update and Draw targets
      targets.current.forEach((t) => {
        t.timeLeft -= 16.6; // ~1 frame tick

        // Shoot back if player doesn't kill them in time
        if (t.timeLeft <= 0 && t.type === 'terrorist') {
          // Decrement hp
          setHp(prev => {
            const next = prev - 20;
            if (next <= 0) {
              setGameOver(true);
              playCSFX('gameover');
            }
            return next;
          });
          // Red indicator visual
          hitEffects.current.push({ x: canvas.width/2, y: canvas.height/2, text: 'ОТРИМАНО ЗБИТКІВ! -20HP', alpha: 1, color: '#ef4444' });
          playCSFX('hit');
          
          // Re-set target timer so they don't shoot every millisecond
          t.timeLeft = t.maxTime;
        }

        // Draw terrorist bot graphics on the virtual browser canvas stream
        if (t.type === 'terrorist') {
          // Body (navy combat jacket)
          ctx.fillStyle = '#1e3a5f';
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.size / 2, 0, Math.PI, true);
          ctx.fill();

          // Terrorist Green balaclava mask / head
          ctx.fillStyle = '#064e3b';
          ctx.beginPath();
          ctx.arc(t.x, t.y - 12, t.size * 0.4, 0, Math.PI * 2);
          ctx.fill();

          // Yellow visor strap
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(t.x - 7, t.y - 15, 14, 4);

          // Danger Timer Ring over targets
          ctx.strokeStyle = `rgb(${Math.round(255 * (1 - t.timeLeft/t.maxTime))}, ${Math.round(255 * (t.timeLeft/t.maxTime))}, 0)`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(t.x, t.y - 32, 6, 0, (Math.PI * 2) * (t.timeLeft / t.maxTime));
          ctx.stroke();

          // Draw health sub-bars
          ctx.fillStyle = '#020617';
          ctx.fillRect(t.x - 15, t.y + 12, 30, 4);
          ctx.fillStyle = '#10b981';
          ctx.fillRect(t.x - 15, t.y + 12, (t.health / 100) * 30, 4);
        } else if (t.type === 'bomb') {
          // Pulse scale
          const pulse = 1 + Math.sin(timestamp / 100) * 0.1;
          
          // Draw ticking tactical explosive device
          ctx.fillStyle = '#475569';
          ctx.fillRect(t.x - 12 * pulse, t.y - 8 * pulse, 24 * pulse, 16 * pulse);
          
          // Red ticking diode
          ctx.fillStyle = (timestamp % 400 < 200) ? '#ef4444' : '#000000';
          ctx.beginPath();
          ctx.arc(t.x, t.y, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.fillStyle = '#f43f5e';
          ctx.fillText(`C4: ${bombTimeLeft.current}s`, t.x, t.y - 15);
          ctx.fillText('ШВИДШЕ ДЕФУЗЬТЕ!', t.x, t.y + 20);

          // Defuse health progress
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(t.x - 15, t.y + 8, 30, 3);
          ctx.fillStyle = '#34d399';
          ctx.fillRect(t.x - 15, t.y + 8, (t.health / 150) * 30, 3);
        }
      });

      // Cleanup out of bounds/dead targets from queue
      targets.current = targets.current.filter((t) => t.y < canvas.height && t.health > 0);

      // Render shooting particle sparks
      particles.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.04;
      });
      particles.current = particles.current.filter(p => p.alpha > 0);

      particles.current.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      ctx.globalAlpha = 1.0;

      // Render floating floating text tags (such as 'MISS' or 'HEADSHOT!')
      hitEffects.current.forEach((h) => {
        h.y -= 1;
        h.alpha -= 0.02;
        ctx.fillStyle = h.color;
        ctx.globalAlpha = h.alpha;
        ctx.font = 'bold 11px "JetBrains Mono", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(h.text, h.x, h.y);
      });
      ctx.globalAlpha = 1.0;
      hitEffects.current = hitEffects.current.filter((h) => h.alpha > 0);

      // Current Weapon Drawing in bottom-right area of cloud stream
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(canvas.width - 110, canvas.height - 40, 100, 35);
      ctx.strokeStyle = '#2a475e';
      ctx.strokeRect(canvas.width - 110, canvas.height - 40, 100, 35);
      
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'left';
      ctx.fillText(currentWeapon === 'ak47' ? '🔥 AK-47 ASSAULT' : currentWeapon === 'deagle' ? '🔫 DEAGLE .50AE' : '🔭 AWP SNIPER', canvas.width - 105, canvas.height - 26);
      
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.fillStyle = ammo === 0 ? '#ef4444' : '#66c0f4';
      ctx.fillText(isReloading ? 'RELOADING...' : `${ammo} / \u221E`, canvas.width - 105, canvas.height - 10);

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [gameStarted, gameOver, currentWeapon, score, ammo, isReloading]);

  const handleStartButton = () => {
    resetGame();
    setGameStarted(true);
    playCSFX('headshot');
  };

  return (
    <div className="flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-2xl w-full">
      
      {/* Ammo & Stats bar */}
      <div className="flex justify-between items-center w-full max-w-md mb-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700 font-mono text-xs text-slate-300 gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-amber-500 font-bold">БАЛИ:</span>
          <span className="text-white font-bold text-sm">{score}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-rose-400 font-bold">HEALTH:</span>
          <span className={`font-bold font-mono ${hp < 40 ? 'text-red-500 animate-pulse' : 'text-white'}`}>{hp}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-sky-400 font-bold">ТОЧНІСТЬ:</span>
          <span className="text-white">{accuracy}%</span>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="relative border-4 border-slate-800 rounded-lg overflow-hidden bg-[#111] shadow-inner select-none">
        
        <canvas 
          ref={canvasRef} 
          width={400} 
          height={380} 
          onClick={handleCanvasClick}
          className="block cursor-crosshair max-w-full"
        />

        {/* Start Game overlay */}
        {!gameStarted && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <span className="text-[10px] bg-amber-500/10 text-amber-500 font-bold border border-amber-500/20 px-2 py-0.5 rounded uppercase tracking-wider mb-2">
              Vapor Stream Cloud Engine
            </span>
            <h3 className="text-xl font-black text-rose-500 mb-1 tracking-wider uppercase font-sans">Counter-Strike 2: Reflex Trainer</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Тренуйте зажим, влучність дефузу C4 бомб та швидкість реакції мишки у класичному шутері прямо у хмарі з низькою затримкою.
            </p>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold tracking-widest text-xs uppercase shadow-lg shadow-rose-500/20 transition-all transform hover:scale-105"
            >
              Розпочати катку
            </button>
          </div>
        )}

        {/* Gameover Overlays */}
        {gameOver && (
          <div className="absolute inset-0 bg-[#7c1d1d]/90 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <span className="text-[10px] bg-red-400/20 text-red-300 font-bold uppercase tracking-widest mb-1">
              Раунд Програно
            </span>
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-2">ГЕЙМ ОВЕР / ЛІКВІДОВАНО</h3>
            <p className="text-xs text-slate-200 max-w-xs mb-4">
              Терористи підірвали точку або зняли ваші HP. Почніть розминку знову та змініть зброю!
            </p>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2 bg-white text-red-950 rounded-lg text-xs font-bold uppercase tracking-wider transition-all transform hover:scale-105"
            >
              Спробувати знову 🔄
            </button>
          </div>
        )}
      </div>

      {/* WEAPON SELECTOR CONTROLS IN VAPOR HUD */}
      <div className="flex gap-2 w-full max-w-md mt-3 justify-center">
        <button
          onClick={() => triggerWeaponChange('deagle')}
          className={`flex-1 py-1.5 px-2 text-[10px] font-bold uppercase font-mono rounded border transition-all ${
            currentWeapon === 'deagle' 
              ? 'bg-amber-500 text-slate-950 border-amber-400 font-black' 
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
          }`}
        >
          🔫 Deagle
        </button>
        <button
          onClick={() => triggerWeaponChange('ak47')}
          className={`flex-1 py-1.5 px-2 text-[10px] font-bold uppercase font-mono rounded border transition-all ${
            currentWeapon === 'ak47' 
              ? 'bg-amber-500 text-slate-950 border-amber-400 font-black' 
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
          }`}
        >
          🔥 AK-47
        </button>
        <button
          onClick={() => triggerWeaponChange('awp')}
          className={`flex-1 py-1.5 px-2 text-[10px] font-bold uppercase font-mono rounded border transition-all ${
            currentWeapon === 'awp' 
              ? 'bg-amber-500 text-slate-950 border-amber-400 font-black' 
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
          }`}
        >
          🔭 AWP
        </button>
        <button
          onClick={reloadWeapon}
          disabled={isReloading || ammo === maxAmmo}
          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded font-mono font-bold text-[10px] uppercase transition-all"
        >
          🔄 Релоад
        </button>
      </div>

      <span className="mt-2 text-[9px] text-slate-500 font-mono text-center">
        Порада: Гедшоти у голову дають більше балів! Деagle робить One-Tap! AWP зносить миттєво.
      </span>
    </div>
  );
}
