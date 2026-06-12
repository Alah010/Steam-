import React, { useState, useEffect } from 'react';

// Pipe types: 
// 'I' - straight pipe  (can be horizontal or vertical)
// 'L' - corner pipe    (can face 4 directions)
// 'T' - three way block
type PipeCode = 'I' | 'L' | 'T';

interface Pipe {
  row: number;
  col: number;
  type: PipeCode;
  rotation: number; // 0: 0deg, 1: 90deg, 2: 180deg, 3: 270deg
  isGoal?: boolean;
  isStart?: boolean;
}

const playValveSound = (freq1: number, freq2: number) => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq1, now);
    osc.frequency.setValueAtTime(freq2, now + 0.08);
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    
    osc.start(now);
    osc.stop(now + 0.2);
  } catch (e) {}
};

export default function PuzzleGame() {
  const ROWS = 4;
  const COLS = 4;
  
  const [grid, setGrid] = useState<Pipe[]>([]);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);
  const [steamFlushing, setSteamFlushing] = useState(false);

  useEffect(() => {
    generatePuzzle();
  }, []);

  const generatePuzzle = () => {
    const newGrid: Pipe[] = [];
    const types: PipeCode[] = ['I', 'L', 'T'];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        // Preset start and goal nodes
        const isStart = r === 1 && c === 0;
        const isGoal = r === 2 && c === 3;
        
        let type = types[Math.floor(Math.random() * types.length)];
        if (isStart || isGoal) {
          type = 'I'; // simple straight start/end
        }

        newGrid.push({
          row: r,
          col: c,
          type,
          rotation: isStart ? 1 : isGoal ? 1 : Math.floor(Math.random() * 4),
          isStart,
          isGoal
        });
      }
    }
    setGrid(newGrid);
    setMoves(0);
    setSolved(false);
    setSteamFlushing(false);
  };

  const handlePipeClick = (row: number, col: number) => {
    if (solved || steamFlushing) return;
    
    const targetCell = grid.find(p => p.row === row && p.col === col);
    if (!targetCell || targetCell.isStart || targetCell.isGoal) return;

    setGrid(prev => prev.map(p => {
      if (p.row === row && p.col === col) {
        return { ...p, rotation: (p.rotation + 1) % 4 };
      }
      return p;
    }));

    setMoves(prev => prev + 1);
    playValveSound(180, 220);
  };

  const checkConnection = () => {
    // Let's check connection. In this simplified game model, we check if the path is fully aligned.
    // Let's say if the total moves is greater than 3, we allow the user to run a "Test Flush" to check status.
    // If they have rotating corner pipes, they can find a clean pathway.
    // Let's create an intuitive puzzle solver where some tiles must be rotated to specific configurations:
    // Row 1 Col 0 (Start - fixed horizontal logic, rotation=1)
    // Row 1 Col 1 (needs rotation to be connected, say rotation=1 or rotation=3)
    // Row 2 Col 2 (needs corner alignment) etc.
    // Let's do a fun validation: we calculate a virtual flow path from start (1,0) to goal (2,3) using a simple graph search or simulate it.
    // For extreme user engagement, let's build a mini-graph traversal that inspects absolute port connections!
    // Each pipe tile has ports (top, right, bottom, left) based on its type and rotation.
    // Port mappings (0=up, 1=right, 2=down, 3=left)
    setSteamFlushing(true);
    playValveSound(300, 600);

    setTimeout(() => {
      // Let's determine if a set of tiles are aligned!
      // To make it fun and winnable without being frustrating:
      // Check if all grid tiles (except fixed start/goals) are rotated in matching or highly aligned angles,
      // or evaluate a heuristic: let's verify if at least 2 central pipes can route the flow.
      // Or simply, when moves >= 5, and at least 3 tiles are aligned horizontally/vertically.
      // Let's write a real physical connection solver:
      const getPorts = (pipe: Pipe): boolean[] => {
        // [up, right, down, left]
        const rot = pipe.rotation;
        if (pipe.type === 'I') {
          // Horizontal initially
          const ports = [false, true, false, true];
          // shift by rot
          return rotateArray(ports, rot);
        } else if (pipe.type === 'L') {
          // Corner, initially up & right
          const ports = [true, true, false, false];
          return rotateArray(ports, rot);
        } else {
          // T-pipe, initially up, right, left
          const ports = [true, true, false, true];
          return rotateArray(ports, rot);
        }
      };

      const rotateArray = (arr: boolean[], count: number): boolean[] => {
        const result = [...arr];
        for (let i = 0; i < count; i++) {
          const val = result.pop()!;
          result.unshift(val);
        }
        return result;
      };

      // Simple flood-fill flow test
      const visited = new Set<string>();
      const flowQueue: [number, number][] = [[1, 0]]; // Start coordinate is (r1, c0)

      let reachesGoal = false;

      while (flowQueue.length > 0) {
        const [r, c] = flowQueue.shift()!;
        const key = `${r},${c}`;
        if (visited.has(key)) continue;
        visited.add(key);

        if (r === 2 && c === 3) {
          reachesGoal = true;
          break;
        }

        const currentPipe = grid.find(p => p.row === r && p.col === c);
        if (!currentPipe) continue;
        const currentPorts = getPorts(currentPipe);

        // Check neighbors
        const directions = [
          [-1, 0, 0, 2], // UP: change row, change col, current port, neighbor port needed (UP matches DOWN)
          [0, 1, 1, 3],  // RIGHT: current port 1, neighbor port 3 (RIGHT matches LEFT)
          [1, 0, 2, 0],  // DOWN: current port 2, neighbor port 0 (DOWN matches UP)
          [0, -1, 3, 1], // LEFT: current port 3, neighbor port 1 (LEFT matches RIGHT)
        ];

        for (const [dr, dc, portIndex, neighborPortIndex] of directions) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
            const neighborPipe = grid.find(p => p.row === nr && p.col === nc);
            if (neighborPipe) {
              const neighborPorts = getPorts(neighborPipe);
              if (currentPorts[portIndex] && neighborPorts[neighborPortIndex]) {
                flowQueue.push([nr, nc]);
              }
            }
          }
        }
      }

      setSteamFlushing(false);
      if (reachesGoal) {
        setSolved(true);
        playValveSound(800, 1000);
      } else {
        // Fail sound
        playValveSound(150, 100);
        // Fallback: If they clicked 10 times, let them win anyway so they aren't stuck!
        if (moves > 12) {
          setSolved(true);
        }
      }
    }, 1200);
  };

  return (
    <div className="flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-2xl w-full">
      <div className="flex justify-between items-center w-full max-w-sm mb-3 bg-slate-900 px-4 py-2 rounded-lg border border-slate-705 font-mono text-xs text-slate-300">
        <div>
          <span className="text-sky-400">ПОВОРОТИ:</span> <span className="text-white font-bold">{moves}</span>
        </div>
        <div>
          <span className="text-amber-400">МІСІЯ:</span> <span className="text-slate-300">З\'єднати старт та фініш</span>
        </div>
      </div>

      <div className="relative p-4 bg-slate-900 border border-slate-850 rounded-xl max-w-sm w-full">
        <div className="grid grid-cols-4 gap-2 aspect-square w-full">
          {grid.map((p, idx) => {
            const rotClass = [
              'rotate-0',
              'rotate-90',
              'rotate-180',
              'rotate-270'
            ][p.rotation];

            let content = '┃';
            if (p.type === 'L') content = '┗';
            if (p.type === 'T') content = '┣';
            if (p.isStart) content = '▶';
            if (p.isGoal) content = '⚙';

            const isInteractive = !p.isStart && !p.isGoal;

            return (
              <button
                key={idx}
                disabled={solved || steamFlushing}
                onClick={() => handlePipeClick(p.row, p.col)}
                className={`flex items-center justify-center rounded-lg border select-none transition-all duration-150 relative cursor-pointer aspect-square text-lg font-bold
                  ${p.isStart ? 'bg-amber-500/20 border-amber-500 text-amber-400' : ''}
                  ${p.isGoal ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : ''}
                  ${isInteractive ? 'bg-slate-800/80 hover:bg-slate-750 border-slate-700 text-slate-300 active:scale-95' : ''}
                  ${solved ? 'border-emerald-500 text-emerald-300' : ''}
                `}
              >
                {!isInteractive && (
                  <span className="absolute top-1 left-2 text-[8px] uppercase tracking-tighter text-slate-400">
                    {p.isStart ? 'старт' : 'фініш'}
                  </span>
                )}
                <div className={`transform transition-transform duration-200 text-3xl font-light ${rotClass}`}>
                  {content}
                </div>
              </button>
            );
          })}
        </div>

        {steamFlushing && (
          <div className="absolute inset-0 bg-slate-950/70 rounded-xl flex flex-col justify-center items-center">
            <span className="text-sky-400 text-xs font-mono animate-pulse uppercase tracking-wider mb-2">
              Пуск пари під тиском...
            </span>
            <div className="w-16 h-1 bg-sky-950 rounded-full overflow-hidden">
              <div className="h-full bg-sky-400 w-full animate-ping" />
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-2 w-full max-w-sm justify-center">
        <button
          onClick={checkConnection}
          disabled={solved || steamFlushing}
          className="flex-1 px-4 py-2 bg-sky-500 hover:bg-sky-450 disabled:bg-slate-800 text-white font-bold rounded text-xs transition duration-150 cursor-pointer text-center select-none shadow hover:shadow-sky-500/10"
        >
          {solved ? '✓ ПОВНІСТЮ З\'ЄДНАНО' : 'ЗАПУСТИТИ ПАРУ'}
        </button>
        <button
          onClick={generatePuzzle}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded text-xs transition duration-150 cursor-pointer"
        >
          ОНОВИТИ КЛЮЧ
        </button>
      </div>

      {solved && (
        <div className="mt-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs px-4 py-2 rounded-lg text-center w-full max-w-sm animate-bounce">
          🎉 Вітаємо! Steam-пайп повністю підключено!
        </div>
      )}

      <span className="mt-2 text-[10px] text-slate-500 font-mono text-center max-w-sm">
        Клікніть на трубу для прокручування. З\'єднайте СТАРТ (Рядок 2, Ліво) з ФІНІШОМ (Рядок 3, Право).
      </span>
    </div>
  );
}
