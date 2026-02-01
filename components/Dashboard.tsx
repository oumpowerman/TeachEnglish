import React, { useState } from 'react';
import { UserStats, Difficulty, Topic, Achievement, DailyQuest, ShopItem } from '../types';
import { DailyQuests } from './DailyQuests';
import { Leaderboard } from './Leaderboard';
import { HomeTab } from './HomeTab';
import { Shop, SHOP_ITEMS } from './Shop';
import { Archive } from './Archive';
import { RealLifeRewards } from './RealLifeRewards';
import { updateUsername } from '../services/supabaseService';

interface DashboardProps {
  stats: UserStats;
  onStartGame: (difficulty: Difficulty, topic: Topic, situation: string) => void;
  onStartPvP: () => void;
  achievements: Achievement[];
  dailyQuests: DailyQuest[];
  onClaimQuest: (id: string) => void;
  user: any; // User object from Supabase
  onUpdateStats: (newStats: UserStats) => void;
}

type Tab = 'HOME' | 'SHOP' | 'QUESTS' | 'LEADERBOARD' | 'ARCHIVE' | 'REWARDS';

export const Dashboard: React.FC<DashboardProps> = ({ 
  stats, 
  onStartGame, 
  onStartPvP,
  achievements, 
  dailyQuests, 
  onClaimQuest,
  user,
  onUpdateStats
}) => {
  const [activeTab, setActiveTab] = useState<Tab>('HOME');
  const [isEditingName, setIsEditingName] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [savingName, setSavingName] = useState(false);

  // Derive current avatar icon from stats.avatar (which stores ID)
  const currentAvatarItem = SHOP_ITEMS.find(i => i.id === stats.avatar) || SHOP_ITEMS[0];

  const handleEditName = () => {
    setNewUsername(''); 
    setIsEditingName(true);
  };

  const saveName = async () => {
    if (!newUsername.trim() || !user) return;
    setSavingName(true);
    try {
      await updateUsername(user.id, newUsername);
      setIsEditingName(false);
      window.location.reload(); 
    } catch (error) {
      alert("Failed to update name.");
    } finally {
      setSavingName(false);
    }
  };

  const handleBuyItem = (item: ShopItem) => {
    if (stats.crystals >= item.price) {
      const newStats = {
        ...stats,
        crystals: stats.crystals - item.price,
        inventory: [...stats.inventory, item.id]
      };
      onUpdateStats(newStats);
    }
  };

  const handleEquipItem = (item: ShopItem) => {
    const newStats = {
      ...stats,
      avatar: item.id
    };
    onUpdateStats(newStats);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 h-full flex flex-col">
      
      {/* Header Profile Section */}
      <div className="flex items-center gap-4 mb-6 bg-slate-800/50 p-4 rounded-3xl border border-slate-700 sticky top-0 z-20 backdrop-blur-md shadow-lg">
         <div className="relative group cursor-pointer" onClick={() => setActiveTab('SHOP')}>
            <div className="w-16 h-16 bg-gradient-to-tr from-cyan-400 to-blue-600 rounded-2xl flex items-center justify-center text-3xl shadow-lg border-2 border-slate-600 group-hover:scale-105 transition-transform">
              {currentAvatarItem.icon}
            </div>
            <div className="absolute -bottom-2 -right-2 bg-indigo-600 rounded-full p-1 border border-slate-900">
               <span className="text-[10px] font-bold px-1 text-white">LV.{stats.level}</span>
            </div>
         </div>
         
         <div className="flex-1 min-w-0">
           {isEditingName ? (
             <div className="flex gap-2">
               <input 
                 value={newUsername}
                 onChange={(e) => setNewUsername(e.target.value)}
                 placeholder="ชื่อใหม่..."
                 className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-white text-sm w-full outline-none focus:border-indigo-500"
                 autoFocus
               />
               <button onClick={saveName} disabled={savingName} className="text-emerald-400 text-xs font-bold">บันทึก</button>
               <button onClick={() => setIsEditingName(false)} className="text-red-400 text-xs font-bold">ยกเลิก</button>
             </div>
           ) : (
             <div className="flex items-center gap-2">
               <h1 className="font-bold text-white text-xl truncate">
                  {user?.user_metadata?.username || 'Hero'}
               </h1>
               <button onClick={handleEditName} className="text-slate-500 hover:text-indigo-400 transition-colors">
                 ✏️
               </button>
             </div>
           )}
           
           <div className="flex gap-3 text-xs text-slate-400 mt-1">
             <span className="bg-slate-900 px-2 py-0.5 rounded text-yellow-400 border border-slate-700">✨ {stats.xp} XP</span>
             <span className="bg-slate-900 px-2 py-0.5 rounded text-blue-400 border border-slate-700">💎 {stats.crystals}</span>
           </div>
         </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
        
        {activeTab === 'HOME' && (
          <HomeTab stats={stats} onStartGame={onStartGame} onStartPvP={onStartPvP} />
        )}

        {activeTab === 'SHOP' && (
          <Shop stats={stats} onBuy={handleBuyItem} onEquip={handleEquipItem} />
        )}

        {activeTab === 'QUESTS' && (
          <DailyQuests quests={dailyQuests} onClaim={onClaimQuest} />
        )}

        {activeTab === 'REWARDS' && (
          <RealLifeRewards stats={stats} onUpdateStats={onUpdateStats} />
        )}

        {activeTab === 'LEADERBOARD' && (
          <Leaderboard />
        )}

        {activeTab === 'ARCHIVE' && (
          <Archive history={stats.battleHistory || []} />
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 w-full bg-slate-900/95 backdrop-blur border-t border-slate-800 pb-safe pt-2 px-2 shadow-[0_-5px_20px_rgba(0,0,0,0.3)] z-50">
        <div className="flex justify-around items-center max-w-lg mx-auto h-16">
          <button 
            onClick={() => setActiveTab('HOME')}
            className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'HOME' ? 'text-indigo-400 -translate-y-1' : 'text-slate-500'}`}
          >
            <span className="text-2xl">🏰</span>
            <span className="text-[9px] font-bold uppercase">หน้าหลัก</span>
          </button>

          <button 
            onClick={() => setActiveTab('REWARDS')}
            className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'REWARDS' ? 'text-pink-400 -translate-y-1' : 'text-slate-500'}`}
          >
            <span className="text-2xl">🎁</span>
            <span className="text-[9px] font-bold uppercase">รางวัล</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('QUESTS')}
            className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'QUESTS' ? 'text-yellow-400 -translate-y-1' : 'text-slate-500'}`}
          >
            <div className="relative">
              <span className="text-2xl">📜</span>
              {dailyQuests.some(q => q.currentCount >= q.targetCount && !q.isClaimed) && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-slate-900 animate-pulse"></span>
              )}
            </div>
            <span className="text-[9px] font-bold uppercase">ภารกิจ</span>
          </button>

          <button 
            onClick={() => setActiveTab('SHOP')}
            className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'SHOP' ? 'text-cyan-400 -translate-y-1' : 'text-slate-500'}`}
          >
            <span className="text-2xl">🛍️</span>
            <span className="text-[9px] font-bold uppercase">ร้านค้า</span>
          </button>

          <button 
            onClick={() => setActiveTab('ARCHIVE')}
            className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'ARCHIVE' ? 'text-purple-400 -translate-y-1' : 'text-slate-500'}`}
          >
            <span className="text-2xl">📖</span>
            <span className="text-[9px] font-bold uppercase">คัมภีร์</span>
          </button>
        </div>
      </div>
    </div>
  );
};