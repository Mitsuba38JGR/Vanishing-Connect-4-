
export type Player = 'O' | 'X';
export type CellType = Player | 'T'; // T for Triangle
export type CellValue = CellType | null;

export type BoardState = CellValue[][]; // [row][col], row 0 is bottom

export interface Coordinate {
  row: number;
  col: number;
}

export interface MoveLog {
  player: Player;
  col: number;
  row: number;
  timestamp: number;
}

// --- TETRIS TYPES ---
export type TetrisMode = 'BATTLE_CPU' | 'BATTLE_ONLINE' | 'TIME_ATTACK_40' | 'SCORE_ATTACK_3MIN';

export interface BattleConfig {
    playerTeam: number; // 0 is player
    opponents: { id: string; team: number; difficulty: number }[]; // difficulty 1-10
}

export interface TetrisAction {
    time: number; // ms relative to start
    type: 'L' | 'R' | 'D' | 'ROT' | 'HARD' | 'HOLD'; // Actions
}

export interface TetrisReplayData {
    seed: number;
    actions: TetrisAction[];
    mode: TetrisMode;
    battleConfig?: BattleConfig;
}

export interface MatchRecord {
  id: string; // Internal UUID
  replayId: string; // 10-digit shareable ID
  date: string; // ISO string
  gameType: 'CONNECT4' | 'TETRIS'; // Discriminate game type
  
  // Shared / Generic
  winner: string; // 'O', 'X', 'Draw' OR 'Win', 'Loss' for Tetris
  opponentName: string; // 'CPU', 'Room', or Mode Name

  // Connect 4 Specific
  userRole?: Player; 
  scoreO?: number;
  scoreX?: number;
  moves?: MoveLog[];

  // Tetris Specific
  tetrisScore?: number;
  tetrisLines?: number;
  tetrisDuration?: number; // seconds
  tetrisReplay?: TetrisReplayData;
}

export interface User {
  id: string; // username
  password: string; 
  history: MatchRecord[];
}

export interface GameStats {
  scoreO: number;
  scoreX: number;
  matchEventCount: number; // Global counter for Odd/Even logic
  currentHeight: number; // 4, 5, or 6
}

export type AppView = 'AUTH' | 'HOME' | 'LOBBY' | 'GAME' | 'REPLAY' | 'HISTORY' | 'TETRIS_MENU' | 'TETRIS_GAME' | 'USER_MANAGER';
export type GameMode = 'CPU' | 'PVP_LOCAL' | 'PVP_ONLINE';
