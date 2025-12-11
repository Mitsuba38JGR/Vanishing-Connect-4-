
import React, { useState } from 'react';
import { Globe, ArrowRight, Loader2, ArrowLeft, PlusCircle, Link, Server } from 'lucide-react';

interface Props {
  onJoin: (roomName: string, port: string) => void;
  onBack: () => void;
}

const Lobby: React.FC<Props> = ({ onJoin, onBack }) => {
  const [view, setView] = useState<'MENU' | 'CREATE' | 'JOIN'>('MENU');

  const [roomName, setRoomName] = useState('');
  const [port, setPort] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState('');

  // --- Actions ---

  const initCreate = () => {
      // Auto-generate room details
      setRoomName(`Arena-${Math.floor(1000 + Math.random() * 9000)}`);
      setPort(Math.floor(10000 + Math.random() * 55000).toString());
      setError('');
      setView('CREATE');
  };

  const initJoin = () => {
      setRoomName('');
      setPort('');
      setError('');
      setView('JOIN');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!roomName.trim()) {
        setError('Room Name is required.');
        return;
    }
    // Port validation optional for creation simulation, but let's keep it consistent
    if (!port.match(/^\d{5}$/)) {
        setError('Port must be exactly 5 digits.');
        return;
    }

    setIsConnecting(true);
    // Simulate server setup delay
    setTimeout(() => {
        setIsConnecting(false);
        onJoin(roomName, port);
    }, 1500);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // For joining, we only care about the port
    if (!port.match(/^\d{5}$/)) {
        setError('Port must be exactly 5 digits.');
        return;
    }

    setIsConnecting(true);
    // Simulate connection delay
    setTimeout(() => {
        setIsConnecting(false);
        // Pass a placeholder room name since user doesn't need to know it to connect via port
        onJoin('Unknown Room', port);
    }, 1500);
  };

  // --- RENDER ---

  if (view === 'MENU') {
      return (
        <div className="w-full max-w-md mx-auto bg-slate-800 p-8 rounded-xl shadow-2xl border border-slate-700 animate-in fade-in zoom-in duration-200">
            <button onClick={onBack} className="text-slate-400 hover:text-white mb-6 flex items-center gap-1 text-sm transition-colors">
                <ArrowLeft size={14}/> Back
            </button>
            <div className="text-center mb-8">
                <div className="inline-block p-4 bg-blue-500/10 rounded-full text-blue-400 mb-4">
                    <Globe size={32} />
                </div>
                <h2 className="text-2xl font-bold text-white">Online Lobby</h2>
                <p className="text-slate-400 text-sm mt-2">Select connection type.</p>
            </div>
            
            <div className="space-y-4">
                <button 
                    onClick={initCreate}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 border border-indigo-400 p-6 rounded-xl flex items-center justify-between group transition-all shadow-lg hover:shadow-indigo-500/20"
                >
                    <div className="flex flex-col items-start">
                        <span className="font-bold text-lg text-white">Create Room</span>
                        <span className="text-xs text-indigo-200">Host a new match</span>
                    </div>
                    <PlusCircle size={28} className="text-indigo-200 group-hover:text-white group-hover:scale-110 transition-transform"/>
                </button>

                <button 
                    onClick={initJoin}
                    className="w-full bg-slate-700 hover:bg-slate-600 border border-slate-500 p-6 rounded-xl flex items-center justify-between group transition-all shadow-lg hover:shadow-slate-500/20"
                >
                    <div className="flex flex-col items-start">
                        <span className="font-bold text-lg text-white">Join Room</span>
                        <span className="text-xs text-slate-300">Connect via Port</span>
                    </div>
                    <Link size={28} className="text-slate-400 group-hover:text-white group-hover:scale-110 transition-transform"/>
                </button>
            </div>
        </div>
      );
  }

  // Create & Join Views share similar structure, just differ in label/action
  const isCreate = view === 'CREATE';

  return (
    <div className="w-full max-w-md mx-auto bg-slate-800 p-8 rounded-xl shadow-2xl border border-slate-700 animate-in slide-in-from-right duration-300">
        <button onClick={() => setView('MENU')} className="text-slate-400 hover:text-white mb-6 flex items-center gap-1 text-sm transition-colors">
            <ArrowLeft size={14}/> Back to Lobby
        </button>

        <div className="text-center mb-8">
            <div className={`inline-block p-4 rounded-full mb-4 ${isCreate ? 'bg-indigo-500/10 text-indigo-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                {isCreate ? <Server size={32} /> : <Link size={32} />}
            </div>
            <h2 className="text-2xl font-bold text-white">{isCreate ? 'Create Room' : 'Join Room'}</h2>
            <p className="text-slate-400 text-sm mt-2">
                {isCreate ? 'Set up your hosting details.' : 'Enter Port Number to connect.'}
            </p>
        </div>

        <form onSubmit={isCreate ? handleCreateSubmit : handleJoinSubmit} className="space-y-4">
            {isCreate && (
                <div>
                    <label className="block text-xs font-medium text-slate-400 uppercase mb-1">Room Name</label>
                    <div className="relative">
                        <input
                            type="text"
                            value={roomName}
                            onChange={e => setRoomName(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-600 rounded p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all pl-10"
                            placeholder="e.g. Arena-01"
                            disabled={isConnecting}
                        />
                        <Globe size={18} className="absolute left-3 top-3.5 text-slate-500 pointer-events-none"/>
                    </div>
                </div>
            )}
            
            <div>
                <label className="block text-xs font-medium text-slate-400 uppercase mb-1">Port Number (5 Digits)</label>
                <div className="relative">
                    <input
                        type="text"
                        value={port}
                        onChange={e => setPort(e.target.value.replace(/[^0-9]/g, '').slice(0, 5))}
                        className="w-full bg-slate-900 border border-slate-600 rounded p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono tracking-widest pl-10"
                        placeholder="00000"
                        maxLength={5}
                        disabled={isConnecting}
                    />
                     <span className="absolute left-3 top-3.5 text-slate-500 font-mono text-sm pointer-events-none">#</span>
                </div>
            </div>

            {error && <p className="text-red-400 text-sm animate-pulse bg-red-900/20 p-2 rounded">{error}</p>}

            <button
                type="submit"
                disabled={isConnecting}
                className={`w-full font-bold py-3 rounded transition-colors flex items-center justify-center gap-2 mt-4 text-white
                    ${isCreate 
                        ? 'bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800' 
                        : 'bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800'
                    }`}
            >
                {isConnecting ? (
                    <><Loader2 size={18} className="animate-spin" /> {isCreate ? 'Starting...' : 'Connecting...'}</>
                ) : (
                    <><ArrowRight size={18} /> {isCreate ? 'Start Hosting' : 'Connect'}</>
                )}
            </button>
        </form>
    </div>
  );
};

export default Lobby;
