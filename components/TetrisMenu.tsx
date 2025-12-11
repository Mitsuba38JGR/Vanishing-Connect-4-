
import React, { useState } from 'react';
import { ArrowLeft, Clock, Zap, Swords, Globe, Users } from 'lucide-react';
import { TetrisMode, BattleConfig } from '../types';
import Lobby from './Lobby';

interface Props {
  onBack: () => void;
  onStart: (mode: TetrisMode, battleConfig?: BattleConfig) => void;
}

const TetrisMenu: React.FC<Props> = ({ onBack, onStart }) => {
  const [subView, setSubView] = useState<'MENU' | 'BATTLE_SETUP' | 'ONLINE'>('MENU');

  // Battle Setup State
  const [teamMode, setTeamMode] = useState<'1v1' | '1v2' | '1v3' | '2v1' | '2v2' | '3v1'>('1v1');

  const startBattle = () => {
      let config: BattleConfig;
      const cpuDiff = 5; // Standard difficulty

      // Parse team mode
      // Format: XvY where X is Player Team Size, Y is Opponent Team Size.
      // But user is always Player 1. So if it is 2v2, User + 1 CPU vs 2 CPU.
      
      let playerTeamSize = parseInt(teamMode.split('v')[0]);
      let opponentTeamSize = parseInt(teamMode.split('v')[1]);

      const opponents = [];

      // Add Allies (if any)
      for(let i=0; i<playerTeamSize - 1; i++) {
          opponents.push({ id: `Ally ${i+1}`, team: 0, difficulty: cpuDiff });
      }

      // Add Enemies
      for(let i=0; i<opponentTeamSize; i++) {
          opponents.push({ id: `CPU ${i+1}`, team: 1, difficulty: cpuDiff });
      }

      config = {
          playerTeam: 0,
          opponents: opponents
      };

      onStart('BATTLE_CPU', config);
  };

  const startOnline = (room: string, port: string) => {
      // Simulate Online Battle (1v1 against "Network Player")
      const config: BattleConfig = {
          playerTeam: 0,
          opponents: [{ id: `Opponent`, team: 1, difficulty: 5 }]
      };
      onStart('BATTLE_ONLINE', config);
  };

  if (subView === 'ONLINE') {
      return <Lobby onBack={() => setSubView('MENU')} onJoin={startOnline} />;
  }

  if (subView === 'BATTLE_SETUP') {
      return (
          <div className="w-full max-w-md mx-auto bg-slate-800 p-6 rounded-xl shadow-2xl border border-slate-700">
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setSubView('MENU')} className="p-2 hover:bg-slate-700 rounded-full transition-colors">
                    <ArrowLeft size={20} />
                </button>
                <h2 className="text-xl font-bold text-white">Battle Setup</h2>
              </div>
              
              <div className="space-y-6">
                  <div>
                      <label className="block text-sm text-slate-400 mb-2">Team Configuration</label>
                      <div className="grid grid-cols-3 gap-2">
                          {(['1v1', '1v2', '1v3', '2v1', '2v2', '3v1'] as const).map(mode => (
                              <button
                                key={mode}
                                onClick={() => setTeamMode(mode)}
                                className={`p-2 rounded border ${teamMode === mode ? 'bg-purple-600 border-purple-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
                              >
                                  {mode}
                              </button>
                          ))}
                      </div>
                      <p className="text-xs text-slate-500 mt-2">
                          First number is your team size. Second is opponent team size.
                      </p>
                  </div>

                  <button 
                    onClick={startBattle}
                    className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"
                  >
                      <Swords size={20} /> Start Battle
                  </button>
              </div>
          </div>
      );
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
          TETRAMINOS HUB
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button 
            onClick={() => setSubView('BATTLE_SETUP')}
            className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-purple-400 p-6 rounded-xl flex flex-col gap-3 transition-all group text-left"
          >
              <div className="p-3 bg-purple-900/30 w-fit rounded-full text-purple-400 group-hover:scale-110 transition-transform">
                  <Swords size={32} />
              </div>
              <div>
                  <h3 className="text-xl font-bold text-slate-100">CPU Battle</h3>
                  <p className="text-sm text-slate-400">Team battles (1v1 to 3v1)</p>
              </div>
          </button>

          <button 
            onClick={() => onStart('TIME_ATTACK_40')}
            className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-cyan-400 p-6 rounded-xl flex flex-col gap-3 transition-all group text-left"
          >
              <div className="p-3 bg-cyan-900/30 w-fit rounded-full text-cyan-400 group-hover:scale-110 transition-transform">
                  <Clock size={32} />
              </div>
              <div>
                  <h3 className="text-xl font-bold text-slate-100">40 Lines</h3>
                  <p className="text-sm text-slate-400">Time Attack Sprint</p>
              </div>
          </button>

          <button 
            onClick={() => onStart('SCORE_ATTACK_3MIN')}
            className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-yellow-400 p-6 rounded-xl flex flex-col gap-3 transition-all group text-left"
          >
              <div className="p-3 bg-yellow-900/30 w-fit rounded-full text-yellow-400 group-hover:scale-110 transition-transform">
                  <Zap size={32} />
              </div>
              <div>
                  <h3 className="text-xl font-bold text-slate-100">Score Attack</h3>
                  <p className="text-sm text-slate-400">3 Minute Challenge</p>
              </div>
          </button>

          <button 
            onClick={() => setSubView('ONLINE')}
            className="bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 hover:border-emerald-400 p-6 rounded-xl flex flex-col gap-3 transition-all group text-left"
          >
              <div className="p-3 bg-emerald-900/30 w-fit rounded-full text-emerald-400 group-hover:scale-110 transition-transform">
                  <Globe size={32} />
              </div>
              <div>
                  <h3 className="text-xl font-bold text-slate-100">Online PvP</h3>
                  <p className="text-sm text-slate-400">Find a match</p>
              </div>
          </button>
      </div>
    </div>
  );
};

export default TetrisMenu;
