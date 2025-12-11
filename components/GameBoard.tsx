import React from 'react';
import { BoardState, CellValue } from '../types';
import { MAX_BOARD_HEIGHT, BOARD_WIDTH } from '../constants';
import { Circle, X, Triangle } from 'lucide-react';

interface Props {
  board: BoardState;
  activeHeight: number;
  onColumnClick: (col: number) => void;
  currentPlayer: 'O' | 'X';
  gameOver: boolean;
  lastMove: { row: number, col: number } | null;
}

const GameBoard: React.FC<Props> = ({ 
  board, 
  activeHeight, 
  onColumnClick, 
  currentPlayer, 
  gameOver,
  lastMove
}) => {
  
  const renderCell = (row: number, col: number) => {
    const cell = board[row][col];
    const isInactive = row >= activeHeight;
    const isLastMove = lastMove?.row === row && lastMove?.col === col;

    let content = null;
    if (cell === 'O') {
      content = <Circle className="w-10 h-10 text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]" strokeWidth={3} />;
    } else if (cell === 'X') {
      content = <X className="w-10 h-10 text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]" strokeWidth={3} />;
    } else if (cell === 'T') {
      content = <Triangle className="w-10 h-10 text-amber-300 opacity-60 drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]" strokeWidth={3} />;
    }

    return (
      <div 
        key={`${row}-${col}`}
        className={`
            h-14 w-14 sm:h-20 sm:w-20 rounded-full flex items-center justify-center transition-all duration-300 relative
            ${isInactive 
                ? 'bg-slate-800 border-2 border-slate-700 opacity-30 cursor-not-allowed' 
                : 'bg-slate-800 border-2 border-slate-600 shadow-inner'
            }
            ${cell !== null ? 'cell-enter' : ''}
            ${isLastMove ? 'ring-2 ring-white ring-opacity-50' : ''}
        `}
      >
        {content}
        {isInactive && <div className="absolute inset-0 bg-stripes opacity-10 rounded-full"></div>}
      </div>
    );
  };

  // Create columns for click handling, but render rows visually from top (max) to bottom (0)
  // Actually, standard HTML layout is top-to-bottom. Row MAX-1 is top. Row 0 is bottom.
  const rows = [];
  for (let r = MAX_BOARD_HEIGHT - 1; r >= 0; r--) {
    const cells = [];
    for (let c = 0; c < BOARD_WIDTH; c++) {
      cells.push(renderCell(r, c));
    }
    rows.push(
      <div key={r} className="flex gap-2">
        {cells}
      </div>
    );
  }

  return (
    <div className="relative">
        {/* Interaction Layer (Columns) */}
        <div className="absolute inset-0 z-10 flex gap-2">
            {Array.from({ length: BOARD_WIDTH }).map((_, colIndex) => (
                <div 
                    key={`col-${colIndex}`}
                    onClick={() => !gameOver && onColumnClick(colIndex)}
                    className={`
                        flex-1 h-full rounded hover:bg-white/5 transition-colors cursor-pointer
                        ${gameOver ? 'pointer-events-none' : ''}
                    `}
                />
            ))}
        </div>

        {/* Visual Layer */}
        <div className="flex flex-col gap-2 p-3 bg-slate-900 rounded-xl border border-slate-700 shadow-2xl">
            {rows}
        </div>
        
        {/* Active Area Indicator */}
        <div 
            className="absolute bottom-3 left-3 right-3 border-2 border-dashed border-emerald-500/30 rounded pointer-events-none transition-all duration-500"
            style={{ 
                height: `calc((100% - 1.5rem) * (${activeHeight} / ${MAX_BOARD_HEIGHT}))` 
            }}
        >
            <span className="absolute -right-12 top-0 text-emerald-500/50 text-xs font-bold rotate-90 origin-left mt-2">
                ACTIVE
            </span>
        </div>
    </div>
  );
};

export default GameBoard;
