
export const BOARD_WIDTH = 5;
export const MAX_BOARD_HEIGHT = 6;
export const INITIAL_BOARD_HEIGHT = 4;

export const WIN_LENGTH = 4;

// "File System" Simulation Keys
export const STORAGE_KEY_USERS = 'Users'; // The root "Folder" containing list of usernames
export const STORAGE_KEY_CURRENT_USER = 'vc4_current_user';

export const FS_PATH_USERS = 'Users/'; // Prefix for individual user data
export const FS_PATH_REPLAYS = 'Replays/'; // Global Replays folder

export const MAX_HISTORY_ITEMS = 20; // Keep last 20 games

// --- TETRIS CONSTANTS ---
export const TETRIS_COLS = 10;
export const TETRIS_ROWS = 20;

export const TETROMINOS = {
  I: { shape: [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]], color: 'bg-cyan-400' },
  J: { shape: [[1,0,0], [1,1,1], [0,0,0]], color: 'bg-blue-500' },
  L: { shape: [[0,0,1], [1,1,1], [0,0,0]], color: 'bg-orange-500' },
  O: { shape: [[1,1], [1,1]], color: 'bg-yellow-400' },
  S: { shape: [[0,1,1], [1,1,0], [0,0,0]], color: 'bg-green-500' },
  T: { shape: [[0,1,0], [1,1,1], [0,0,0]], color: 'bg-purple-500' },
  Z: { shape: [[1,1,0], [0,1,1], [0,0,0]], color: 'bg-red-500' },
};

export type TetrominoType = keyof typeof TETROMINOS;

// SRS Wall Kick Data (0: spawn, 1: R, 2: 180, 3: L)
// Format: [x, y] where +x is Right, +y is Up.
// Logic uses (y - dy) to apply kick, so positive y here means Move Up.
export const SRS_KICKS = {
    // J, L, S, T, Z Wall Kicks
    JLSTZ: {
        '0-1': [[0,0], [-1,0], [-1,1], [0,-2], [-1,-2]],
        '1-0': [[0,0], [1,0], [1,-1], [0,2], [1,2]],
        '1-2': [[0,0], [1,0], [1,-1], [0,2], [1,2]],
        '2-1': [[0,0], [-1,0], [-1,1], [0,-2], [-1,-2]],
        '2-3': [[0,0], [1,0], [1,1], [0,-2], [1,-2]],
        '3-2': [[0,0], [-1,0], [-1,-1], [0,2], [-1,2]],
        '3-0': [[0,0], [-1,0], [-1,-1], [0,2], [-1,2]],
        '0-3': [[0,0], [1,0], [1,1], [0,-2], [1,-2]],
    },
    // I Wall Kicks
    I: {
        '0-1': [[0,0], [-2,0], [1,0], [-2,-1], [1,2]],
        '1-0': [[0,0], [2,0], [-1,0], [2,1], [-1,-2]],
        '1-2': [[0,0], [-1,0], [2,0], [-1,2], [2,-1]],
        '2-1': [[0,0], [1,0], [-2,0], [1,-2], [-2,1]],
        '2-3': [[0,0], [2,0], [-1,0], [2,1], [-1,-2]],
        '3-2': [[0,0], [-2,0], [1,0], [-2,-1], [1,2]],
        '3-0': [[0,0], [1,0], [-2,0], [1,-2], [-2,1]],
        '0-3': [[0,0], [-1,0], [2,0], [-1,2], [2,-1]],
    }
};
