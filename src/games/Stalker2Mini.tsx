import React, { useEffect, useRef, useState } from 'react';

// Custom Web Audio API Geiger counter sound synthesis
const playStalkerFX = (type: 'geiger_low' | 'geiger_high' | 'bolt' | 'fire' | 'screech' | 'artifact' | 'gameover') => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (type === 'geiger_low') {
      // Small crackle pop
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1200, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.015);
      osc.start(now);
      osc.stop(now + 0.015);
    } else if (type === 'geiger_high') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1800, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.01);
      osc.start(now);
      osc.stop(now + 0.01);
    } else if (type === 'bolt') {
      // Clinking metallic drop
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'fire') {
      // Heavy double barrel shotgun blast pitch
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.25);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'screech') {
      // Mutant Snork howl
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.linearRampToValueAtTime(650, now + 0.4);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'artifact') {
      // Sparkling magical shimmer sound
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1400, now + 0.4);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'gameover') {
      // Descending eerie low warning hum
      osc.type = 'square';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.linearRampToValueAtTime(30, now + 1.2);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 1.25);
      osc.start(now);
      osc.stop(now + 1.25);
    }
  } catch (err) {}
};

interface Anomaly {
  x: number;
  y: number;
  radius: number;
  type: 'gravitational' | 'electrical' | 'chemical';
  isVisible: boolean;
}

interface Mutant {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  radius: number;
  speed: number;
}

interface Artifact {
  x: number;
  y: number;
  name: string;
  color: string;
  radius: number;
  points: number;
}

export default function Stalker2Mini() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [rubles, setRubles] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem('stalker_high_score') || '0');
  });
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [health, setHealth] = useState(100);
  const [radLevel, setRadLevel] = useState(0); // Radiation meter (0-100)
  const [bolts, setBolts] = useState(15);

  // Position coordinates of player
  const playerX = useRef(200);
  const playerY = useRef(250);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  const anomalies = useRef<Anomaly[]>([]);
  const mutants = useRef<Mutant[]>([]);
  const artifacts = useRef<Artifact[]>([]);
  const thrownBolts = useRef<{ x: number; y: number; vx: number; vy: number; bounces: number }[]>([]);
  
  const lastMutantSpawn = useRef(0);
  const lastGeigerClick = useRef(0);

  const resetGame = () => {
    setRubles(0);
    setHealth(100);
    setRadLevel(0);
    setBolts(15);
    setGameOver(false);
    
    playerX.current = 200;
    playerY.current = 250;
    
    anomalies.current = [];
    mutants.current = [];
    artifacts.current = [];
    thrownBolts.current = [];
    
    generateAnomaliesAndArtifacts();
  };

  const generateAnomaliesAndArtifacts = () => {
    // Generate 5 procedural anomalies
    const types: ('gravitational' | 'electrical' | 'chemical')[] = ['gravitational', 'electrical', 'chemical'];
    for (let i = 0; i < 5; i++) {
      anomalies.current.push({
        x: Math.random() * 320 + 40,
        y: Math.random() * 250 + 60,
        radius: 25 + Math.random() * 15,
        type: types[Math.floor(Math.random() * types.length)],
        isVisible: false
      });
    }

    // Spawn 2 shimmering artifacts near anomalies
    const artNames = ['Слизняк', 'Кам\'яна Квітка', 'Батарейка', 'Нічна Зірка'];
    const artColors = ['#4ade80', '#fbbf24', '#38bdf8', '#f472b6'];
    
    for (let j = 0; j < 2; j++) {
      const parentAnom = anomalies.current[Math.min(j, anomalies.current.length - 1)];
      artifacts.current.push({
        x: parentAnom.x + (Math.random() - 0.5) * 60,
        y: parentAnom.y + (Math.random() - 0.5) * 60,
        name: artNames[Math.floor(Math.random() * artNames.length)],
        color: artColors[Math.floor(Math.random() * artColors.length)],
        radius: 8,
        points: 500
      });
    }
  };

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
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
  }, []);

  // Throw Bolt toward direction of left mouse click
  const handleThrowBolt = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!gameStarted || gameOver) return;
    if (bolts <= 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Direction vector
    const dx = clickX - playerX.current;
    const dy = clickY - playerY.current;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    // Shoot gun/throw bolt depending on whether click was near player or far
    if (dist < 45) {
      // Simple warning
      return;
    }

    // Spend a metal bolt!
    setBolts(prev => prev - 1);
    playStalkerFX('bolt');

    thrownBolts.current.push({
      x: playerX.current,
      y: playerY.current,
      vx: (dx / dist) * 7.5,
      vy: (dy / dist) * 7.5,
      bounces: 0
    });
  };

  // Shoot double barrel shotgun at Snorks on context right click
  const handleShotgunFire = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!gameStarted || gameOver) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    playStalkerFX('fire');

    // Create heavy shotgun smoke particles
    // Splash damage checking
    mutants.current.forEach((m) => {
      const dx = m.x - clickX;
      const dy = m.y - clickY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < 75) {
        m.hp -= 80;
        if (m.hp <= 0) {
          setRubles(prev => {
            const next = prev + 150;
            if (next > highScore) {
              setHighScore(next);
              localStorage.setItem('stalker_high_score', String(next));
            }
            return next;
          });
        }
      }
    });
  };

  // Gameloop context ticking
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const mainGameTick = (timestamp: number) => {
      if (!gameStarted || gameOver) {
        ctx.fillStyle = '#0a0d0a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Dark forest trees outline decoration
        ctx.strokeStyle = '#223322';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < canvas.width; i += 60) {
          ctx.beginPath();
          ctx.moveTo(i, canvas.height);
          ctx.lineTo(i + (Math.sin(i) * 15), canvas.height - 180);
          ctx.stroke();
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#84cc16'; // Acid radioactive green
        ctx.font = 'bold 22px "Space Grotesk", sans-serif';
        ctx.fillText('S.T.A.L.K.E.R. 2: HEART OF CHORNOBYL', canvas.width / 2, canvas.height / 2 - 50);

        if (!gameStarted) {
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText('КЕРУВАННЯ: WASD / Стрілочки для руху по Чорнобилю', canvas.width / 2, canvas.height / 2 - 10);
          ctx.fillText('Клік ЛКМ: Кинути металевий Болт для детекту аномалій', canvas.width / 2, canvas.height / 2 + 10);
          ctx.fillText('Клік ПКМ: Стрільба з рушниці по мутантах-снорках', canvas.width / 2, canvas.height / 2 + 30);
          ctx.fillText('Шукайте сяючі Артефакти біля невидимих гравіпасток!', canvas.width / 2, canvas.height / 2 + 50);

          ctx.fillStyle = '#d97706';
          ctx.font = 'bold 15px "Space Grotesk", sans-serif';
          ctx.fillText('Клікніть "Ввійти у Зону" нижче', canvas.width / 2, canvas.height / 2 + 90);
        } else {
          ctx.fillStyle = '#ef4444';
          ctx.font = 'bold 24px "Space Grotesk", sans-serif';
          ctx.fillText('СТАЛКЕР ЗАГИНУВ У ЗОНІ', canvas.width / 2, canvas.height / 2 - 20);

          ctx.font = '14px "JetBrains Mono", monospace';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(`Зароблено купонів: ${rubles} ₴`, canvas.width / 2, canvas.height / 2 + 15);
          
          ctx.fillStyle = '#84cc16';
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillText('Натисніть кнопку нижче щоб реанімувати сталкера', canvas.width / 2, canvas.height / 2 + 75);
        }

        animId = requestAnimationFrame(mainGameTick);
        return;
      }

      // --- Active Stalker gameplay rendering ---
      ctx.fillStyle = '#101511'; // Swamp dark moss color
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Procedural trees/bushes drawing
      ctx.fillStyle = '#1e291e';
      ctx.beginPath();
      ctx.arc(60, 80, 20, 0, Math.PI * 2);
      ctx.arc(320, 110, 25, 0, Math.PI * 2);
      ctx.arc(100, 310, 22, 0, Math.PI * 2);
      ctx.fill();

      // Steering / keyboard coordination movement for player
      const stalkerSpeed = 2.4;
      if (keysPressed.current['ArrowLeft'] || keysPressed.current['a'] || keysPressed.current['Left']) {
        playerX.current = Math.max(12, playerX.current - stalkerSpeed);
      }
      if (keysPressed.current['ArrowRight'] || keysPressed.current['d'] || keysPressed.current['Right']) {
        playerX.current = Math.min(canvas.width - 12, playerX.current + stalkerSpeed);
      }
      if (keysPressed.current['ArrowUp'] || keysPressed.current['w'] || keysPressed.current['Up']) {
        playerY.current = Math.max(12, playerY.current - stalkerSpeed);
      }
      if (keysPressed.current['ArrowDown'] || keysPressed.current['s'] || keysPressed.current['Down']) {
        playerY.current = Math.min(canvas.height - 12, playerY.current + stalkerSpeed);
      }

      // Calculate radiation proximity and sound clicking logic
      let closestAnomDist = 9999;
      anomalies.current.forEach((anom) => {
        const dx = anom.x - playerX.current;
        const dy = anom.y - playerY.current;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < closestAnomDist) {
          closestAnomDist = dist;
        }

        // Damage trigger if touching anomalies
        if (dist < anom.radius) {
          setHealth(prev => {
            const next = Math.max(0, prev - 1.2);
            if (next <= 0) {
              setGameOver(true);
              playStalkerFX('gameover');
            }
            return next;
          });
          setRadLevel(prev => Math.min(100, prev + 1.2));
          anom.isVisible = true;
        }
      });

      // Synthesis clicking speed proportional to radiation anomaly proximity
      const geigerDelay = closestAnomDist < 60 ? 120 : closestAnomDist < 120 ? 400 : 900;
      if (timestamp - lastGeigerClick.current > geigerDelay) {
        if (closestAnomDist < 180) {
          playStalkerFX(closestAnomDist < 60 ? 'geiger_high' : 'geiger_low');
        }
        lastGeigerClick.current = timestamp;
      }

      // Update thrown warning bolts
      thrownBolts.current.forEach((b) => {
        b.x += b.vx;
        b.y += b.vy;

        // Bounce details
        if (b.x < 5 || b.x > canvas.width - 5) b.vx *= -1;
        if (b.y < 5 || b.y > canvas.height - 5) b.vy *= -1;

        // Reveal overlapping anomalies
        anomalies.current.forEach((anom) => {
          const boltAnomDist = Math.sqrt((b.x - anom.x) ** 2 + (b.y - anom.y) ** 2);
          if (boltAnomDist < anom.radius + 10) {
            anom.isVisible = true; // bolt reveals dangerous patch
            b.vx = 0; // stop moving
            b.vy = 0;
          }
        });
      });

      // Spawn aggressive Snork mutants
      if (timestamp - lastMutantSpawn.current > Math.max(2500, 7000 - rubles / 2)) {
        // Mutant rushes from the borders
        const spawnX = Math.random() > 0.5 ? -10 : canvas.width + 10;
        const spawnY = Math.random() * canvas.height;
        mutants.current.push({
          x: spawnX,
          y: spawnY,
          vx: 0,
          vy: 0,
          hp: 100,
          radius: 12,
          speed: 1.1 + Math.random() * 0.8
        });
        playStalkerFX('screech');
        lastMutantSpawn.current = timestamp;
      }

      // Update Mutants rushing player
      mutants.current.forEach((m) => {
        // Direction vector to player coordinates
        const dx = playerX.current - m.x;
        const dy = playerY.current - m.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        m.vx = (dx / dist) * m.speed;
        m.vy = (dy / dist) * m.speed;

        m.x += m.vx;
        m.y += m.vy;

        // Bite player on contact
        if (dist < m.radius + 10) {
          setHealth(prev => {
            const next = Math.max(0, prev - 1.5);
            if (next <= 0) {
              setGameOver(true);
              playStalkerFX('gameover');
            }
            return next;
          });
          // Bleeding rad meter shifts
        }
      });

      // Collect glowing valuable artifacts
      artifacts.current.forEach((art) => {
        const distToStalker = Math.sqrt((art.x - playerX.current) ** 2 + (art.y - playerY.current) ** 2);
        if (distToStalker < art.radius + 12) {
          // Gained coupons!
          setRubles(prev => {
            const next = prev + art.points;
            if (next > highScore) {
              setHighScore(next);
              localStorage.setItem('stalker_high_score', String(next));
            }
            return next;
          });
          playStalkerFX('screech'); // feedback chime
          
          art.x = 99999; // destroy
          setBolts(prev => prev + 5); // replenish bolts
        }
      });

      // Clean up dead assets
      mutants.current = mutants.current.filter((m) => m.hp > 0);
      artifacts.current = artifacts.current.filter((art) => art.x < canvas.width);

      // --- DRAW GRAPHICS ON SCREEN ---

      // Draw invisible anomalies based on visibility flag (or slight ambient refraction circles!)
      anomalies.current.forEach((anom) => {
        if (anom.isVisible) {
          ctx.strokeStyle = anom.type === 'gravitational' ? '#ef4444' : anom.type === 'electrical' ? '#60a5fa' : '#22c55e';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(anom.x, anom.y, anom.radius, 0, Math.PI * 2);
          ctx.stroke();

          // Core whirl effect
          ctx.fillStyle = anom.type === 'gravitational' ? 'rgba(239, 68, 68, 0.05)' : anom.type === 'electrical' ? 'rgba(96, 165, 250, 0.05)' : 'rgba(34, 197, 94, 0.05)';
          ctx.beginPath();
          ctx.arc(anom.x, anom.y, anom.radius * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Slit subtle ripple refraction
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 0.5;
          ctx.strokeRect(anom.x - 3, anom.y - 3, 6, 6);
        }
      });

      // Draw artifacts shimmering points
      artifacts.current.forEach((art) => {
        // Glowing halo pulse
        const pulse = 1 + Math.sin(timestamp / 70) * 0.2;
        ctx.fillStyle = art.color;
        
        ctx.beginPath();
        ctx.arc(art.x, art.y, art.radius * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(art.x, art.y, art.radius * pulse * 1.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = 'bold 8px "JetBrains Mono", monospace';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(art.name, art.x, art.y - 12);
      });

      // Draw thrown metallic bolts
      thrownBolts.current.forEach((b) => {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
      });

      // Draw aggressive mutant Snorks
      mutants.current.forEach((m) => {
        ctx.fillStyle = '#eb5e28'; // Mutant skin red/orange
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();

        // Grey gasmask snout
        ctx.fillStyle = '#403d39';
        ctx.fillRect(m.x - 4, m.y + 2, 8, 8);

        // Mutant health sub-bar
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(m.x - 10, m.y - 15, (m.hp / 100) * 20, 2);
      });

      // Draw Stalker user avatar
      ctx.fillStyle = '#4d7c0f'; // Olive green military jacket
      ctx.beginPath();
      ctx.arc(playerX.current, playerY.current, 10, 0, Math.PI * 2);
      ctx.fill();

      // Yellow flashlight beam cone
      ctx.fillStyle = 'rgba(254, 240, 138, 0.15)';
      ctx.beginPath();
      ctx.moveTo(playerX.current, playerY.current);
      // Flashlight shines in moving heading directions
      ctx.arc(playerX.current, playerY.current, 60, -Math.PI/4, Math.PI/4);
      ctx.closePath();
      ctx.fill();

      // Black backpack gasmask filter detail
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(playerX.current - 5, playerY.current - 4, 4, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(mainGameTick);
    };

    animId = requestAnimationFrame(mainGameTick);
    return () => cancelAnimationFrame(animId);
  }, [gameStarted, gameOver, rubles, bolts]);

  const handleStartButton = () => {
    resetGame();
    setGameStarted(true);
    playStalkerFX('screech');
  };

  return (
    <div className="flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-2xl w-full">
      
      {/* Geiger and balance panel counters */}
      <div className="flex justify-between items-center w-full max-w-md mb-2 bg-[#1b251c] px-3 py-1.5 rounded-lg border border-[#2d3a2e] font-mono text-xs text-[#84cc16] gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-extrabold uppercase">КУПОНИ (₴):</span>
          <span className="text-white font-extrabold text-sm">{rubles} ₴</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-bold">HEALTH:</span>
          <span className={`font-bold ${health < 40 ? 'text-red-500 animate-pulse' : 'text-slate-200'}`}>{Math.round(health)}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-bold">БОЛТИ:</span>
          <span className="text-white">{bolts} / \u221E</span>
        </div>
      </div>

      {/* Screen Frame viewports */}
      <div className="relative border-4 border-[#273024] rounded-lg overflow-hidden bg-black shadow-inner">
        
        <canvas 
          ref={canvasRef} 
          width={400} 
          height={380} 
          onMouseDown={handleThrowBolt}
          onContextMenu={handleShotgunFire}
          className="block cursor-crosshair max-w-full"
        />

        {/* Start Game overlap popup */}
        {!gameStarted && (
          <div className="absolute inset-0 bg-[#060805]/90 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <span className="text-[10px] bg-lime-500/10 text-lime-400 font-bold border border-lime-500/25 px-2 py-0.5 rounded uppercase tracking-wider mb-2 font-mono">
              ☢️ S.T.A.L.K.E.R. CLOUD STREAM ☢️
            </span>
            <h3 className="text-xl font-black text-lime-500 mb-1 tracking-wide uppercase font-sans">Heart of Chornobyl: Artifact Hunt</h3>
            <p className="text-xs text-slate-350 max-w-xs mb-4 leading-relaxed">
              Кракелі Geiger-лічильника посилюються біля аномалій! Закидуйте болти та хапайте дорогоцінні радіоактивні артефакти у тінях Зоні Відчуження.
            </p>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2.5 bg-lime-700 hover:bg-lime-600 text-white rounded-lg font-bold tracking-widest text-xs uppercase shadow-lg shadow-lime-950/40 transition-all transform hover:scale-105"
            >
              Ввійти у Зону ☢️
            </button>
          </div>
        )}

        {/* Death screen overlays */}
        {gameOver && (
          <div className="absolute inset-0 bg-[#3f0f0f]/95 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <span className="text-[10px] bg-red-400/20 text-red-300 font-bold uppercase tracking-widest mb-1 font-mono">
              Втрачена Матерія
            </span>
            <h3 className="text-2xl font-black text-rose-500 uppercase tracking-wider mb-2">СТАЛКЕР ЗАГИНУВ</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Аномальна енергія або монстри розірвали бронежилет ЧН-3а. Ухиляйтесь краще за допомогою стрілочок!
            </p>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2 bg-lime-600 hover:bg-lime-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all"
            >
              Спробувати знову 🔄
            </button>
          </div>
        )}
      </div>

      {/* Atmospheric legend help */}
      <div className="mt-3 bg-slate-900 border border-lime-700/20 p-2 rounded-lg w-full max-w-md text-slate-400 text-[10px] font-mono leading-relaxed space-y-1">
        <p className="text-lime-500 font-bold">☠️ КЕРІВНИЦТВО СТАЛКЕРА ДЛЯ ВИЖИВАННЯ:</p>
        <p>1. <span className="text-white font-semibold">WASD / Стрілочки</span>: Рух по багнюці та Чорнобилю.</p>
        <p>2. <span className="text-white font-semibold">Клац ЛКМ у даль</span>: Кинути залізний Болт для перевірки наявності аномалій.</p>
        <p>3. <span className="text-white font-semibold">Клац ПКМ</span>: Вистрілити з обрізу миттєво у точку курсору по наближеному Снорку!</p>
      </div>

    </div>
  );
}
