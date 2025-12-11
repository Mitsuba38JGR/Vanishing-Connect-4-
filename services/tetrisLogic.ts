
import { TETRIS_COLS, TETRIS_ROWS, TETROMINOS, TetrominoType, SRS_KICKS } from '../constants';

export type Grid = (string | null)[][];

export interface Piece {
  type: TetrominoType;
  shape: number[][];
  x: number;
  y: number;
  rotation: number; // 0, 1, 2, 3
}

// Linear Congruential Generator for deterministic replays
export class Random {
    private seed: number;
    constructor(seed: number) {
        this.seed = seed;
    }

    // Returns float between 0 and 1
    next(): number {
        this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
        return (this.seed >>> 0) / 4294967296;
    }

    // Helper for integer range
    nextInt(min: number, max: number): number {
        return Math.floor(this.next() * (max - min)) + min;
    }
}

export const createEmptyGrid = (): Grid => {
  return Array.from({ length: TETRIS_ROWS }, () => Array(TETRIS_COLS).fill(null));
};

// 7-Bag Randomizer Logic
export const getRandomTetromino = (rng: Random, bag: TetrominoType[]): Piece => {
  if (bag.length === 0) {
      // Refill bag
      const newBag: TetrominoType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
      
      // Fisher-Yates Shuffle using our seeded RNG
      for (let i = newBag.length - 1; i > 0; i--) {
          const j = rng.nextInt(0, i + 1);
          [newBag[i], newBag[j]] = [newBag[j], newBag[i]];
      }
      
      // Push shuffled items into the mutable bag reference
      newBag.forEach(t => bag.push(t));
  }

  // Pop from the bag
  const type = bag.pop() as TetrominoType;
  const shape = TETROMINOS[type].shape;
  
  // Center spawn based on shape width
  const x = Math.floor((TETRIS_COLS - shape[0].length) / 2);
  
  return {
    type,
    shape,
    x,
    y: 0, 
    rotation: 0,
  };
};

export const checkCollision = (grid: Grid, piece: Piece, offsetX = 0, offsetY = 0): boolean => {
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x] !== 0) {
        const newX = piece.x + x + offsetX;
        const newY = piece.y + y + offsetY;

        // Wall & Floor Check
        if (newX < 0 || newX >= TETRIS_COLS || newY >= TETRIS_ROWS) {
          return true;
        }

        // Occupied Cell Check
        if (newY >= 0 && grid[newY][newX] !== null) {
          return true;
        }
      }
    }
  }
  return false;
};

export const rotateMatrix = (matrix: number[][]): number[][] => {
  const N = matrix.length;
  const result = matrix.map((row, i) =>
    row.map((val, j) => matrix[N - 1 - j][i])
  );
  return result;
};

// Apply SRS
export const attemptRotation = (grid: Grid, piece: Piece, direction: 'CW' | 'CCW' = 'CW'): Piece | null => {
  // Basic Matrix Rotation
  let newShape = rotateMatrix(piece.shape); // CW by default
  
  if (direction === 'CCW') {
      // Rotate 3 times CW = 1 time CCW
      newShape = rotateMatrix(newShape);
      newShape = rotateMatrix(newShape);
  }

  const offset = direction === 'CW' ? 1 : 3;
  const newRotation = (piece.rotation + offset) % 4;
  
  const kickKey = `${piece.rotation}-${newRotation}` as keyof typeof SRS_KICKS.I; 

  let kicks = piece.type === 'I' ? SRS_KICKS.I[kickKey] : SRS_KICKS.JLSTZ[kickKey];
  if (piece.type === 'O') kicks = [[0,0]]; 

  if (!kicks) kicks = [[0,0]]; 

  for (const [dx, dy] of kicks) {
    const testPiece = {
      ...piece,
      shape: newShape,
      rotation: newRotation,
    };

    if (!checkCollision(grid, testPiece, dx, -dy)) {
       return {
           ...testPiece,
           x: piece.x + dx,
           y: piece.y - dy
       };
    }
  }

  return null; 
};

export const clearLines = (grid: Grid): { newGrid: Grid; linesCleared: number } => {
  let linesCleared = 0;
  const newGrid = grid.filter(row => {
    const isFull = row.every(cell => cell !== null);
    if (isFull) linesCleared++;
    return !isFull;
  });

  while (newGrid.length < TETRIS_ROWS) {
    newGrid.unshift(Array(TETRIS_COLS).fill(null));
  }

  return { newGrid, linesCleared };
};

export const mergePieceToGrid = (grid: Grid, piece: Piece): Grid => {
    const newGrid = grid.map(row => [...row]);
    piece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                const boardY = piece.y + y;
                const boardX = piece.x + x;
                if (boardY >= 0 && boardY < TETRIS_ROWS && boardX >= 0 && boardX < TETRIS_COLS) {
                    newGrid[boardY][boardX] = TETROMINOS[piece.type].color;
                }
            }
        });
    });
    return newGrid;
};

export const generateGarbageLines = (count: number, rng: Random): string[][] => {
    const garbage = [];
    for(let i=0; i<count; i++) {
        // Create a gray line with one random hole
        const line = Array(TETRIS_COLS).fill('bg-slate-600 border-slate-700'); 
        const hole = Math.floor(rng.next() * TETRIS_COLS);
        line[hole] = null;
        garbage.push(line);
    }
    return garbage;
};
