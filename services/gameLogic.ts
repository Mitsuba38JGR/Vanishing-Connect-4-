
import { BOARD_WIDTH, MAX_BOARD_HEIGHT, WIN_LENGTH } from '../constants';
import { BoardState, CellValue, Coordinate, Player } from '../types';

// Initialize an empty board
export const createEmptyBoard = (): BoardState => {
  return Array.from({ length: MAX_BOARD_HEIGHT }, () =>
    Array(BOARD_WIDTH).fill(null)
  );
};

// Check if a move is valid within the current active height
export const isValidMove = (board: BoardState, col: number, activeHeight: number): boolean => {
  if (col < 0 || col >= BOARD_WIDTH) return false;
  // Check if the top active cell is empty
  return board[activeHeight - 1][col] === null;
};

// Find the landing row for a piece dropped in a column
// Scans from the top of the active area downwards to find the first obstruction
export const getDropRow = (board: BoardState, col: number, activeHeight: number): number => {
  for (let r = activeHeight - 1; r >= 0; r--) {
    if (board[r][col] !== null) {
      // Land on top of the highest piece/obstacle
      return r + 1;
    }
  }
  // If no pieces found in the column (within active height), land on the bottom
  return 0;
};

// Find the landing row for a piece dropped in a column
// Scans from the top of the active area downwards to find the first obstruction
export const findMatches = (board: BoardState, player: Player): Coordinate[] => {
  const matchedCoords: Set<string> = new Set();
  const serialize = (r: number, c: number) => `${r},${c}`;

  // Helper to check a specific direction
  const checkDirection = (r: number, c: number, dr: number, dc: number) => {
    const currentType = board[r][c];
    if (currentType !== player) return;

    const line: Coordinate[] = [{ row: r, col: c }];
    
    // Check forward
    let i = 1;
    while (true) {
      const nr = r + dr * i;
      const nc = c + dc * i;
      if (nr < 0 || nr >= MAX_BOARD_HEIGHT || nc < 0 || nc >= BOARD_WIDTH) break;
      if (board[nr][nc] === player) {
        line.push({ row: nr, col: nc });
      } else {
        break;
      }
      i++;
    }

    if (line.length >= WIN_LENGTH) {
      line.forEach(coord => matchedCoords.add(serialize(coord.row, coord.col)));
    }
  };

  // Iterate entire board to find all lines of 4 for this player
  for (let r = 0; r < MAX_BOARD_HEIGHT; r++) {
    for (let c = 0; c < BOARD_WIDTH; c++) {
        // Horizontal
        checkDirection(r, c, 0, 1);
        // Vertical
        checkDirection(r, c, 1, 0);
        // Diagonal /
        checkDirection(r, c, 1, 1);
        // Diagonal \
        checkDirection(r, c, 1, -1);
    }
  }

  return Array.from(matchedCoords).map(s => {
    const [row, col] = s.split(',').map(Number);
    return { row, col };
  });
};

// Process Logic: Triangle conversion or Deletion
// NOTE: Gravity IS applied after deletion to ensure columns open up.
export const processMatchEffect = (
  board: BoardState,
  matchedCoords: Coordinate[],
  isOddMatchEvent: boolean
): BoardState => {
  const newBoard = board.map(row => [...row]);

  if (isOddMatchEvent) {
    // Odd: Turn into Triangles
    matchedCoords.forEach(({ row, col }) => {
      newBoard[row][col] = 'T';
    });
  } else {
    // Even: Delete matched pieces AND neighboring Triangles
    const toDelete = new Set<string>();
    
    matchedCoords.forEach(({ row, col }) => {
      // Mark self for deletion
      toDelete.add(`${row},${col}`);

      // Check neighbors (Up, Down, Left, Right)
      const neighbors = [
        { r: row + 1, c: col },
        { r: row - 1, c: col },
        { r: row, c: col + 1 },
        { r: row, c: col - 1 },
      ];

      neighbors.forEach(({ r, c }) => {
        if (
          r >= 0 && r < MAX_BOARD_HEIGHT &&
          c >= 0 && c < BOARD_WIDTH &&
          newBoard[r][c] === 'T'
        ) {
          toDelete.add(`${r},${c}`);
        }
      });
    });

    // Execute deletion
    toDelete.forEach(key => {
      const [r, c] = key.split(',').map(Number);
      newBoard[r][c] = null;
    });

    // Apply Gravity per column
    for (let c = 0; c < BOARD_WIDTH; c++) {
        const colPieces: CellValue[] = [];
        // Collect pieces from bottom to top
        for (let r = 0; r < MAX_BOARD_HEIGHT; r++) {
            if (newBoard[r][c] !== null) {
                colPieces.push(newBoard[r][c]);
            }
        }
        
        // Rebuild column from bottom up
        for (let r = 0; r < MAX_BOARD_HEIGHT; r++) {
            newBoard[r][c] = r < colPieces.length ? colPieces[r] : null;
        }
    }
  }

  return newBoard;
};

export const countEmptyCells = (board: BoardState, activeHeight: number): number => {
  let count = 0;
  for (let r = 0; r < activeHeight; r++) {
    for (let c = 0; c < BOARD_WIDTH; c++) {
      if (board[r][c] === null) count++;
    }
  }
  return count;
};

// Optimized CPU AI
export const getCpuMove = (board: BoardState, activeHeight: number): number => {
    // Determine valid moves first
    const validMoves: number[] = [];
    for(let c=0; c<BOARD_WIDTH; c++) {
        if(isValidMove(board, c, activeHeight)) validMoves.push(c);
    }
    
    if (validMoves.length === 0) return -1;

    // Prioritize center columns: [2, 1, 3, 0, 4] for 5-width board
    // This heuristic makes the CPU play stronger without deeper recursion
    validMoves.sort((a, b) => {
        const center = (BOARD_WIDTH - 1) / 2;
        return Math.abs(a - center) - Math.abs(b - center);
    });

    // 1. Check for immediate winning move
    for (const col of validMoves) {
        // Simple simulation without full board clone for every check if we can avoid it,
        // but finding matches requires state. We optimize by checking this FIRST
        // as it terminates early.
        const tempBoard = board.map(r => [...r]);
        const r = getDropRow(tempBoard, col, activeHeight);
        tempBoard[r][col] = 'X'; // CPU is X
        
        // We only need to check matches connected to the new piece, but 
        // reusing findMatches is safer for code consistency.
        const matches = findMatches(tempBoard, 'X');
        if (matches.length > 0) return col;
    }

    // 2. Check to block opponent win
    for (const col of validMoves) {
        const tempBoard = board.map(r => [...r]);
        const r = getDropRow(tempBoard, col, activeHeight);
        tempBoard[r][col] = 'O'; // Simulate opponent
        const matches = findMatches(tempBoard, 'O');
        if (matches.length > 0) return col;
    }

    // 3. Fallback: Pick the most central valid column (already sorted)
    // Add a tiny bit of randomness to not be completely deterministic if center is blocked
    // 80% chance to pick best available (center-most), 20% chance to pick random valid
    if (Math.random() > 0.2) {
        return validMoves[0]; 
    } else {
        return validMoves[Math.floor(Math.random() * validMoves.length)];
    }
}
