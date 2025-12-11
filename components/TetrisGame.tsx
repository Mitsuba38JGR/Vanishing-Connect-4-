
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, RefreshCw, Trophy, AlertCircle, Timer, Skull, SkipForward, ArrowRightToLine } from 'lucide-react';
import { TETRIS_COLS, TETRIS_ROWS, TETROMINOS, TetrominoType } from '../constants';
import { TetrisMode, BattleConfig, TetrisAction, TetrisReplayData } from '../types';
import { 
    createEmptyGrid, 
    getRandomTetromino, 
    checkCollision, 
    mergePieceToGrid, 
    clearLines, 
    attemptRotation,
    generateGarbageLines,
    Piece, 
    Grid,
    Random
} from '../services/tetrisLogic';

interface Props {
  mode: TetrisMode;
  battleConfig?: BattleConfig;
  onBack: () => void;
  // Replay & History Props
  replayData?: TetrisReplayData; // If provided, game plays in replay mode
  onGameOver?: (stats: { score: number, lines: number, time: number, win: boolean }, replayData: TetrisReplayData) => void;
}

// Helper component to render mini tetromino previews
const MiniPiecePreview: React.FC<{ type: TetrominoType | null, size?: 'sm' | 'md' }> = ({ type, size = 'md' }) => {
    if (!type) return <div className={size === 'sm' ? "h-8 w-8" : "h-12 w-12"} />;

    const shape = TETROMINOS[type].shape;
    const color = TETROMINOS[type].color;
    const cellSize = size === 'sm' ? 'w-2 h-2' : 'w-3 h-3';
    const gap = size === 'sm' ? 'gap-px' : 'gap-0.5';

    // Calculate grid to center the piece
    return (
        <div className={`flex flex-col items-center justify-center p-1 bg-slate-900/50 rounded border border-slate-700 ${size === 'sm' ? 'w-10 h-10' : 'w-16 h-16'}`}>
            {shape.map((row, r) => (
                <div key={r} className={`flex ${gap}`}>
                    {row.map((val, c) => (
                        <div 
                            key={`${r}-${c}`} 
                            className={`${cellSize} ${val ? color : 'bg-transparent'} ${val ? 'border-[0.5px] border-black/20' : ''}`}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};

const TetrisGame: React.FC<Props> = ({ mode: initialMode, battleConfig: initialConfig, onBack, replayData, onGameOver }) => {
  // Config determined by props or replay data
  const mode = replayData ? replayData.mode : initialMode;
  const battleConfig = replayData ? replayData.battleConfig : initialConfig;
  
  // RNG Setup
  const seedRef = useRef<number>(replayData ? replayData.seed : Math.floor(Math.random() * 2147483647));
  const rngRef = useRef<Random>(new Random(seedRef.current));
  
  // Bag for 7-bag Randomizer
  const bagRef = useRef<TetrominoType[]>([]);

  // --- INITIALIZATION ---
  // Lazy init to ensure bag and queues are set up once
  const [initialState] = useState(() => {
      // 1. Generate First Piece
      const first = getRandomTetromino(rngRef.current, bagRef.current);
      // 2. Generate Next Queue (5 pieces)
      const queue: TetrominoType[] = [];
      for(let i=0; i<5; i++) {
          queue.push(getRandomTetromino(rngRef.current, bagRef.current).type);
      }
      return { active: first, queue };
  });

  // Game State
  const [grid, setGrid] = useState<Grid>(createEmptyGrid());
  const [activePiece, setActivePiece] = useState<Piece>(initialState.active);
  const [nextQueue, setNextQueue] = useState<TetrominoType[]>(initialState.queue);
  const [holdPiece, setHoldPiece] = useState<TetrominoType | null>(null);
  const [canHold, setCanHold] = useState(true);
  
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [win, setWin] = useState(false);

  // Replay Recording State
  const startTimeRef = useRef<number>(0); // Timestamp when game started (physics time)
  const actionLog = useRef<TetrisAction[]>([]);
  const replayIndexRef = useRef<number>(0);

  // Mode Specific State
  const [timeLeft, setTimeLeft] = useState(mode === 'SCORE_ATTACK_3MIN' ? 180 : 0); // Seconds
  const [elapsedTime, setElapsedTime] = useState(0);
  
  // Battle State
  const [garbageQueue, setGarbageQueue] = useState<number>(0);
  const [opponents, setOpponents] = useState<{ id: string, team: number, height: number, dead: boolean }[]>(
      battleConfig?.opponents.map(o => ({ ...o, height: 0, dead: false })) || []
  );

  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const dropCounterRef = useRef<number>(0);
  const gameRunningRef = useRef<number>(0); // Total elapsed physics time

  // Touch State Refs
  const touchStartRef = useRef<{ x: number, y: number, time: number } | null>(null);
  const touchRefRef = useRef<{ x: number, y: number }>({ x: 0, y: 0 }); // Reference point for step movement
  const gridRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef<HTMLDivElement>(null);

  // --- ENGINE HELPERS ---

  const recordAction = (type: TetrisAction['type']) => {
      if (replayData) return; // Don't record during replay
      actionLog.current.push({
          time: gameRunningRef.current,
          type
      });
  };

  const spawnNextPiece = (currentGrid: Grid) => {
      // Get next type from queue
      const nextType = nextQueue[0];
      
      // Update Queue: Remove first, add new random to end
      const newRandom = getRandomTetromino(rngRef.current, bagRef.current).type;
      setNextQueue(prev => [...prev.slice(1), newRandom]);

      // Create proper Piece object
      const shape = TETROMINOS[nextType].shape;
      const x = Math.floor((TETRIS_COLS - shape[0].length) / 2);
      const nextPiece: Piece = {
          type: nextType,
          shape: shape,
          x: x,
          y: 0,
          rotation: 0
      };

      if (checkCollision(currentGrid, nextPiece)) {
        finishGame(false, lines, score);
      } else {
        setActivePiece(nextPiece);
        setCanHold(true); // Reset hold ability on new spawn
      }
  };

  const performHold = () => {
      if (gameOver || !canHold) return;

      const currentType = activePiece.type;
      let nextPiece: Piece;

      if (holdPiece === null) {
          // First hold: Move active to hold, spawn next from queue
          setHoldPiece(currentType);
          
          // Must perform manual spawn logic here to maintain queue sync locally in this function scope 
          const nextType = nextQueue[0];
          const newRandom = getRandomTetromino(rngRef.current, bagRef.current).type;
          setNextQueue(prev => [...prev.slice(1), newRandom]);

          const shape = TETROMINOS[nextType].shape;
          const x = Math.floor((TETRIS_COLS - shape[0].length) / 2);
          nextPiece = { type: nextType, shape, x, y: 0, rotation: 0 };
      } else {
          // Swap logic
          const swappedType = holdPiece;
          setHoldPiece(currentType);
          
          const shape = TETROMINOS[swappedType].shape;
          const x = Math.floor((TETRIS_COLS - shape[0].length) / 2);
          nextPiece = { type: swappedType, shape, x, y: 0, rotation: 0 };
      }

      setActivePiece(nextPiece);
      setCanHold(false);
      
      // Reset drop timer
      dropCounterRef.current = 0;
  };

  const sendGarbage = (linesCleared: number) => {
      if (mode !== 'BATTLE_CPU' && mode !== 'BATTLE_ONLINE') return;
      
      let amount = 0;
      if (linesCleared === 2) amount = 1;
      if (linesCleared === 3) amount = 2;
      if (linesCleared === 4) amount = 4;

      if (amount > 0) {
          if (garbageQueue > 0) {
              const cancel = Math.min(garbageQueue, amount);
              setGarbageQueue(prev => prev - cancel);
              amount -= cancel;
          }

          if (amount > 0) {
              setOpponents(prev => {
                  const enemies = prev.map((o, idx) => ({ ...o, idx })).filter(o => o.team !== battleConfig?.playerTeam && !o.dead);
                  if (enemies.length === 0) return prev;
                  
                  // Use seeded RNG for target selection
                  const targetIdx = enemies[Math.floor(rngRef.current.next() * enemies.length)].idx;
                  const newOpponents = [...prev];
                  newOpponents[targetIdx].height = Math.min(20, newOpponents[targetIdx].height + amount);
                  return newOpponents;
              });
          }
      }
  };

  const receiveGarbage = (currentGrid: Grid) => {
      if (garbageQueue === 0) return currentGrid;
      
      const garbageLines = generateGarbageLines(garbageQueue, rngRef.current);
      const newGrid = currentGrid.slice(garbageQueue);
      for(let line of garbageLines) {
          newGrid.push(line);
      }
      
      setGarbageQueue(0); 
      return newGrid;
  };

  const movePiece = (dirX: number, dirY: number) => {
    if (gameOver) return false;
    if (!checkCollision(grid, activePiece, dirX, dirY)) {
        setActivePiece(prev => ({
            ...prev,
            x: prev.x + dirX,
            y: prev.y + dirY
        }));
        return true;
    }
    return false;
  };

  const hardDrop = () => {
    if (gameOver) return;
    let dropDist = 0;
    while (!checkCollision(grid, activePiece, 0, dropDist + 1)) {
        dropDist++;
    }
    const droppedPiece = { ...activePiece, y: activePiece.y + dropDist };
    lockPiece(droppedPiece);
  };

  const rotatePiece = (direction: 'CW' | 'CCW' = 'CW') => {
      if (gameOver) return;
      const rotated = attemptRotation(grid, activePiece, direction);
      if (rotated) {
          setActivePiece(rotated);
      }
  };

  const lockPiece = (piece: Piece) => {
    let newGrid = mergePieceToGrid(grid, piece);
    const { newGrid: clearedGrid, linesCleared } = clearLines(newGrid);
    
    // Scoring
    if (linesCleared > 0) {
        setScore(prev => prev + (linesCleared * 100 * level * (linesCleared === 4 ? 2 : 1)));
        setLines(prev => {
            const newTotal = prev + linesCleared;
            if (mode === 'TIME_ATTACK_40' && newTotal >= 40) {
                finishGame(true, prev + linesCleared, score + (linesCleared * 100 * level));
            }
            return newTotal;
        });
        
        if ((score + linesCleared * 100) > level * 500) {
            setLevel(prev => prev + 1);
        }

        sendGarbage(linesCleared);
    }

    if ((mode === 'BATTLE_CPU' || mode === 'BATTLE_ONLINE') && garbageQueue > 0 && linesCleared === 0) {
        newGrid = receiveGarbage(clearedGrid);
    } else {
        newGrid = clearedGrid;
    }

    setGrid(newGrid);

    // Spawn Next
    spawnNextPiece(newGrid);
  };

  const finishGame = (isWin: boolean, finalLines: number, finalScore: number) => {
      setGameOver(true);
      setWin(isWin);
      if (onGameOver && !replayData) {
          onGameOver(
              { score: finalScore, lines: finalLines, time: elapsedTime, win: isWin },
              {
                  seed: seedRef.current,
                  actions: actionLog.current,
                  mode: mode,
                  battleConfig: battleConfig
              }
          );
      }
  };

  // --- GAME LOOPS ---

  const update = useCallback((time: number) => {
    if (gameOver) return;
    
    // Init Last Time
    if (lastTimeRef.current === 0) lastTimeRef.current = time;

    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;
    gameRunningRef.current += deltaTime;
    
    // Replay Logic: Check if there are actions to replay
    if (replayData) {
        const actions = replayData.actions;
        while (replayIndexRef.current < actions.length) {
            const action = actions[replayIndexRef.current];
            if (action.time <= gameRunningRef.current) {
                // Execute Action
                switch(action.type) {
                    case 'L': movePiece(-1, 0); break;
                    case 'R': movePiece(1, 0); break;
                    case 'D': movePiece(0, 1); break;
                    case 'ROT': rotatePiece('CW'); break;
                    case 'HARD': hardDrop(); break;
                    case 'HOLD': performHold(); break;
                }
                replayIndexRef.current++;
            } else {
                break;
            }
        }
    }

    // Gravity Logic
    dropCounterRef.current += deltaTime;
    const dropInterval = Math.max(100, 1000 - (level - 1) * 100);

    if (dropCounterRef.current > dropInterval) {
        if (!checkCollision(grid, activePiece, 0, 1)) {
            setActivePiece(prev => ({ ...prev, y: prev.y + 1 }));
        } else {
            lockPiece(activePiece);
        }
        dropCounterRef.current = 0;
    }
    
    requestRef.current = requestAnimationFrame(update);
  }, [activePiece, grid, gameOver, level, garbageQueue, mode, replayData, nextQueue, holdPiece, canHold]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [update]);

  // Timer & Battle Simulation Loop
  useEffect(() => {
      if (gameOver) return;

      const timerInterval = setInterval(() => {
          if (mode === 'SCORE_ATTACK_3MIN') {
              setTimeLeft(prev => {
                  if (prev <= 1) {
                      finishGame(true, lines, score);
                      return 0;
                  }
                  return prev - 1;
              });
          } else {
              setElapsedTime(prev => prev + 1);
          }

          // Deterministic Opponent Simulation (Using seeded RNG)
          if ((mode === 'BATTLE_CPU' || mode === 'BATTLE_ONLINE') && opponents.length > 0) {
              setOpponents(prev => prev.map(opp => {
                  if (opp.dead) return opp;

                  let newHeight = opp.height;
                  const action = rngRef.current.next();
                  
                  if (action > 0.7) newHeight += 1; 
                  else if (action > 0.4 && newHeight > 0) newHeight -= 1; 

                  if (action < 0.1 && opp.team !== battleConfig?.playerTeam) {
                      setGarbageQueue(q => q + 1); 
                  }

                  if (newHeight >= 20) return { ...opp, height: 20, dead: true };
                  return { ...opp, height: newHeight };
              }));

              setOpponents(currentOpponents => {
                  const enemyTeamsAlive = currentOpponents.some(o => o.team !== battleConfig?.playerTeam && !o.dead);
                  if (!enemyTeamsAlive && !gameOver) {
                      finishGame(true, lines, score);
                  }
                  return currentOpponents;
              });
          }

      }, 1000);

      return () => clearInterval(timerInterval);
  }, [gameOver, mode, opponents, battleConfig, lines, score]);

  // Input Handling
  useEffect(() => {
    if (replayData) return; // Disable input during replay

    const handleKeyDown = (e: KeyboardEvent) => {
        if (gameOver) return;
        
        // Prevent default scrolling for arrows/space
        if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(e.code) > -1) {
            e.preventDefault();
        }

        switch(e.key.toLowerCase()) {
            case 'arrowleft': 
                if (movePiece(-1, 0)) recordAction('L'); 
                break;
            case 'arrowright': 
                if (movePiece(1, 0)) recordAction('R'); 
                break;
            case 'arrowdown': 
                if (movePiece(0, 1)) recordAction('D'); 
                break;
            case 'arrowup': 
                rotatePiece('CW'); 
                recordAction('ROT'); 
                break;
            case 'control':
                rotatePiece('CCW');
                recordAction('ROT');
                break;
            case ' ': 
                hardDrop(); 
                recordAction('HARD'); 
                break;
            case 'c':
                performHold();
                recordAction('HOLD');
                break;
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [grid, activePiece, gameOver, replayData, holdPiece, canHold, nextQueue]);

  // --- TOUCH HANDLERS ---
  const handleTouchStart = (e: React.TouchEvent) => {
      if (replayData || gameOver) return;
      const touch = e.touches[0];
      touchStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          time: Date.now()
      };
      touchRefRef.current = {
          x: touch.clientX,
          y: touch.clientY
      };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
      if (!touchStartRef.current || replayData || gameOver) return;
      
      // Prevent scrolling
      if (e.cancelable) e.preventDefault();

      const touch = e.touches[0];
      const dx = touch.clientX - touchRefRef.current.x;
      const dy = touch.clientY - touchRefRef.current.y;

      const MOVE_THRESHOLD = 25; // px for step movement
      const DROP_THRESHOLD = 25; // px for soft drop step

      // Horizontal Move
      if (Math.abs(dx) > MOVE_THRESHOLD) {
          const steps = Math.floor(Math.abs(dx) / MOVE_THRESHOLD);
          if (steps > 0) {
              const dir = dx > 0 ? 1 : -1;
              let moved = false;
              for(let i=0; i<steps; i++) {
                  if (movePiece(dir, 0)) {
                      recordAction(dir === 1 ? 'R' : 'L');
                      moved = true;
                  }
              }
              if (moved) {
                  touchRefRef.current.x += steps * MOVE_THRESHOLD * dir;
              } else {
                  // If blocked, update ref anyway to prevent building up huge delta
                  touchRefRef.current.x = touch.clientX; 
              }
          }
      }

      // Soft Drop (Down only)
      if (dy > DROP_THRESHOLD) {
          const steps = Math.floor(dy / DROP_THRESHOLD);
          if (steps > 0) {
              let moved = false;
              for(let i=0; i<steps; i++) {
                  if (movePiece(0, 1)) {
                      recordAction('D');
                      moved = true;
                  }
              }
              if (moved) {
                 touchRefRef.current.y += steps * DROP_THRESHOLD;
              } else {
                 touchRefRef.current.y = touch.clientY;
              }
          }
      }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
      if (!touchStartRef.current || replayData || gameOver) return;
      const touch = e.changedTouches[0];
      const startTime = touchStartRef.current.time;
      const startX = touchStartRef.current.x;
      const startY = touchStartRef.current.y;
      
      const totalDx = touch.clientX - startX;
      const totalDy = touch.clientY - startY;
      const timeDiff = Date.now() - startTime;

      // Reset
      touchStartRef.current = null;

      // 1. Hard Drop Detection (Swipe Up quickly)
      // Criteria: Short time, significant upward movement, not much horizontal
      if (timeDiff < 300 && totalDy < -50 && Math.abs(totalDx) < 50) {
          hardDrop();
          recordAction('HARD');
          return;
      }

      // 2. Tap Detection
      // Criteria: Very little movement
      if (Math.abs(totalDx) < 10 && Math.abs(totalDy) < 10 && timeDiff < 300) {
          // Identify Target
          const target = document.elementFromPoint(touch.clientX, touch.clientY);
          
          if (holdRef.current && holdRef.current.contains(target)) {
              performHold();
              recordAction('HOLD');
          } else if (gridRef.current && gridRef.current.contains(target)) {
              rotatePiece('CW'); // Tap inside field -> Right Rotate
              recordAction('ROT');
          } else {
              rotatePiece('CCW'); // Tap outside -> Left Rotate
              recordAction('ROT'); // Standard log doesn't distinguish dir, but okay for now
          }
      }
  };


  const renderGrid = () => {
    const displayGrid = grid.map(row => [...row]);
    
    if (!gameOver) {
        // Ghost Piece
        let ghostY = activePiece.y;
        while (!checkCollision(grid, activePiece, 0, ghostY - activePiece.y + 1)) {
            ghostY++;
        }
        
        // Render Ghost
        activePiece.shape.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    const boardY = ghostY + y;
                    const boardX = activePiece.x + x;
                    if (boardY >= 0 && boardY < TETRIS_ROWS && boardX >= 0 && boardX < TETRIS_COLS) {
                        displayGrid[boardY][boardX] = 'bg-slate-700/30 border-slate-600/50';
                    }
                }
            });
        });

        // Render Active Piece
        activePiece.shape.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    const boardY = activePiece.y + y;
                    const boardX = activePiece.x + x;
                    if (boardY >= 0 && boardY < TETRIS_ROWS && boardX >= 0 && boardX < TETRIS_COLS) {
                        displayGrid[boardY][boardX] = TETROMINOS[activePiece.type].color;
                    }
                }
            });
        });
    }

    return displayGrid.map((row, rowIndex) => (
        <div key={rowIndex} className="flex">
            {row.map((cell, colIndex) => (
                <div 
                    key={`${rowIndex}-${colIndex}`} 
                    className={`w-5 h-5 md:w-6 md:h-6 border border-slate-800/80 ${cell || 'bg-slate-900/50'}`}
                />
            ))}
        </div>
    ));
  };

  const formatTime = (seconds: number) => {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div 
        className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4 touch-none select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
    >
        {/* Header */}
        <div className="w-full max-w-4xl flex justify-between items-center mb-4 pointer-events-auto">
            <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-full transition-colors flex items-center gap-2 text-slate-400 hover:text-white z-50">
                <ArrowLeft size={20} /> Exit
            </button>
            <div className="flex gap-6 items-center">
                {replayData && (
                     <span className="flex items-center gap-1 text-amber-400 font-bold animate-pulse text-sm">
                        <SkipForward size={14}/> REPLAY
                     </span>
                )}
                <div className="flex flex-col items-center">
                    <span className="text-xs text-slate-500 uppercase">Mode</span>
                    <span className="font-bold text-purple-400">
                        {mode === 'TIME_ATTACK_40' ? '40 Lines' : 
                         mode === 'SCORE_ATTACK_3MIN' ? 'Score Attack' : 'Battle'}
                    </span>
                </div>
                <div className="flex flex-col items-center">
                    <span className="text-xs text-slate-500 uppercase">Time</span>
                    <span className="font-mono text-xl">
                        {mode === 'SCORE_ATTACK_3MIN' ? formatTime(timeLeft) : formatTime(elapsedTime)}
                    </span>
                </div>
            </div>
        </div>

        <div className="flex flex-col md:flex-row gap-8 items-start justify-center w-full pointer-events-none">
            
            {/* Left Column: Hold & Stats */}
            <div className="flex flex-col gap-4 w-32 order-2 md:order-1 pointer-events-auto">
                {/* Hold Box - Ref attached for touch targeting */}
                 <div ref={holdRef} className="bg-slate-800 p-3 rounded-xl border border-slate-700 flex flex-col items-center min-h-[100px] cursor-pointer hover:border-slate-500 transition-colors">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-2">Hold (Tap)</div>
                    <div className={!canHold ? 'opacity-50 grayscale' : ''}>
                        <MiniPiecePreview type={holdPiece} />
                    </div>
                </div>

                 <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-1">Score</div>
                    <div className="text-xl font-mono text-purple-400">{score}</div>
                </div>
                <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-1">Lines</div>
                    <div className="text-xl font-mono text-cyan-400">{lines} {mode === 'TIME_ATTACK_40' && '/ 40'}</div>
                </div>
                <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-1">Level</div>
                    <div className="text-xl font-mono text-pink-400">{level}</div>
                </div>
            </div>

            {/* Main Board - Ref attached for touch targeting */}
            <div className="relative order-1 md:order-2 pointer-events-auto" ref={gridRef}>
                <div className={`relative bg-slate-800 p-2 rounded-lg border-4 ${garbageQueue > 5 ? 'border-red-500/50 animate-pulse' : 'border-slate-700'} shadow-2xl`}>
                    {renderGrid()}
                    
                    {garbageQueue > 0 && (
                        <div className="absolute -left-4 bottom-2 w-2 bg-slate-700 rounded-full overflow-hidden h-[90%] flex flex-col justify-end">
                            <div 
                                className="bg-red-500 w-full transition-all duration-300" 
                                style={{ height: `${Math.min(100, (garbageQueue / 20) * 100)}%` }}
                            />
                        </div>
                    )}

                    {gameOver && (
                        <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center z-20">
                            {win ? (
                                <Trophy size={64} className="text-yellow-400 mb-2 animate-bounce" />
                            ) : (
                                <Skull size={64} className="text-slate-500 mb-2" />
                            )}
                            <h2 className="text-3xl font-black text-white mb-2 uppercase">
                                {win ? 'VICTORY' : 'GAME OVER'}
                            </h2>
                            <div className="text-center mb-6 text-slate-300">
                                <p>Score: {score}</p>
                            </div>
                            <button 
                                onClick={onBack}
                                className="bg-purple-600 hover:bg-purple-500 text-white font-bold py-2 px-6 rounded-full flex items-center gap-2 pointer-events-auto"
                            >
                                <RefreshCw size={20} /> Finish
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Right Column: Next & Opponents */}
            <div className="flex flex-col gap-4 w-32 md:w-32 order-3 pointer-events-auto">
                 {/* Next Queue */}
                 <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 flex flex-col items-center">
                    <div className="text-slate-400 text-xs uppercase font-bold mb-2 w-full text-center border-b border-slate-700 pb-1">Next</div>
                    <div className="flex flex-col gap-2">
                        {nextQueue.map((type, idx) => (
                            <div key={idx}>
                                <MiniPiecePreview type={type} size="sm" />
                            </div>
                        ))}
                    </div>
                </div>

                {(mode === 'BATTLE_CPU' || mode === 'BATTLE_ONLINE') && (
                    <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto w-full">
                        <h3 className="text-xs text-slate-500 uppercase font-bold mb-1 mt-2">Opponents</h3>
                        {opponents.map(opp => (
                            <div key={opp.id} className={`bg-slate-800 p-2 rounded border-2 ${opp.team === battleConfig?.playerTeam ? 'border-blue-500' : 'border-red-500'} relative`}>
                                <div className="flex justify-between text-[10px] text-slate-300 mb-1">
                                    <span className="truncate max-w-[50px]">{opp.id}</span>
                                    {opp.dead && <span className="text-red-500 font-bold">KO</span>}
                                </div>
                                <div className="h-16 bg-slate-900 w-full flex items-end relative overflow-hidden">
                                    {opp.dead ? (
                                        <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                                            <Skull size={16} className="text-slate-600"/>
                                        </div>
                                    ) : (
                                        <div 
                                            className="w-full bg-slate-600 transition-all duration-500"
                                            style={{ height: `${(opp.height / 20) * 100}%` }}
                                        />
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default TetrisGame;
