import React, { useEffect, useState } from 'react';
import { LeaderboardEntry } from '../types';
import { fetchLeaderboard } from '../services/supabaseService';

export const Leaderboard: React.FC = () => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const data = await fetchLeaderboard();
      setEntries(data);
      setLoading(false);
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-slate-700 border-t-yellow-500 rounded-full animate-spin mb-4"></div>
        <p className="text-slate-500">Loading Rankings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-6 rounded-3xl shadow-lg text-white mb-6 text-center">
        <div className="text-5xl mb-2">🏆</div>
        <h2 className="text-2xl font-bold">อันดับผู้เล่น (Global)</h2>
        <p className="opacity-80 text-sm">สุดยอดนักเรียนภาษาอังกฤษ</p>
      </div>

      <div className="space-y-2">
        {entries.map((entry) => (
          <div 
            key={entry.id}
            className={`flex items-center gap-4 p-4 rounded-2xl border transition-all hover:scale-[1.02] ${
              entry.rank === 1 ? 'bg-gradient-to-r from-yellow-900/40 to-slate-800 border-yellow-500/50 shadow-lg' :
              entry.rank === 2 ? 'bg-gradient-to-r from-slate-600/40 to-slate-800 border-slate-400/50' :
              entry.rank === 3 ? 'bg-gradient-to-r from-orange-900/40 to-slate-800 border-orange-500/50' :
              'bg-slate-800/50 border-slate-700'
            }`}
          >
            <div className={`w-10 h-10 flex items-center justify-center font-bold text-lg rounded-full shrink-0 ${
              entry.rank === 1 ? 'bg-yellow-500 text-yellow-900' :
              entry.rank === 2 ? 'bg-slate-300 text-slate-800' :
              entry.rank === 3 ? 'bg-orange-400 text-orange-900' :
              'bg-slate-700 text-slate-400'
            }`}>
              {entry.rank}
            </div>
            
            <div className="w-12 h-12 rounded-xl bg-slate-700 flex items-center justify-center text-2xl border border-slate-600 shrink-0">
              {entry.avatar || '👤'}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-white truncate">{entry.username}</h3>
              <p className="text-xs text-slate-400">Level {entry.level}</p>
            </div>

            <div className="text-right">
              <p className="font-mono font-bold text-indigo-400">{entry.xp.toLocaleString()}</p>
              <p className="text-[10px] text-slate-500 uppercase">XP</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};