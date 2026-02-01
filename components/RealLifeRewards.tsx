import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { UserStats, CustomReward } from '../types';

interface RealLifeRewardsProps {
  stats: UserStats;
  onUpdateStats: (newStats: UserStats) => void;
}

const DEFAULT_REWARDS: CustomReward[] = [
  { id: 'r1', title: 'กินชานมไข่มุก', cost: 100, icon: '🧋' },
  { id: 'r2', title: 'ดูซีรีส์ 1 ตอน', cost: 150, icon: '📺' },
  { id: 'r3', title: 'กินชาบู/หมูกระทะ', cost: 500, icon: '🍲' },
];

export const RealLifeRewards: React.FC<RealLifeRewardsProps> = ({ stats, onUpdateStats }) => {
  const [rewards, setRewards] = useState<CustomReward[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newReward, setNewReward] = useState({ title: '', cost: '100', icon: '🎁' });
  const [redeemingId, setRedeemingId] = useState<string | null>(null);

  // Load rewards from local storage on mount (since these are personal/device specific)
  useEffect(() => {
    const saved = localStorage.getItem('my_rewards');
    if (saved) {
      setRewards(JSON.parse(saved));
    } else {
      setRewards(DEFAULT_REWARDS);
    }
  }, []);

  // Save whenever rewards change
  useEffect(() => {
    if (rewards.length > 0) {
      localStorage.setItem('my_rewards', JSON.stringify(rewards));
    }
  }, [rewards]);

  const handleAddReward = () => {
    if (!newReward.title) return;
    const item: CustomReward = {
      id: `custom-${Date.now()}`,
      title: newReward.title,
      cost: parseInt(newReward.cost) || 100,
      icon: newReward.icon
    };
    setRewards([...rewards, item]);
    setIsAdding(false);
    setNewReward({ title: '', cost: '100', icon: '🎁' });
  };

  const handleDelete = (id: string) => {
    if (confirm("ลบรางวัลนี้?")) {
      setRewards(rewards.filter(r => r.id !== id));
    }
  };

  const handleRedeem = (reward: CustomReward) => {
    if (stats.crystals < reward.cost) {
      alert("คริสตัลไม่พอ! ไปฝึกภาษาอังกฤษเพิ่มเถอะ");
      return;
    }

    if (confirm(`แลกรางวัล "${reward.title}" ด้วย ${reward.cost} คริสตัล?`)) {
      setRedeemingId(reward.id);
      
      // Animation delay
      setTimeout(() => {
        onUpdateStats({
          ...stats,
          crystals: stats.crystals - reward.cost
        });
        alert(`🎉 แลกสำเร็จ! ขอให้มีความสุขกับ "${reward.title}" นะครับ!`);
        setRedeemingId(null);
      }, 1000);
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24 space-y-6">
      <div className="bg-gradient-to-r from-pink-500 to-rose-500 p-6 rounded-3xl shadow-lg text-white relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-2xl font-bold mb-1">รางวัลชีวิต (Giveaways)</h2>
          <p className="opacity-90 text-sm">เปลี่ยนความขยันเป็นความสุขที่คุณกำหนดเอง</p>
        </div>
        <div className="absolute right-0 top-0 text-9xl opacity-10 transform translate-x-4 -translate-y-4">
          🎁
        </div>
      </div>

      <div className="flex justify-between items-center bg-slate-800 p-4 rounded-xl border border-slate-700">
         <span className="text-slate-400 text-sm">คริสตัลคงเหลือ:</span>
         <span className="text-2xl font-bold text-blue-400 flex items-center gap-2">
            💎 {stats.crystals}
         </span>
      </div>

      {isAdding ? (
        <div className="bg-slate-800 p-4 rounded-2xl border border-slate-600 animate-in zoom-in">
          <h3 className="font-bold text-white mb-3">สร้างรางวัลใหม่</h3>
          <div className="space-y-3">
             <input 
               value={newReward.title}
               onChange={e => setNewReward({...newReward, title: e.target.value})}
               placeholder="ชื่อรางวัล (เช่น ซื้อเกมใหม่)"
               className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none"
             />
             <div className="flex gap-2">
               <input 
                 type="number"
                 value={newReward.cost}
                 onChange={e => setNewReward({...newReward, cost: e.target.value})}
                 placeholder="ราคา (Crystals)"
                 className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none"
               />
               <select 
                 value={newReward.icon}
                 onChange={e => setNewReward({...newReward, icon: e.target.value})}
                 className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-2xl outline-none"
               >
                 {['🎁', '🍕', '🎮', '✈️', '🛌', '🍣', '👗', '🍺', '📚'].map(icon => (
                   <option key={icon} value={icon}>{icon}</option>
                 ))}
               </select>
             </div>
             <div className="flex gap-2 mt-2">
               <Button size="sm" onClick={handleAddReward} className="flex-1">บันทึก</Button>
               <Button size="sm" variant="secondary" onClick={() => setIsAdding(false)}>ยกเลิก</Button>
             </div>
          </div>
        </div>
      ) : (
        <Button onClick={() => setIsAdding(true)} variant="outline" className="w-full border-dashed border-2">
          + เพิ่มรางวัลใหม่
        </Button>
      )}

      <div className="grid gap-4">
        {rewards.map(reward => {
          const canAfford = stats.crystals >= reward.cost;
          return (
             <div key={reward.id} className="bg-slate-800/80 backdrop-blur rounded-2xl p-4 border border-slate-700 flex items-center justify-between group hover:border-slate-500 transition-all">
                <div className="flex items-center gap-4">
                   <div className="w-14 h-14 bg-slate-700 rounded-xl flex items-center justify-center text-3xl shadow-inner">
                     {reward.icon}
                   </div>
                   <div>
                     <h3 className="font-bold text-white text-lg">{reward.title}</h3>
                     <p className={`text-sm font-bold ${canAfford ? 'text-blue-400' : 'text-red-400'}`}>
                       💎 {reward.cost}
                     </p>
                   </div>
                </div>
                
                <div className="flex flex-col gap-2">
                  <Button 
                    size="sm" 
                    variant={canAfford ? 'success' : 'secondary'}
                    disabled={!canAfford || redeemingId === reward.id}
                    onClick={() => handleRedeem(reward)}
                    className="min-w-[80px]"
                  >
                    {redeemingId === reward.id ? '...' : 'แลก'}
                  </Button>
                  <button onClick={() => handleDelete(reward.id)} className="text-xs text-slate-500 hover:text-red-400 underline">
                    ลบ
                  </button>
                </div>
             </div>
          );
        })}
      </div>
    </div>
  );
};