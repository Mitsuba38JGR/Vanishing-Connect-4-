
import React, { useState } from 'react';
import { Cpu, Users, RotateCcw, LogOut, Play, Search, Grid3X3, Gamepad2 } from 'lucide-react';
import { User } from '../types';

interface Props {
  user: User | null;
  onPlayCpu: () => void;
  onPlayOnline: () => void;
  onPlayLocal: () => void;
  onViewHistory: () => void;
  onWatchReplay: (replayId: string) => void;
  onPlayTetris: () => void;
  onLogout: () => void;
}

const Home: React.FC<Props> = ({ user, onPlayCpu, onPlayOnline, onPlayLocal, onViewHistory, onWatchReplay, onPlayTetris, onLogout }) => {
  const [replayIdInput, setReplayIdInput] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);

  const handleReplaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (replayIdInput.length === 10) {
        onWatchReplay(replayIdInput);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setReplayIdInput(val);

      // Konami Command Easter Egg: "上上下下左右左右BA"
      if (val === '上上下下左右左右BA') {
          setIsSpinning(true);
          setReplayIdInput(''); // Clear input for secrecy
          // Reset animation state after it completes (1s)
          setTimeout(() => setIsSpinning(false), 1000);
      }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto space-y-8 p-6 animate-in fade-in zoom-in duration-300">
      <div className={`text-center space-y-2 ${isSpinning ? 'barrel-roll' : ''}`}>
        <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-cyan-400 drop-shadow-lg">
          消し4目並べ
        </h1>
        <p className="text-slate-400 text-sm tracking-widest uppercase">Vanishing Connect 4</p>
      </div>

      <div className="w-full space-y-4">
        {/* Main Game Modes */}
        <div className="grid grid-cols-3 gap-2">
             <button 
                onClick={onPlayCpu}
                className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-cyan-400 p-3 rounded-xl flex flex-col items-center justify-center gap-2 transition-all duration-300 shadow-lg group"
                >
                <div className="p-2 bg-cyan-900/30 rounded-full text-cyan-400 group-hover:scale-110 transition-transform">
                    <Cpu size={20} />
                </div>
                <span className="font-bold text-xs sm:text-sm text-slate-100">VS CPU</span>
            </button>
             <button 
                onClick={onPlayLocal}
                className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-emerald-400 p-3 rounded-xl flex flex-col items-center justify-center gap-2 transition-all duration-300 shadow-lg group"
                >
                <div className="p-2 bg-emerald-900/30 rounded-full text-emerald-400 group-hover:scale-110 transition-transform">
                    <Gamepad2 size={20} />
                </div>
                <span className="font-bold text-xs sm:text-sm text-slate-100">Local PvP</span>
            </button>
             <button 
                onClick={onPlayOnline}
                className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-rose-400 p-3 rounded-xl flex flex-col items-center justify-center gap-2 transition-all duration-300 shadow-lg group"
                >
                <div className="p-2 bg-rose-900/30 rounded-full text-rose-400 group-hover:scale-110 transition-transform">
                    <Users size={20} />
                </div>
                <span className="font-bold text-xs sm:text-sm text-slate-100">Online PvP</span>
            </button>
        </div>

        {/* Mini Game: Tetraminos */}
        <button 
          onClick={onPlayTetris}
          className="w-full bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-purple-400 group p-4 rounded-xl flex items-center gap-4 transition-all duration-300 shadow-lg"
        >
          <div className="p-3 bg-purple-900/30 rounded-full text-purple-400 group-hover:scale-110 transition-transform">
            <Grid3X3 size={24} />
          </div>
          <div className="text-left">
            <h3 className="font-bold text-lg text-slate-100">Tetraminos</h3>
            <p className="text-xs text-slate-400">Classic block puzzle with SRS</p>
          </div>
        </button>

        {user && (
          <button 
            onClick={onViewHistory}
            className="w-full bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-amber-400 group p-4 rounded-xl flex items-center gap-4 transition-all duration-300 shadow-lg"
          >
            <div className="p-3 bg-amber-900/30 rounded-full text-amber-400 group-hover:scale-110 transition-transform">
              <RotateCcw size={24} />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-lg text-slate-100">History & Replay</h3>
              <p className="text-xs text-slate-400">View past matches ({user.history?.length || 0})</p>
            </div>
          </button>
        )}

        {/* Replay ID Search */}
        <div className="bg-slate-800 border-2 border-slate-700 p-4 rounded-xl shadow-lg">
            <form onSubmit={handleReplaySubmit} className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-400 uppercase">Watch Shared Replay</label>
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={replayIdInput}
                        onChange={handleInputChange}
                        placeholder="Enter 10-digit Replay ID"
                        className="flex-1 bg-slate-900 border border-slate-600 rounded px-3 text-sm focus:outline-none focus:border-blue-400 font-mono tracking-wider"
                    />
                    <button 
                        type="submit"
                        disabled={!replayIdInput.match(/^\d{10}$/)}
                        className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white p-2 rounded transition-colors"
                    >
                        <Search size={20} />
                    </button>
                </div>
            </form>
        </div>
      </div>

      <div className="pt-8 border-t border-slate-800 w-full flex justify-center">
        <button 
          onClick={onLogout}
          className="flex items-center gap-2 text-slate-500 hover:text-rose-400 transition-colors text-sm"
        >
          <LogOut size={16} />
          {user ? `Logout (${user.id})` : 'Exit Guest Mode'}
        </button>
      </div>
    </div>
  );
};

export default Home;
