
import React, { useState, useEffect } from 'react';
import { Trash2, Edit2, Save, X, Plus, User, ArrowLeft, RefreshCw, Server } from 'lucide-react';
import { STORAGE_KEY_USERS, FS_PATH_USERS } from '../constants';
import { User as UserType } from '../types';

interface Props {
  onBack: () => void;
}

const UserManager: React.FC<Props> = ({ onBack }) => {
  const [users, setUsers] = useState<string[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [editPassword, setEditPassword] = useState('');
  const [newUserId, setNewUserId] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = () => {
    try {
      const usersListStr = localStorage.getItem(STORAGE_KEY_USERS);
      const list = usersListStr ? JSON.parse(usersListStr) : [];
      setUsers(list);
    } catch (e) {
      console.error(e);
      setMessage('Error loading user list.');
    }
  };

  const handleSelectUser = (id: string) => {
    setSelectedUser(id);
    setIsAdding(false);
    setMessage('');
    
    // Load current password for convenience (Simulating Admin view)
    const userPath = `${FS_PATH_USERS}${id}`;
    const userDataStr = localStorage.getItem(userPath);
    if (userDataStr) {
      try {
        const u: UserType = JSON.parse(userDataStr);
        setEditPassword(u.password);
      } catch(e) {
        setEditPassword('');
      }
    } else {
        setEditPassword('');
    }
  };

  const handleDelete = (id: string) => {
    if (!window.confirm(`Are you sure you want to delete user "${id}"? This action cannot be undone.`)) return;

    const newList = users.filter(u => u !== id);
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(newList));
    localStorage.removeItem(`${FS_PATH_USERS}${id}`);
    
    setUsers(newList);
    if (selectedUser === id) setSelectedUser(null);
    setMessage(`User ${id} deleted.`);
  };

  const handleSaveEdit = () => {
    if (!selectedUser) return;
    if (!editPassword.trim()) {
      setMessage('Password cannot be empty.');
      return;
    }

    const userPath = `${FS_PATH_USERS}${selectedUser}`;
    const userDataStr = localStorage.getItem(userPath);
    let userData: UserType;

    if (userDataStr) {
       try {
         userData = JSON.parse(userDataStr);
       } catch {
         // Reconstruct if corrupt
         userData = { id: selectedUser, password: '', history: [] };
       }
    } else {
       userData = { id: selectedUser, password: '', history: [] };
    }

    userData.password = editPassword;
    localStorage.setItem(userPath, JSON.stringify(userData));
    setMessage(`Password for ${selectedUser} updated.`);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserId.match(/^[a-zA-Z0-9!@#$%^&*]{1,64}$/)) {
        setMessage('Invalid ID format.');
        return;
    }
    if (users.includes(newUserId)) {
        setMessage('User ID already exists.');
        return;
    }
    if (!newUserPassword.match(/^[a-zA-Z0-9!@#$%^&*]{1,32}$/)) {
        setMessage('Invalid Password format.');
        return;
    }

    const newUser: UserType = { id: newUserId, password: newUserPassword, history: [] };
    localStorage.setItem(`${FS_PATH_USERS}${newUserId}`, JSON.stringify(newUser));
    
    const newList = [...users, newUserId];
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(newList));
    
    setUsers(newList);
    setNewUserId('');
    setNewUserPassword('');
    setIsAdding(false);
    setMessage(`User ${newUserId} created.`);
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
                    <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold flex items-center gap-2">
                    <User size={24} /> User Management System
                </h2>
            </div>
            <div className="hidden sm:flex items-center gap-2 bg-slate-800 px-3 py-1 rounded-lg border border-slate-700 text-xs text-slate-400 font-mono">
                <Server size={12} />
                <span>Admin Port: 03838</span>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left Col: User List */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex flex-col h-[500px]">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-slate-300">Users ({users.length})</h3>
                    <button 
                        onClick={() => { setIsAdding(true); setSelectedUser(null); setMessage(''); }}
                        className="p-1 bg-blue-600 hover:bg-blue-500 rounded text-white transition-colors"
                        title="Add User"
                    >
                        <Plus size={20} />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {users.map(u => (
                        <div 
                            key={u} 
                            className={`p-3 rounded-lg cursor-pointer flex justify-between items-center group transition-colors ${selectedUser === u ? 'bg-blue-600/20 border border-blue-500/50' : 'bg-slate-900/50 hover:bg-slate-700 border border-transparent'}`}
                            onClick={() => handleSelectUser(u)}
                        >
                            <span className="font-mono text-sm truncate">{u}</span>
                            <button 
                                onClick={(e) => { e.stopPropagation(); handleDelete(u); }}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
                                title="Delete User"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Right Col: Details / Edit / Create */}
            <div className="md:col-span-2 bg-slate-800 border border-slate-700 rounded-xl p-6 h-[500px] flex flex-col relative">
                
                {message && (
                    <div className="absolute top-4 right-4 bg-slate-700 text-slate-200 px-3 py-1 rounded text-sm animate-pulse border border-slate-600">
                        {message}
                    </div>
                )}

                {isAdding ? (
                    <div className="flex flex-col gap-4 max-w-md mx-auto w-full mt-8">
                        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                            <Plus size={24} className="text-blue-400"/> Create New User
                        </h3>
                        <div>
                            <label className="block text-xs uppercase text-slate-400 font-bold mb-1">User ID</label>
                            <input 
                                type="text" 
                                value={newUserId}
                                onChange={e => setNewUserId(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-600 rounded p-3 text-white focus:border-blue-500 outline-none"
                                placeholder="Unique ID"
                            />
                        </div>
                        <div>
                            <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Password</label>
                            <input 
                                type="text" 
                                value={newUserPassword}
                                onChange={e => setNewUserPassword(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-600 rounded p-3 text-white focus:border-blue-500 outline-none"
                                placeholder="Password"
                            />
                        </div>
                        <button 
                            onClick={handleCreateUser}
                            className="bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-bold transition-colors mt-4"
                        >
                            Create User
                        </button>
                        <button 
                            onClick={() => setIsAdding(false)}
                            className="text-slate-400 hover:text-white text-sm"
                        >
                            Cancel
                        </button>
                    </div>
                ) : selectedUser ? (
                    <div className="flex flex-col gap-4 max-w-md mx-auto w-full mt-8">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-2xl font-bold">
                                {selectedUser.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h3 className="text-2xl font-bold text-white">{selectedUser}</h3>
                                <p className="text-slate-400 text-sm">User Profile</p>
                            </div>
                        </div>

                        <div className="bg-slate-900/50 p-6 rounded-xl border border-slate-700">
                            <label className="block text-xs uppercase text-slate-400 font-bold mb-2 flex items-center gap-2">
                                <Edit2 size={12}/> Edit Password
                            </label>
                            <div className="flex gap-2">
                                <input 
                                    type="text" 
                                    value={editPassword}
                                    onChange={e => setEditPassword(e.target.value)}
                                    className="flex-1 bg-slate-900 border border-slate-600 rounded p-3 text-white focus:border-blue-500 outline-none font-mono"
                                />
                                <button 
                                    onClick={handleSaveEdit}
                                    className="bg-green-600 hover:bg-green-500 text-white px-4 rounded transition-colors"
                                >
                                    <Save size={20} />
                                </button>
                            </div>
                        </div>
                        
                        <div className="mt-auto pt-8 border-t border-slate-700/50">
                             <button 
                                onClick={() => handleDelete(selectedUser)}
                                className="text-red-400 hover:text-red-300 flex items-center gap-2 text-sm transition-colors"
                            >
                                <Trash2 size={16} /> Delete Account Permanently
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-500">
                        <User size={48} className="mb-4 opacity-50" />
                        <p>Select a user to edit or click + to create new.</p>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default UserManager;
