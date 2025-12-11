
import React, { useState } from 'react';
import { User, Link, Settings, Lock, X } from 'lucide-react';
import { FS_PATH_USERS, STORAGE_KEY_USERS, STORAGE_KEY_CURRENT_USER } from '../constants';
import { User as UserType } from '../types';

interface Props {
  onLogin: (user: UserType) => void;
  onPlayAsGuest: () => void;
  onOpenUserManager: () => void;
}

const AuthForm: React.FC<Props> = ({ onLogin, onPlayAsGuest, onOpenUserManager }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Admin Modal State
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminId, setAdminId] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminError, setAdminError] = useState('');

  const getUserPath = (id: string) => `${FS_PATH_USERS}${id}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.match(/^[a-zA-Z0-9!@#$%^&*]{1,64}$/)) {
        setError('Invalid username format (1-64 alphanumeric/symbols).');
        return;
    }
    if (!password.match(/^[a-zA-Z0-9!@#$%^&*]{1,32}$/)) {
        setError('Invalid password format (1-32 alphanumeric/symbols).');
        return;
    }

    // Load the Root Users "Folder" (Directory listing)
    const usersListStr = localStorage.getItem(STORAGE_KEY_USERS);
    const usersList: string[] = usersListStr ? JSON.parse(usersListStr) : [];

    const userPath = getUserPath(username);
    const existingData = localStorage.getItem(userPath);

    if (isRegistering) {
      if (usersList.includes(username) || existingData) {
        setError('Username already exists in Users folder.');
        return;
      }
      
      const newUser: UserType = { id: username, password, history: [] };
      
      try {
          // 1. Create User "Folder" (File)
          localStorage.setItem(userPath, JSON.stringify(newUser));
          
          // 2. Update Root "Users" Folder (Directory Index)
          usersList.push(username);
          localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(usersList));

          // 3. Set Session
          localStorage.setItem(STORAGE_KEY_CURRENT_USER, userPath);
          onLogin(newUser);
      } catch (e) {
          console.error(e);
          setError('Storage full or error saving data.');
      }
    } else {
      // Login
      // Check both the index and the file existence for robustness
      if (usersList.includes(username) && existingData) {
        try {
            const user: UserType = JSON.parse(existingData);
            if (user.password === password) {
                localStorage.setItem(STORAGE_KEY_CURRENT_USER, userPath);
                onLogin(user);
            } else {
                setError('Invalid credentials.');
            }
        } catch(e) {
            setError('User data corrupted.');
        }
      } else {
        setError('User not found in Users folder.');
      }
    }
  };

  const handleAdminLogin = (e: React.FormEvent) => {
      e.preventDefault();
      if (adminId === 'Mitsuba38JGR' && adminPass === 'Mitsuba38JGR') {
          setAdminId('');
          setAdminPass('');
          setShowAdminLogin(false);
          onOpenUserManager();
      } else {
          setAdminError('Access Denied');
      }
  };

  return (
    <div className="max-w-md w-full mx-auto bg-slate-800 p-8 rounded-xl shadow-2xl border border-slate-700 relative">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 mb-2">
            消し4目並べ
        </h1>
        <p className="text-slate-400 text-sm">Vanishing Connect 4</p>
      </div>

      {!showAdminLogin ? (
        <>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                <label className="block text-xs font-medium text-slate-400 uppercase mb-1">Username</label>
                <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    placeholder="Enter ID"
                    maxLength={64}
                />
                </div>
                <div>
                <label className="block text-xs font-medium text-slate-400 uppercase mb-1">Password</label>
                <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    placeholder="Enter Password"
                    maxLength={32}
                />
                </div>

                {error && <p className="text-red-400 text-sm">{error}</p>}

                <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded transition-colors flex items-center justify-center gap-2"
                >
                <User size={18} />
                {isRegistering ? 'Register' : 'Login'}
                </button>
            </form>

            <div className="mt-4 flex justify-between text-sm items-center border-t border-slate-700 pt-4">
                <button 
                    type="button"
                    onClick={() => setIsRegistering(!isRegistering)}
                    className="text-blue-400 hover:text-blue-300 underline"
                >
                {isRegistering ? 'Switch to Login' : 'Create Account'}
                </button>
                
                <button 
                    type="button"
                    onClick={onPlayAsGuest}
                    className="text-slate-400 hover:text-white transition-colors"
                >
                Play as Guest
                </button>
            </div>

            <div className="mt-6 text-center">
                <button 
                    type="button"
                    onClick={() => setShowAdminLogin(true)}
                    className="text-xs text-slate-500 hover:text-slate-300 flex items-center justify-center gap-1 mx-auto transition-colors"
                >
                    <Settings size={12} /> Manage Users (Admin)
                </button>
            </div>
        </>
      ) : (
          <div className="animate-in fade-in zoom-in duration-200">
             <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
                 <h3 className="text-white font-bold flex items-center gap-2"><Lock size={16}/> Admin Access</h3>
                 <button onClick={() => setShowAdminLogin(false)} className="text-slate-400 hover:text-white"><X size={16}/></button>
             </div>
             <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                    <label className="block text-xs font-medium text-slate-400 uppercase mb-1">Admin ID</label>
                    <input
                        type="text"
                        value={adminId}
                        onChange={e => setAdminId(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:border-red-500 outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-400 uppercase mb-1">Password</label>
                    <input
                        type="password"
                        value={adminPass}
                        onChange={e => setAdminPass(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:border-red-500 outline-none"
                    />
                </div>
                {adminError && <p className="text-red-500 text-sm font-bold text-center">{adminError}</p>}
                <button
                    type="submit"
                    className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-2 rounded transition-colors"
                >
                    Authenticate
                </button>
             </form>
          </div>
      )}
    </div>
  );
};

export default AuthForm;
