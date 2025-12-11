
import React, { useState, useEffect, useCallback, useRef } from 'react';
import AuthForm from './components/AuthForm';
import GameBoard from './components/GameBoard';
import Home from './components/Home';
import Lobby from './components/Lobby';
import HistoryList from './components/HistoryList';
import TetrisMenu from './components/TetrisMenu';
import TetrisGame from './components/TetrisGame';
import UserManager from './components/UserManager';
import { User, GameStats, BoardState, Player, AppView, GameMode, MatchRecord, MoveLog, TetrisMode, BattleConfig, TetrisReplayData } from './types';
import { 
    createEmptyBoard, 
    getDropRow, 
    isValidMove, 
    findMatches, 
    processMatchEffect, 
    countEmptyCells,
    getCpuMove
} from './services/gameLogic';
import { 
    INITIAL_BOARD_HEIGHT, 
    MAX_BOARD_HEIGHT, 
    STORAGE_KEY_CURRENT_USER, 
    FS_PATH_USERS,
    FS_PATH_REPLAYS,
    MAX_HISTORY_ITEMS
} from './constants';
import { RefreshCw, LogOut, ChevronUp, AlertTriangle, Trophy, Home as HomeIcon, SkipForward, User as UserIcon, Cpu, Users, Gamepad2 } from 'lucide-react';

const App: React.FC = () => {
  // --- Global State ---
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<AppView>('AUTH');
  
  // --- Game Config State ---
  const [gameMode, setGameMode] = useState<GameMode>('CPU');
  const [opponentName, setOpponentName] = useState<string>('CPU');
  const [userRole, setUserRole] = useState<Player>('O'); 
  const [isReplayMode, setIsReplayMode] = useState(false);
  const [replayMoves, setReplayMoves] = useState<MoveLog[]>([]);
  const [replayIndex, setReplayIndex] = useState(0);

  // --- Tetris State ---
  const [tetrisMode, setTetrisMode] = useState<TetrisMode>('TIME_ATTACK_40');
  const [tetrisBattleConfig, setTetrisBattleConfig] = useState<BattleConfig | undefined>(undefined);
  const [tetrisReplayData, setTetrisReplayData] = useState<TetrisReplayData | undefined>(undefined);

  // --- Game Session State (Connect 4) ---
  const [board, setBoard] = useState<BoardState>(createEmptyBoard());
  const [currentPlayer, setCurrentPlayer] = useState<Player>('O'); 
  const [stats, setStats] = useState<GameStats>({
    scoreO: 0,
    scoreX: 0,
    matchEventCount: 0,
    currentHeight: INITIAL_BOARD_HEIGHT
  });
  const [gameOver, setGameOver] = useState(false);
  const [lastMove, setLastMove] = useState<{row: number, col: number} | null>(null);
  const [message, setMessage] = useState<string>('');
  const [cpuThinking, setCpuThinking] = useState(false);
  const [moveHistory, setMoveHistory] = useState<MoveLog[]>([]);

  // --- Persistence Refs ---
  const isLoadedRef = useRef(false);

  useEffect(() => {
    const savedUserPath = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
    if (savedUserPath) {
        const userDataStr = localStorage.getItem(savedUserPath);
        if (userDataStr) {
            setUser(JSON.parse(userDataStr));
            setView('HOME');
        } else {
            setView('AUTH');
        }
    } else {
        setView('AUTH');
    }
    isLoadedRef.current = true;
  }, []);

  const saveUserData = (updatedUser: User) => {
      setUser(updatedUser);
      if (updatedUser && updatedUser.id) {
        localStorage.setItem(`${FS_PATH_USERS}${updatedUser.id}`, JSON.stringify(updatedUser));
      }
  };

  const loadReplayById = (id: string) => {
      const replayDataStr = localStorage.getItem(`${FS_PATH_REPLAYS}${id}`);
      if (replayDataStr) {
          try {
              const replay: MatchRecord = JSON.parse(replayDataStr);
              if (replay.gameType === 'TETRIS' && replay.tetrisReplay) {
                  // Load Tetris Replay
                  setTetrisReplayData(replay.tetrisReplay);
                  setTetrisMode(replay.tetrisReplay.mode);
                  setTetrisBattleConfig(replay.tetrisReplay.battleConfig);
                  setView('TETRIS_GAME');
              } else {
                  // Load Connect 4 Replay
                  startGame('CPU', replay.opponentName, replay); 
              }
          } catch (e) {
              alert("Corrupt replay data.");
          }
      } else {
          alert("Replay ID not found.");
      }
  };

  // --- Connect 4 Start ---
  const startGame = useCallback((mode: GameMode, oppName: string = 'CPU', replayData?: MatchRecord) => {
    setBoard(createEmptyBoard());
    setStats({ scoreO: 0, scoreX: 0, matchEventCount: 0, currentHeight: INITIAL_BOARD_HEIGHT });
    setGameOver(false);
    setLastMove(null);
    setCurrentPlayer('O');
    setMoveHistory([]);
    setGameMode(mode);
    setOpponentName(oppName);

    if (replayData) {
        setIsReplayMode(true);
        setReplayMoves(replayData.moves || []);
        setReplayIndex(0);
        setUserRole(replayData.userRole || 'O');
        setView('REPLAY');
        setMessage("Replay Mode");
    } else {
        setIsReplayMode(false);
        setReplayMoves([]);
        
        if (mode === 'PVP_LOCAL') {
            setUserRole('O'); // Default anchor, though both play
            setMessage("Local PvP: Player 1 (O) Start!");
            setView('GAME');
        } else {
            const myRole = Math.random() > 0.5 ? 'O' : 'X';
            setUserRole(myRole);
            setMessage(`Game Start! You are ${myRole}. O moves first.`);
            setView('GAME');
        }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY_CURRENT_USER);
    setUser(null);
    setView('AUTH');
  };

  // --- Tetris Logic ---
  const startTetris = (mode: TetrisMode, config?: BattleConfig) => {
      setTetrisMode(mode);
      setTetrisBattleConfig(config);
      setTetrisReplayData(undefined); // Clear replay
      setView('TETRIS_GAME');
  };

  const handleTetrisGameOver = (result: { score: number, lines: number, time: number, win: boolean }, replayData: TetrisReplayData) => {
      if (user) {
          const replayId = Math.floor(1000000000 + Math.random() * 9000000000).toString();
          
          const record: MatchRecord = {
              id: crypto.randomUUID(),
              replayId: replayId,
              date: new Date().toISOString(),
              gameType: 'TETRIS',
              winner: result.win ? 'Win' : 'Loss',
              opponentName: replayData.mode,
              tetrisScore: result.score,
              tetrisLines: result.lines,
              tetrisDuration: result.time,
              tetrisReplay: replayData
          };

          try {
              localStorage.setItem(`${FS_PATH_REPLAYS}${replayId}`, JSON.stringify(record));
          } catch(e) { console.error("Quota exceeded for replay"); }

          const updatedHistory = [...(user.history || []), record];
          if (updatedHistory.length > MAX_HISTORY_ITEMS) updatedHistory.shift();
          saveUserData({ ...user, history: updatedHistory });
      }
  };

  // --- Connect 4 Logic ---
  const handleColumnClick = useCallback(async (col: number) => {
    if (gameOver || cpuThinking || isReplayMode) return;
    
    if (!isValidMove(board, col, stats.currentHeight)) {
        if (!isReplayMode) setMessage("Invalid Move!");
        return;
    }

    const row = getDropRow(board, col, stats.currentHeight);
    
    let newBoard = board.map(r => [...r]);
    newBoard[row][col] = currentPlayer;
    const newLastMove = { row, col };
    
    const moveEntry: MoveLog = {
        player: currentPlayer,
        col,
        row,
        timestamp: Date.now()
    };
    const newMoveHistory = [...moveHistory, moveEntry];

    const matches = findMatches(newBoard, currentPlayer);
    let newStats = { ...stats };
    let effectMessage = '';

    if (matches.length > 0) {
        newStats.matchEventCount += 1;
        if (currentPlayer === 'O') newStats.scoreO += 1;
        else newStats.scoreX += 1;

        const isOdd = newStats.matchEventCount % 2 !== 0;
        
        if (isOdd) {
            effectMessage = `Odd Match #${newStats.matchEventCount}! Became △.`;
            newBoard = processMatchEffect(newBoard, matches, true);
        } else {
            effectMessage = `Even Match #${newStats.matchEventCount}! Destroyed.`;
            newBoard = processMatchEffect(newBoard, matches, false);
        }
    }

    const emptyCells = countEmptyCells(newBoard, newStats.currentHeight);
    if (emptyCells === 0) {
         // Apply Bonus REGARDLESS of score equality
         if (currentPlayer === 'O') newStats.scoreO += 1;
         else newStats.scoreX += 1;
         effectMessage += (effectMessage ? " " : "") + "Last Cell Bonus (+1)!";
    }

    const isTied = newStats.scoreO === newStats.scoreX;
    let expanded = false;
    if (isTied && emptyCells <= 2 && newStats.currentHeight < MAX_BOARD_HEIGHT) {
        newStats.currentHeight += 1;
        expanded = true;
        effectMessage += (effectMessage ? " " : "") + "Field Expanded!";
    }

    setBoard(newBoard);
    setStats(newStats);
    setLastMove(newLastMove);
    setMoveHistory(newMoveHistory); 

    if (emptyCells === 0 && !expanded) {
        setGameOver(true);
        const winner = newStats.scoreO > newStats.scoreX ? 'O' : (newStats.scoreX > newStats.scoreO ? 'X' : 'Draw');
        const endMsg = `Game Over! Winner: ${winner}.`;
        setMessage(endMsg);
        
        // Save Replay only if logged in and not replaying
        if (user && !isReplayMode) {
            const replayId = Math.floor(1000000000 + Math.random() * 9000000000).toString();
            
            const record: MatchRecord = {
                id: crypto.randomUUID(),
                replayId: replayId,
                date: new Date().toISOString(),
                gameType: 'CONNECT4',
                opponentName: gameMode === 'PVP_LOCAL' ? 'Local PvP' : opponentName,
                winner,
                userRole: gameMode === 'PVP_LOCAL' ? 'O' : userRole, // default O for local
                scoreO: newStats.scoreO,
                scoreX: newStats.scoreX,
                moves: newMoveHistory
            };

            try {
                localStorage.setItem(`${FS_PATH_REPLAYS}${replayId}`, JSON.stringify(record));
            } catch(e) { console.error("Quota exceeded for replay"); }

            const updatedHistory = [...(user.history || []), record];
            if (updatedHistory.length > MAX_HISTORY_ITEMS) updatedHistory.shift(); 
            saveUserData({ ...user, history: updatedHistory });
        }
        return;
    }

    setMessage(effectMessage || `${currentPlayer === 'O' ? 'X' : 'O'}'s Turn`);
    setCurrentPlayer(prev => prev === 'O' ? 'X' : 'O');

  }, [board, currentPlayer, stats, gameOver, cpuThinking, isReplayMode, moveHistory, user, opponentName, userRole, gameMode]);


  useEffect(() => {
    if (gameMode === 'CPU' && !gameOver && !isReplayMode && view === 'GAME') {
        if (currentPlayer !== userRole) {
            setCpuThinking(true);
            const timer = setTimeout(() => {
                const cpuCol = getCpuMove(board, stats.currentHeight);
                if (cpuCol !== -1) {
                    handleColumnClick(cpuCol);
                } else {
                    setGameOver(true); 
                }
                setCpuThinking(false);
            }, 300); // 300ms delay for snappy CPU
            return () => clearTimeout(timer);
        }
    }
  }, [gameMode, currentPlayer, userRole, gameOver, isReplayMode, board, stats.currentHeight, handleColumnClick, view]);

  useEffect(() => {
      if (isReplayMode && view === 'REPLAY' && !gameOver) {
          if (replayIndex < replayMoves.length) {
              const timer = setTimeout(() => {
                  const move = replayMoves[replayIndex];
                  
                  const col = move.col;
                  const row = getDropRow(board, col, stats.currentHeight);
                  let newBoard = board.map(r => [...r]);
                  newBoard[row][col] = move.player;
                  const newLastMove = { row, col };
                  
                  const matches = findMatches(newBoard, move.player);
                  let newStats = { ...stats };
                  
                  if (matches.length > 0) {
                    newStats.matchEventCount += 1;
                    if (move.player === 'O') newStats.scoreO += 1;
                    else newStats.scoreX += 1;
                    const isOdd = newStats.matchEventCount % 2 !== 0;
                    newBoard = processMatchEffect(newBoard, matches, isOdd);
                  }
                  
                  const emptyCells = countEmptyCells(newBoard, newStats.currentHeight);
                  // Apply Bonus REGARDLESS of score equality
                  if (emptyCells === 0) {
                     if (move.player === 'O') newStats.scoreO += 1;
                     else newStats.scoreX += 1;
                  }

                  const isTied = newStats.scoreO === newStats.scoreX;
                  if (isTied && emptyCells <= 2 && newStats.currentHeight < MAX_BOARD_HEIGHT) {
                      newStats.currentHeight += 1;
                  }

                  setBoard(newBoard);
                  setStats(newStats);
                  setLastMove(newLastMove);
                  setReplayIndex(prev => prev + 1);
                  setCurrentPlayer(move.player === 'O' ? 'X' : 'O');
                  
                  if (replayIndex === replayMoves.length - 1) {
                      setGameOver(true);
                      setMessage("Replay Finished.");
                  }

              }, 800); 
              return () => clearTimeout(timer);
          }
      }
  }, [isReplayMode, view, gameOver, replayIndex, replayMoves, board, stats]);


  if (view === 'AUTH') {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-slate-900">
            <AuthForm 
                onLogin={(u) => { setUser(u); setView('HOME'); }} 
                onPlayAsGuest={() => { setUser(null); setView('HOME'); }}
                onOpenUserManager={() => setView('USER_MANAGER')}
            />
        </div>
      );
  }

  if (view === 'USER_MANAGER') {
      return (
        <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4">
            <UserManager onBack={() => setView('AUTH')} />
        </div>
      );
  }

  if (view === 'HOME') {
      return (
          <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
              <Home 
                user={user}
                onPlayCpu={() => startGame('CPU', 'CPU')}
                onPlayLocal={() => startGame('PVP_LOCAL', 'Local Friend')}
                onPlayOnline={() => setView('LOBBY')}
                onViewHistory={() => setView('HISTORY')}
                onWatchReplay={loadReplayById}
                onPlayTetris={() => setView('TETRIS_MENU')}
                onLogout={handleLogout}
              />
          </div>
      );
  }

  if (view === 'TETRIS_MENU') {
      return (
          <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4">
            <TetrisMenu onBack={() => setView('HOME')} onStart={startTetris} />
          </div>
      );
  }

  if (view === 'TETRIS_GAME') {
      return (
          <TetrisGame 
            mode={tetrisMode} 
            battleConfig={tetrisBattleConfig} 
            onBack={() => setView('TETRIS_MENU')}
            onGameOver={handleTetrisGameOver}
            replayData={tetrisReplayData}
          />
      );
  }

  if (view === 'LOBBY') {
      return (
          <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4">
              <Lobby 
                onBack={() => setView('HOME')}
                onJoin={(room, port) => {
                    startGame('PVP_ONLINE', `${room} (:${port})`);
                }}
              />
          </div>
      );
  }

  if (view === 'HISTORY') {
      return (
          <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col p-4">
              {user && (
                <HistoryList 
                    user={user} 
                    onBack={() => setView('HOME')}
                    onReplay={(match) => {
                        if (match.gameType === 'TETRIS' && match.tetrisReplay) {
                            setTetrisReplayData(match.tetrisReplay);
                            setTetrisMode(match.tetrisReplay.mode);
                            setTetrisBattleConfig(match.tetrisReplay.battleConfig);
                            setView('TETRIS_GAME');
                        } else {
                            startGame('CPU', match.opponentName, match);
                        }
                    }}
                />
              )}
          </div>
      );
  }

  // --- CONNECT 4 RENDER ---
  const winner = stats.scoreO > stats.scoreX ? 'O' : (stats.scoreX > stats.scoreO ? 'X' : 'Draw');
  
  // Dynamic Label Helpers
  const getPlayerLabel = (role: Player) => {
      if (gameMode === 'PVP_LOCAL') {
          return role === 'O' ? 'Player 1' : 'Player 2';
      }
      if (isReplayMode) {
          return role === userRole ? 'REC P1' : 'REC P2';
      }
      // CPU or Online
      if (role === userRole) return 'YOU';
      return gameMode === 'CPU' ? 'CPU' : 'OPP';
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center py-8 px-4 font-sans">
      <div className="w-full max-w-2xl flex justify-between items-center mb-8 bg-slate-800 p-4 rounded-lg border border-slate-700 shadow-md">
        <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-rose-400 to-cyan-400">
                消し4目並べ
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-400">
                {isReplayMode ? (
                    <span className="flex items-center gap-1 text-amber-400"><SkipForward size={12}/> REPLAY MODE</span>
                ) : gameMode === 'PVP_LOCAL' ? (
                     <span className="flex items-center gap-1 text-emerald-400"><Gamepad2 size={12}/> LOCAL PVP</span>
                ) : (
                    <>
                        <UserIcon size={12}/> 
                        {user ? user.id : 'Guest'} 
                        <span className="mx-1">vs</span> 
                        {gameMode === 'CPU' ? <Cpu size={12}/> : <Users size={12}/>} 
                        {opponentName}
                    </>
                )}
            </div>
        </div>
        <div className="flex gap-3">
             <button 
                onClick={() => setView('HOME')} 
                className="p-2 bg-slate-700 hover:bg-slate-600 rounded-full transition-colors shadow-sm flex items-center gap-2 px-3"
                title="Back to Home"
            >
                <HomeIcon size={18} />
            </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        <div className="order-2 md:order-1 relative">
            <GameBoard 
                board={board} 
                activeHeight={stats.currentHeight} 
                onColumnClick={handleColumnClick}
                currentPlayer={currentPlayer}
                gameOver={gameOver}
                lastMove={lastMove}
            />
            <div className="mt-4 p-3 bg-slate-800 rounded border border-slate-700 text-center min-h-[3.5rem] flex items-center justify-center shadow-lg">
                <span className={`font-semibold transition-colors duration-300 ${gameOver ? 'text-amber-400' : 'text-slate-200'}`}>
                    {cpuThinking ? 'CPU is thinking...' : message}
                </span>
            </div>

            {gameOver && (
                <div className="absolute inset-0 top-0 h-[80%] z-50 flex items-center justify-center pointer-events-none">
                    <div className="bg-slate-900/95 backdrop-blur-md p-8 rounded-2xl border-2 border-amber-500/50 shadow-2xl flex flex-col items-center animate-bounce-in pointer-events-auto">
                        <Trophy size={48} className="text-amber-400 mb-4" />
                        <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-wider">
                            {winner === 'Draw' ? 'DRAW GAME' : `${winner} WINS!`}
                        </h2>
                        {isReplayMode ? (
                             <div className="text-lg text-slate-300 mb-6">Replay Finished</div>
                        ) : (
                            <div className="flex gap-8 text-xl font-bold mb-6">
                                <span className="text-rose-400">O: {stats.scoreO}</span>
                                <span className="text-cyan-400">X: {stats.scoreX}</span>
                            </div>
                        )}
                        <div className="flex gap-3">
                            {!isReplayMode && (
                                <button 
                                    onClick={() => startGame(gameMode, opponentName)}
                                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold py-2 px-6 rounded-full shadow-lg transform transition hover:scale-105"
                                >
                                    Rematch
                                </button>
                            )}
                            <button 
                                onClick={() => setView('HOME')}
                                className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-6 rounded-full shadow-lg transition-colors"
                            >
                                Home
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>

        <div className="order-1 md:order-2 w-full md:w-64 space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div className={`p-4 rounded-xl border-2 flex flex-col items-center transition-all duration-300 ${currentPlayer === 'O' ? 'bg-rose-900/20 border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.2)]' : 'bg-slate-800 border-slate-700'}`}>
                    <span className="text-rose-400 font-bold mb-1">Player O</span>
                    <span className="text-3xl font-black">{stats.scoreO}</span>
                    <span className="text-[10px] text-slate-500 mt-1">
                        {getPlayerLabel('O')}
                    </span>
                </div>
                <div className={`p-4 rounded-xl border-2 flex flex-col items-center transition-all duration-300 ${currentPlayer === 'X' ? 'bg-cyan-900/20 border-cyan-500 shadow-[0_0_15px_rgba(34,211,238,0.2)]' : 'bg-slate-800 border-slate-700'}`}>
                    <span className="text-cyan-400 font-bold mb-1">Player X</span>
                    <span className="text-3xl font-black">{stats.scoreX}</span>
                    <span className="text-[10px] text-slate-500 mt-1">
                        {getPlayerLabel('X')}
                    </span>
                </div>
            </div>

            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 space-y-3 shadow-md">
                <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Match Events</span>
                    <span className="font-mono text-lg">{stats.matchEventCount}</span>
                </div>
                <div className="text-xs text-slate-500 text-center border-t border-slate-700 pt-2">
                    Next Match Effect: <br/>
                    <strong className={`transition-colors duration-300 ${stats.matchEventCount % 2 === 0 ? "text-amber-400" : "text-purple-400"}`}>
                        {stats.matchEventCount % 2 === 0 ? "ODD (Become △)" : "EVEN (Destroy △)"}
                    </strong>
                </div>
            </div>
            
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-md">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-slate-400 flex items-center gap-1">
                        <ChevronUp size={14} /> Height
                    </span>
                    <span className="font-bold text-emerald-400">{stats.currentHeight} / {MAX_BOARD_HEIGHT}</span>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                    <div 
                        className="bg-emerald-500 h-full transition-all duration-500"
                        style={{ width: `${(stats.currentHeight / MAX_BOARD_HEIGHT) * 100}%` }}
                    ></div>
                </div>
            </div>

             <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-xs text-slate-400 space-y-2 shadow-md">
                <div className="flex items-center gap-2">
                    <AlertTriangle size={12} className="text-amber-400"/>
                    <span><strong>Odd Matches:</strong> Pieces become △.</span>
                </div>
                <div className="flex items-center gap-2">
                    <AlertTriangle size={12} className="text-red-400"/>
                    <span><strong>Even Matches:</strong> Destroy match.</span>
                </div>
             </div>
        </div>
      </div>
    </div>
  );
};

export default App;
