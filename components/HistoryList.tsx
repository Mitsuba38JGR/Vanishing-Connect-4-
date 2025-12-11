
import React from 'react';
import { User, MatchRecord } from '../types';
import { ArrowLeft, PlayCircle, Trophy, XCircle, MinusCircle, Copy, Check, Grid3X3 } from 'lucide-react';

interface Props {
  user: User;
  onBack: () => void;
  onReplay: (match: MatchRecord) => void;
}

const HistoryList: React.FC<Props> = ({ user, onBack, onReplay }) => {
  const history = [...(user.history || [])].reverse();
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const copyToClipboard = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h2 className="text-2xl font-bold">Match History</h2>
      </div>

      {history.length === 0 ? (
        <div className="text-center py-12 text-slate-500 bg-slate-800/50 rounded-xl">
          No matches recorded yet.
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((match) => {
            const isTetris = match.gameType === 'TETRIS';
            
            // Common Status
            let isWin = false;
            let isDraw = false;
            let icon = null;

            if (isTetris) {
                isWin = match.winner === 'Win';
                icon = <Grid3X3 size={20} />;
            } else {
                isWin = match.winner === match.userRole;
                isDraw = match.winner === 'Draw';
                icon = isWin ? <Trophy size={20} /> : isDraw ? <MinusCircle size={20} /> : <XCircle size={20} />;
            }

            const date = new Date(match.date).toLocaleString();

            return (
              <div key={match.id} className="bg-slate-800 border border-slate-700 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-750 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-full ${isWin ? 'bg-amber-500/20 text-amber-500' : isDraw ? 'bg-slate-500/20 text-slate-400' : 'bg-red-500/20 text-red-400'}`}>
                    {icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 font-bold">
                        <span className={isWin ? 'text-amber-400' : isDraw ? 'text-slate-400' : 'text-red-400'}>
                            {isWin ? 'VICTORY' : isDraw ? 'DRAW' : 'DEFEAT'}
                        </span>
                        <span className="text-slate-500 text-xs">
                            {isTetris ? `Mode: ${match.opponentName}` : `vs ${match.opponentName}`}
                        </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        {date}
                        {isTetris ? (
                            <span className="ml-2">• Score: {match.tetrisScore} • Lines: {match.tetrisLines}</span>
                        ) : (
                            <span className="ml-2">• Role: {match.userRole} • Score: {match.scoreO}-{match.scoreX}</span>
                        )}
                    </div>
                    {match.replayId && (
                        <div className="flex items-center gap-2 mt-2">
                            <code className="bg-slate-900 px-2 py-1 rounded text-xs font-mono text-blue-300">
                                ID: {match.replayId}
                            </code>
                            <button 
                                onClick={() => copyToClipboard(match.replayId)}
                                className="text-slate-500 hover:text-white transition-colors"
                                title="Copy Replay ID"
                            >
                                {copiedId === match.replayId ? <Check size={14} className="text-green-400"/> : <Copy size={14}/>}
                            </button>
                        </div>
                    )}
                  </div>
                </div>
                
                <button 
                    onClick={() => onReplay(match)}
                    className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg text-sm transition-colors w-full sm:w-auto justify-center"
                >
                    <PlayCircle size={16} /> Replay
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HistoryList;
