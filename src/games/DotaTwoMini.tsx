import React, { useEffect, useRef, useState } from 'react';

// Web Audio API Synthesizer for Dota-themed sounds
const playDotaFX = (type: 'last_hit' | 'blade_fury' | 'healing_ward' | 'omnislash' | 'buy_item' | 'death' | 'victory' | 'deny') => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (type === 'last_hit') {
      // Satisfying gold sound
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.setValueAtTime(950, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'blade_fury') {
      // Whirlwind swooshing sound
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(450, now + 0.4);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'healing_ward') {
      // Healing pulse
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(880, now + 0.6);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (type === 'omnislash') {
      // Rapid strike sounds
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'buy_item') {
      // Purchase confirmation sound
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.setValueAtTime(600, now + 0.08);
      osc.frequency.setValueAtTime(750, now + 0.16);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'deny') {
      // Low rasp
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'victory') {
      // Epic choral fanfares
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.15); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.3); // G5
      osc.frequency.setValueAtTime(1046.5, now + 0.45); // C6
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
      osc.start(now);
      osc.stop(now + 0.82);
    } else if (type === 'death') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(40, now + 0.8);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.8);
      osc.start(now);
      osc.stop(now + 0.8);
    }
  } catch (err) {}
};

interface Creep {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  health: number;
  maxHealth: number;
  team: 'radiant' | 'dire';
  radius: number;
  damage: number;
}

export default function DotaTwoMini() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [gold, setGold] = useState(600);
  const [kills, setKills] = useState(0);
  const [victory, setVictory] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  
  // Player statistics
  const [heroHp, setHeroHp] = useState(650);
  const maxHeroHp = 650;
  const [damageLevel, setDamageLevel] = useState(52); // Base damage
  const [attackSpeedMultiplier, setAttackSpeedMultiplier] = useState(1.0);
  const [hasAegis, setHasAegis] = useState(false);

  // Cool cooldown tracking timers
  const [qCooldown, setQCooldown] = useState(0); // Blade Fury
  const [wCooldown, setWCooldown] = useState(0); // Healing Ward
  const [rCooldown, setRCooldown] = useState(0); // Omnislash

  // Core movement vectors
  const playerX = useRef(80);
  const playerY = useRef(300);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Creep registers
  const creeps = useRef<Creep[]>([]);
  const creepIdCounter = useRef(0);
  const lastCreepWaveTime = useRef(0);
  
  // Tower / Ancient targets
  const radiantAncient = useRef({ x: 45, y: 335, health: 1000, maxHealth: 1000 });
  const direAncient = useRef({ x: 355, y: 75, health: 1000, maxHealth: 1050 });

  // Floating notifications and skills graphics
  const projectiles = useRef<{ x: number; y: number; tx: number; ty: number; speed: number; damage: number }[]>([]);
  const hitIndicators = useRef<{ x: number; y: number; text: string; color: string; alpha: number }[]>([]);
  const particles = useRef<{ x: number; y: number; vx: number; vy: number; color: string; size: number; alpha: number }[]>([]);

  // Healing ward active coordinate anchor
  const activeHealingWard = useRef<{ x: number; y: number; timeLeft: number } | null>(null);
  // Omnislash jump strike indices
  const isOmnislashing = useRef(false);
  const omnislashCount = useRef(0);

  const resetGame = () => {
    setGold(600);
    setKills(0);
    setHeroHp(maxHeroHp);
    setDamageLevel(52);
    setAttackSpeedMultiplier(1.0);
    setHasAegis(false);
    setQCooldown(0);
    setWCooldown(0);
    setRCooldown(0);
    setVictory(false);
    setGameOver(false);

    playerX.current = 80;
    playerY.current = 300;

    creeps.current = [];
    projectiles.current = [];
    hitIndicators.current = [];
    particles.current = [];
    activeHealingWard.current = null;
    isOmnislashing.current = false;

    // Reset Ancients
    radiantAncient.current.health = 1000;
    direAncient.current.health = 1000;

    spawnCreepWave();
  };

  const spawnCreepWave = () => {
    // Spawn 3 Melee Radiant Creeps from bottom-left radiant barracks
    for (let i = 0; i < 3; i++) {
      creeps.current.push({
        id: creepIdCounter.current++,
        x: 65 + i * 15,
        y: 310 - i * 15,
        vx: 0.9,
        vy: -0.9,
        health: 240,
        maxHealth: 240,
        team: 'radiant',
        radius: 8,
        damage: 16
      });
    }

    // Spawn 3 Melee Dire Creeps from top-right dire barracks
    for (let j = 0; j < 3; j++) {
      creeps.current.push({
        id: creepIdCounter.current++,
        x: 335 - j * 15,
        y: 110 + j * 15,
        vx: -0.9,
        vy: 0.9,
        health: 240,
        maxHealth: 240,
        team: 'dire',
        radius: 8,
        damage: 16
      });
    }
  };

  // Keyboard button binds for skills
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'q', 'w', 'r', ' '].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }

      // Q skill: Blade Fury
      if (e.key.toLowerCase() === 'q' && gameStarted && !gameOver && !victory) {
        triggerBladeFury();
      }
      // W skill: Healing Ward
      if (e.key.toLowerCase() === 'w' && gameStarted && !gameOver && !victory) {
        triggerHealingWard();
      }
      // R skill: Omnislash (Ultimate!)
      if (e.key.toLowerCase() === 'r' && gameStarted && !gameOver && !victory) {
        triggerOmnislash();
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
  }, [gameStarted, gameOver, victory, qCooldown, wCooldown, rCooldown]);

  // Click on enemy creep or Dire Ancient to attack it
  const handleAttackTarget = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!gameStarted || gameOver || victory || isOmnislashing.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Last hitting range check
    let hitSucceeded = false;
    creeps.current.forEach((c) => {
      const dist = Math.sqrt((c.x - clickX) ** 2 + (c.y - clickY) ** 2);
      if (dist < c.radius + 18) {
        // Strike target
        hitSucceeded = true;
        const deal = damageLevel + Math.floor((Math.random() - 0.5) * 8);
        c.health -= deal;

        // Spark blood particles
        for (let i = 0; i < 6; i++) {
          particles.current.push({
            x: c.x,
            y: c.y,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            color: '#ef4444',
            size: Math.random() * 2 + 1,
            alpha: 1
          });
        }

        if (c.health <= 0) {
          if (c.team === 'dire') {
            // Recieve Gold reward & score kill!
            const bounty = 48 + Math.floor(Math.random() * 12);
            setGold(prev => prev + bounty);
            setKills(prev => prev + 1);
            playDotaFX('last_hit');
            hitIndicators.current.push({ x: c.x, y: c.y, text: `+${bounty} 🪙`, color: '#eab308', alpha: 1 });
          } else {
            // Denied friendly creep
            playDotaFX('deny');
            hitIndicators.current.push({ x: c.x, y: c.y, text: 'DENIED!', color: '#94a3b8', alpha: 1 });
          }
        } else {
          playDotaFX('blade_fury'); // attack swing
          hitIndicators.current.push({ x: c.x, y: c.y, text: `-${deal}`, color: '#fca5a5', alpha: 1 });
        }
      }
    });

    // Tap enemy tower
    const distToDireAncient = Math.sqrt((direAncient.current.x - clickX) ** 2 + (direAncient.current.y - clickY) ** 2);
    if (distToDireAncient < 45) {
      hitSucceeded = true;
      direAncient.current.health -= damageLevel;
      playDotaFX('blade_fury');
      hitIndicators.current.push({ x: direAncient.current.x, y: direAncient.current.y, text: `-${damageLevel}`, color: '#ea580c', alpha: 1 });

      if (direAncient.current.health <= 0) {
        setVictory(true);
        playDotaFX('victory');
      }
    }
  };

  // Skill Activator: Q Blade Fury
  const triggerBladeFury = () => {
    if (qCooldown > 0) return;
    setQCooldown(10); // 10s CD

    playDotaFX('blade_fury');

    // Spin animation and damage every creep in radius of 55
    creeps.current.forEach((c) => {
      const dist = Math.sqrt((c.x - playerX.current) ** 2 + (c.y - playerY.current) ** 2);
      if (dist < 60) {
        c.health -= 140; // massive magical damage
        hitIndicators.current.push({ x: c.x, y: c.y, text: '-140 Magic', color: '#38bdf8', alpha: 1 });

        if (c.health <= 0 && c.team === 'dire') {
          setGold(prev => prev + 45);
          playDotaFX('last_hit');
        }
      }
    });

    // Blade sparks
    for (let degree = 0; degree < 360; degree += 20) {
      const rad = degree * Math.PI / 180;
      particles.current.push({
        x: playerX.current,
        y: playerY.current,
        vx: Math.cos(rad) * 5,
        vy: Math.sin(rad) * 5,
        color: '#38bdf8',
        size: Math.random() * 3 + 2,
        alpha: 1
      });
    }
  };

  // Skill Activator: W Healing Ward
  const triggerHealingWard = () => {
    if (wCooldown > 0) return;
    setWCooldown(16); // 16s CD
    playDotaFX('healing_ward');

    activeHealingWard.current = {
      x: playerX.current,
      y: playerY.current,
      timeLeft: 350 // ~6 seconds lifespan
    };
  };

  // Skill Activator: R Omnislash! Juggernaut hops between all nearby Dire creeps slicing them
  const triggerOmnislash = () => {
    if (rCooldown > 0) return;
    
    // Check if there are any enemy dire targets nearby to slash onto
    const candidates = creeps.current.filter((c) => c.team === 'dire' && Math.sqrt((c.x - playerX.current) ** 2 + (c.y - playerY.current) ** 2) < 140);
    if (candidates.length === 0) {
      hitIndicators.current.push({ x: playerX.current, y: playerY.current - 15, text: 'НЕМАЄ ЦІЛЕЙ У РАДІУСІ!', color: '#ef4444', alpha: 1 });
      return;
    }

    setRCooldown(25); // 25s CD
    isOmnislashing.current = true;
    omnislashCount.current = 6; // 6 slashing hops!
  };

  // Juggernaut Omnislash active tick logic
  const tickOmnislashTimer = () => {
    const targetsList = creeps.current.filter((c) => c.team === 'dire');
    if (targetsList.length === 0 || omnislashCount.current <= 0) {
      isOmnislashing.current = false;
      return;
    }

    // Pick closest or random dire target
    const currentTargetIndex = Math.floor(Math.random() * targetsList.length);
    const target = targetsList[currentTargetIndex];

    // Jump teleport straight onto target
    playerX.current = target.x + (Math.random() - 0.5) * 8;
    playerY.current = target.y + (Math.random() - 0.5) * 8;
    
    // Slash deal!
    target.health -= 180;
    playDotaFX('omnislash');

    // Omnislash visual lines
    for (let c = 0; c < 8; c++) {
      particles.current.push({
        x: playerX.current,
        y: playerY.current,
        vx: (Math.random() - 0.5) * 7,
        vy: (Math.random() - 0.5) * 7,
        color: '#f97316',
        size: 3,
        alpha: 1
      });
    }

    hitIndicators.current.push({ x: target.x, y: target.y, text: 'OMNISLASH! -180', color: '#f97316', alpha: 1 });

    if (target.health <= 0) {
      setGold(prev => prev + 50);
      setKills(prev => prev + 1);
    }

    omnislashCount.current -= 1;
    if (omnislashCount.current <= 0) {
      isOmnislashing.current = false;
    }
  };

  // Cooldown timers and dynamic gameloops
  useEffect(() => {
    let cdTimer: any;
    if (gameStarted && !gameOver && !victory) {
      cdTimer = setInterval(() => {
        setQCooldown(prev => Math.max(0, prev - 1));
        setWCooldown(prev => Math.max(0, prev - 1));
        setRCooldown(prev => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(cdTimer);
  }, [gameStarted, gameOver, victory]);

  // Main canvas drawing & AI ticks
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const gameTick = (timestamp: number) => {
      // Draw Menu/Static UI state
      if (!gameStarted || gameOver || victory) {
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Radiant green vs Dire crimson light beams outline
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height);
        ctx.lineTo(canvas.width, 0);
        ctx.stroke();

        ctx.textAlign = 'center';
        
        if (!gameStarted) {
          ctx.font = 'bold 22px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#e11d48';
          ctx.fillText('DOTA 2: JUGGERNAUT ARENA', canvas.width / 2, canvas.height / 2 - 50);

          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('КЕРУВАННЯ: WASD / стрілки для бігу по карті', canvas.width / 2, canvas.height / 2 - 15);
          ctx.fillText('Клацніть ЛКМ по кріпах Dire для останнього удару (Last Hit!)', canvas.width / 2, canvas.height / 2 + 5);
          ctx.fillText('Кнопки Q, W, R активують розкрутку, хіл або Омніслеш!', canvas.width / 2, canvas.height / 2 + 25);
          ctx.fillText('Зруйнуйте Трон Dire (Транспортер праворуч вгорі) для Перемоги!', canvas.width / 2, canvas.height / 2 + 45);

          ctx.fillStyle = '#e11d48';
          ctx.font = 'bold 15px "Space Grotesk", sans-serif';
          ctx.fillText('Клікніть "Розпочати Дуель" нижче', canvas.width / 2, canvas.height / 2 + 85);
        } else if (victory) {
          ctx.font = 'bold 26px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#34d399';
          ctx.fillText('VICTORY / ПЕРЕМОГА!', canvas.width / 2, canvas.height / 2 - 30);
          
          ctx.font = '14px "JetBrains Mono", monospace';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(`Зафармлено золота: 🪙 ${gold}`, canvas.width / 2, canvas.height / 2);
          ctx.fillText(`Знищено диких кріпів: ⚔️ ${kills}`, canvas.width / 2, canvas.height / 2 + 20);

          ctx.fillStyle = '#a3e635';
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillText('Зіграйте знову, щоб спробувати інші комбінації закупу!', canvas.width / 2, canvas.height / 2 + 55);
        } else {
          ctx.font = 'bold 24px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#ef4444';
          ctx.fillText('DEFEAT / ВАШ ТРОН ЗРУЙНОВАНО', canvas.width / 2, canvas.height / 2 - 30);
          
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('Спробуйте придбати Aegis або Daedalus для кращих білдів', canvas.width / 2, canvas.height / 2 + 25);
        }

        animId = requestAnimationFrame(gameTick);
        return;
      }

      // --- Core Battle Mode Execution ---
      ctx.fillStyle = '#11151c'; // Lane muddy stone color
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Render diagonal Lane path outline
      ctx.fillStyle = '#141c28';
      ctx.beginPath();
      ctx.moveTo(0, 380);
      ctx.lineTo(80, 380);
      ctx.lineTo(380, 80);
      ctx.lineTo(380, 0);
      ctx.lineTo(300, 0);
      ctx.lineTo(0, 300);
      ctx.closePath();
      ctx.fill();

      // Radiant Base Camp representation (bottom-left)
      ctx.fillStyle = 'rgba(74, 222, 128, 0.1)';
      ctx.beginPath();
      ctx.arc(45, 335, 45, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#10b981'; // Green Radiant Tree / Ancient
      ctx.fillRect(radiantAncient.current.x - 15, radiantAncient.current.y - 15, 30, 30);
      ctx.font = 'bold 9px "JetBrains Mono", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('RADIANT', radiantAncient.current.x, radiantAncient.current.y - 20);
      ctx.fillText(`${radiantAncient.current.health}HP`, radiantAncient.current.x, radiantAncient.current.y + 4);

      // Dire Base Camp representation (top-right)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.1)';
      ctx.beginPath();
      ctx.arc(355, 75, 45, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ef4444'; // Red Dire Ancient Dark Crystal
      ctx.beginPath();
      ctx.moveTo(direAncient.current.x, direAncient.current.y - 20);
      ctx.lineTo(direAncient.current.x - 15, direAncient.current.y + 10);
      ctx.lineTo(direAncient.current.x + 15, direAncient.current.y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText('DIRE THRONE', direAncient.current.x, direAncient.current.y - 25);
      ctx.fillText(`${direAncient.current.health}HP`, direAncient.current.x, direAncient.current.y + 20);

      // Radiant Healing Ward coordinates ticker
      if (activeHealingWard.current) {
        activeHealingWard.current.timeLeft -= 1;
        
        ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.beginPath();
        ctx.arc(activeHealingWard.current.x, activeHealingWard.current.y, 45, 0, Math.PI * 2);
        ctx.fill();

        // Healing Pulse
        ctx.fillStyle = '#10b981';
        ctx.fillRect(activeHealingWard.current.x - 4, activeHealingWard.current.y - 4, 8, 8);

        // Slow healing of player when near ward
        const distToWard = Math.sqrt((playerX.current - activeHealingWard.current.x) ** 2 + (playerY.current - activeHealingWard.current.y) ** 2);
        if (distToWard < 45) {
          setHeroHp(prev => Math.min(maxHeroHp, prev + 1.2));
        }

        if (activeHealingWard.current.timeLeft <= 0) {
          activeHealingWard.current = null;
        }
      }

      // Tick active Omnislash hops sequentially
      if (isOmnislashing.current && timestamp % 140 < 16) {
        tickOmnislashTimer();
      }

      // WASD / Arrows tracking calculations for Juggernaut hero movement
      const heroSpeed = attackSpeedMultiplier * 2.5;
      if (!isOmnislashing.current) {
        if (keysPressed.current['ArrowLeft'] || keysPressed.current['a'] || keysPressed.current['Left']) {
          playerX.current = Math.max(10, playerX.current - heroSpeed);
        }
        if (keysPressed.current['ArrowRight'] || keysPressed.current['d'] || keysPressed.current['Right']) {
          playerX.current = Math.min(canvas.width - 10, playerX.current + heroSpeed);
        }
        if (keysPressed.current['ArrowUp'] || keysPressed.current['w'] || keysPressed.current['Up']) {
          playerY.current = Math.max(10, playerY.current - heroSpeed);
        }
        if (keysPressed.current['ArrowDown'] || keysPressed.current['s'] || keysPressed.current['Down']) {
          playerY.current = Math.min(canvas.height - 10, playerY.current + heroSpeed);
        }
      }

      // Spawning waves periodically
      if (timestamp - lastCreepWaveTime.current > 12000) {
        spawnCreepWave();
        lastCreepWaveTime.current = timestamp;
      }

      // Creep dynamic logic and AI clashes
      creeps.current.forEach((c) => {
        // Creeps navigate along the diagonal Lane corridor
        // Attack enemies
        let target: any = null;
        let shortestDist = 99999;

        if (c.team === 'radiant') {
          // target Dire creeps or ancient
          creeps.current.forEach((other) => {
            if (other.team === 'dire') {
              const capDist = Math.sqrt((c.x - other.x) ** 2 + (c.y - other.y) ** 2);
              if (capDist < shortestDist) {
                shortestDist = capDist;
                target = other;
              }
            }
          });

          // If no dire creeps, push Ancient
          if (!target) {
            target = direAncient.current;
            shortestDist = Math.sqrt((c.x - direAncient.current.x) ** 2 + (c.y - direAncient.current.y) ** 2);
          }
        } else {
          // target Radiant creeps or player hero or radiant ancient
          creeps.current.forEach((other) => {
            if (other.team === 'radiant') {
              const capDist = Math.sqrt((c.x - other.x) ** 2 + (c.y - other.y) ** 2);
              if (capDist < shortestDist) {
                shortestDist = capDist;
                target = other;
              }
            }
          });

          // Can also target the player if in close range!
          const distToPlayer = Math.sqrt((c.x - playerX.current) ** 2 + (c.y - playerY.current) ** 2);
          if (distToPlayer < shortestDist && distToPlayer < 90) {
            shortestDist = distToPlayer;
            target = { x: playerX.current, y: playerY.current, health: heroHp, isPlayer: true };
          }

          if (!target) {
            target = radiantAncient.current;
            shortestDist = Math.sqrt((c.x - radiantAncient.current.x) ** 2 + (c.y - radiantAncient.current.y) ** 2);
          }
        }

        if (target) {
          const dx = target.x - c.x;
          const dy = target.y - c.y;
          const distanceToTarget = Math.sqrt(dx * dx + dy * dy) || 1;

          if (distanceToTarget > 15) {
            // March towards
            c.x += (dx / distanceToTarget) * c.vx * 0.8;
            c.y += (dy / distanceToTarget) * c.vy * 0.8;
          } else {
            // Slashing clash!
            if (timestamp % 900 < 16) {
              if (target.isPlayer) {
                setHeroHp(prev => {
                  const check = prev - c.damage;
                  if (check <= 0) {
                    if (hasAegis) {
                      setHasAegis(false);
                      hitIndicators.current.push({ x: playerX.current, y: playerY.current, text: 'AEGIS REINCARNATION!', color: '#fbbf24', alpha: 1 });
                      return maxHeroHp; // revived!
                    } else {
                      setGameOver(true);
                      playDotaFX('death');
                    }
                  }
                  return check;
                });
                hitIndicators.current.push({ x: playerX.current, y: playerY.current, text: `-${c.damage}`, color: '#ef4444', alpha: 1 });
              } else {
                target.health -= c.damage;
                hitIndicators.current.push({ x: target.x, y: target.y, text: `-${c.damage}`, color: '#f8fafc', alpha: 1 });
              }
            }
          }
        }

        // Draw Creep circles
        ctx.fillStyle = c.team === 'radiant' ? '#10b981' : '#ef4444';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
        ctx.fill();

        // Creep HP bars
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(c.x - 8, c.y - 12, 16, 2);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(c.x - 8, c.y - 12, (c.health / c.maxHealth) * 16, 2);
      });

      // Filter creep corpses
      creeps.current = creeps.current.filter((c) => c.health > 0);

      // Direct attack from Dire creeps onto Radiant Ancient if they reach coordinates
      creeps.current.forEach((c) => {
        if (c.team === 'dire') {
          const distanceToMyAncient = Math.sqrt((c.x - radiantAncient.current.x) ** 2 + (c.y - radiantAncient.current.y) ** 2);
          if (distanceToMyAncient < 35) {
            if (timestamp % 1000 < 16) {
              radiantAncient.current.health = Math.max(0, radiantAncient.current.health - 25);
              if (radiantAncient.current.health <= 0) {
                setGameOver(true);
                playDotaFX('death');
              }
            }
          }
        }
      });

      // Render glowing active sparkles
      particles.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.04;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      ctx.globalAlpha = 1.0;
      particles.current = particles.current.filter(p => p.alpha > 0);

      // Render floating indicators (Gold / Crit / Magic damage tags)
      hitIndicators.current.forEach((it) => {
        it.y -= 0.6;
        it.alpha -= 0.015;
        ctx.fillStyle = it.color;
        ctx.globalAlpha = it.alpha;
        ctx.font = 'bold 9px "JetBrains Mono", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.text, it.x, it.y);
      });
      ctx.globalAlpha = 1.0;
      hitIndicators.current = hitIndicators.current.filter(it => it.alpha > 0);

      // Draw Juggernaut Hero circle
      ctx.fillStyle = '#f97316'; // Orange Juggernaut
      ctx.beginPath();
      ctx.arc(playerX.current, playerY.current, 11, 0, Math.PI * 2);
      ctx.fill();

      // Sword slash visual representation indicator
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(playerX.current, playerY.current);
      // Sword pointing angle
      const swordX = playerX.current + Math.cos(timestamp / 150) * 15;
      const swordY = playerY.current + Math.sin(timestamp / 150) * 15;
      ctx.lineTo(swordX, swordY);
      ctx.stroke();

      // Mask stripes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(playerX.current - 4, playerY.current - 4, 3, 2);
      ctx.fillRect(playerX.current + 1, playerY.current - 4, 3, 2);

      // Aegis gold shield halo if active
      if (hasAegis) {
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(playerX.current, playerY.current, 16, 0, Math.PI * 2);
        ctx.stroke();
      }

      animId = requestAnimationFrame(gameTick);
    };

    animId = requestAnimationFrame(gameTick);
    return () => cancelAnimationFrame(animId);
  }, [gameStarted, gameOver, victory, damageLevel, attackSpeedMultiplier, hasAegis, qCooldown, wCooldown, rCooldown]);

  const handleStartButton = () => {
    resetGame();
    setGameStarted(true);
    playDotaFX('victory');
  };

  // Click to purchase items in the Vapor Dota market shop
  const handleBuyItem = (itemType: 'boots' | 'daedalus' | 'aegis') => {
    if (itemType === 'boots') {
      if (gold < 400) return;
      setGold(prev => prev - 400);
      setAttackSpeedMultiplier(1.35); // Run speed upgrade
      playDotaFX('buy_item');
      hitIndicators.current.push({ x: playerX.current, y: playerY.current - 20, text: 'PHASE BOOTS ALIVE!', color: '#38bdf8', alpha: 1 });
    } else if (itemType === 'daedalus') {
      if (gold < 1550) return;
      setGold(prev => prev - 1550);
      setDamageLevel(prev => prev + 60); // Damage booster
      playDotaFX('buy_item');
      hitIndicators.current.push({ x: playerX.current, y: playerY.current - 20, text: 'DAEDALUS CRITS ON!', color: '#ef4444', alpha: 1 });
    } else if (itemType === 'aegis') {
      if (gold < 750) return;
      if (hasAegis) return;
      setGold(prev => prev - 750);
      setHasAegis(true); // Grant extra life
      playDotaFX('buy_item');
      hitIndicators.current.push({ x: playerX.current, y: playerY.current - 20, text: 'AEGIS ACTIVATED!', color: '#eab308', alpha: 1 });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-2xl w-full">
      
      {/* HUD score status */}
      <div className="flex justify-between items-center w-full max-w-md mb-2 bg-[#1b1212] px-3 py-1.5 rounded-lg border border-[#301c1c] font-mono text-xs text-rose-450 gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-[#e11d48]">GOLD:</span>
          <span className="text-yellow-400 font-extrabold text-sm font-mono">🪙 {gold}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-bold">HERO HP:</span>
          <span className="text-emerald-400 font-bold">{Math.round(heroHp)} / 650</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-bold">KILLS:</span>
          <span className="text-white font-bold">{kills}</span>
        </div>
      </div>

      {/* Viewport Frame canvas */}
      <div className="relative border-4 border-slate-800 rounded-lg overflow-hidden bg-black shadow-inner">
        
        <canvas 
          ref={canvasRef} 
          width={400} 
          height={380} 
          onMouseDown={handleAttackTarget}
          className="block cursor-crosshair max-w-full"
        />

        {/* Start button overlays */}
        {!gameStarted && (
          <div className="absolute inset-0 bg-[#070505]/92 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center">
            <span className="text-[10px] bg-red-500/15 text-red-400 font-bold border border-red-500/30 px-2 py-0.5 rounded uppercase tracking-wider mb-2 font-mono">
              ★ Dota 2 virtual Stream ★
            </span>
            <h3 className="text-xl font-black text-white mb-2 uppercase tracking-wide">Juggernaut Arena: Attack of the Dire</h3>
            <p className="text-xs text-slate-350 max-w-xs mb-4">
              Заробляйте золото на вбивствах кріпів, використовуйте комбо-здібності Juggernaut (Q-Blade Fury, R-Omnislash) і купуйте артефакти у лавці для знищення трону!
            </p>
            <button 
              onClick={handleStartButton}
              className="px-6 py-2.5 bg-rose-700 hover:bg-rose-600 text-white rounded-lg font-bold tracking-widest text-xs uppercase shadow-lg shadow-rose-950/45 transition-all transform hover:scale-105"
            >
              Розпочати Дуель
            </button>
          </div>
        )}

        {/* Overlay when base exploded */}
        {(gameOver || victory) && (
          <div className={`absolute inset-0 backdrop-blur-sm flex flex-col justify-center items-center p-4 text-center ${victory ? 'bg-emerald-950/90' : 'bg-red-950/90'}`}>
            <h3 className="text-2xl font-black text-white uppercase mb-3">
              {victory ? '🏆 ПЕРЕМОГА / VICTORY!' : '💀 ВАС ЗДОЛАНО / DEFEAT'}
            </h3>
            <p className="text-xs text-slate-200 max-w-xs mb-4">
              {victory 
                ? 'Ви блискуче розібралися з троном Dire за допомогою Juggernaut!' 
                : 'Ваш Radiant Ancient був зруйнований орками Dire. Спробуйте швидше хілитись через Healing Ward!'}
            </p>
            <button 
              onClick={handleStartButton}
              className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all ${victory ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950' : 'bg-rose-600 hover:bg-rose-500 text-white'}`}
            >
              Дуель Заново ⚔️
            </button>
          </div>
        )}
      </div>

      {/* SKILL COOLDOWN HOTKEYS */}
      <div className="flex gap-1 bg-slate-900 border border-slate-700 p-2 rounded-lg w-full max-w-md mt-2 justify-between">
        <div className="flex gap-1.5">
          <div className="flex flex-col items-center">
            <span className="text-[7px] text-slate-400 uppercase font-bold">Q Key</span>
            <button 
              disabled={qCooldown > 0} 
              onClick={triggerBladeFury} 
              className={`w-9 h-9 rounded text-xs font-black select-none uppercase tracking-tighter ${qCooldown > 0 ? 'bg-slate-800 text-slate-600' : 'bg-sky-600 text-white hover:bg-sky-500'}`}
            >
              {qCooldown > 0 ? `${qCooldown}s` : 'Whirl'}
            </button>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[7px] text-slate-400 uppercase font-bold">W Key</span>
            <button 
              disabled={wCooldown > 0} 
              onClick={triggerHealingWard} 
              className={`w-9 h-9 rounded text-xs font-black select-none uppercase tracking-tighter ${wCooldown > 0 ? 'bg-slate-800 text-slate-600' : 'bg-emerald-600 text-white hover:bg-emerald-500'}`}
            >
              {wCooldown > 0 ? `${wCooldown}s` : 'Heal'}
            </button>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[7px] text-slate-400 uppercase font-bold">R Key</span>
            <button 
              disabled={rCooldown > 0} 
              onClick={triggerOmnislash} 
              className={`w-9 h-9 rounded text-xs font-black select-none uppercase tracking-tighter ${rCooldown > 0 ? 'bg-slate-800 text-slate-600' : 'bg-amber-600 text-white hover:bg-amber-500'}`}
            >
              {rCooldown > 0 ? `${rCooldown}s` : 'Omni'}
            </button>
          </div>
        </div>

        {/* SHOP ARTIFACT TRADERS */}
        <div className="flex gap-1">
          <button 
            disabled={gold < 400} 
            onClick={() => handleBuyItem('boots')} 
            title="Чоботи Phase Boots (400 🪙): +35% атака та швидкість бігу"
            className="px-2 bg-slate-800 disabled:opacity-40 hover:bg-slate-700 text-amber-500 border border-amber-600/20 text-[9px] font-mono leading-none rounded transition"
          >
            Phase Boots
            <span className="block text-[8px] text-slate-400">400🪙</span>
          </button>
          <button 
            disabled={gold < 750 || hasAegis} 
            onClick={() => handleBuyItem('aegis')} 
            title="Щит безсмертя Aegis (750 🪙): Дає друге життя при відродженні!"
            className="px-2 bg-slate-800 disabled:opacity-40 hover:bg-slate-700 text-amber-500 border border-amber-600/20 text-[9px] font-mono leading-none rounded transition"
          >
            Aegis Shield
            <span className="block text-[8px] text-slate-400">750🪙</span>
          </button>
          <button 
            disabled={gold < 1550} 
            onClick={() => handleBuyItem('daedalus')} 
            title="Меч Daedalus (1550 🪙): Збільшує силу атаки в два рази (+60 dmg)"
            className="px-2 bg-slate-800 disabled:opacity-40 hover:bg-slate-700 text-amber-500 border border-amber-600/20 text-[9px] font-mono leading-none rounded transition"
          >
            Daedalus
            <span className="block text-[8px] text-slate-400">1550🪙</span>
          </button>
        </div>
      </div>

    </div>
  );
}
