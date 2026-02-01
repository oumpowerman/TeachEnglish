import React from 'react';
import { DailyQuest } from '../types';
import { Button } from './Button';

interface DailyQuestsProps {
  quests: DailyQuest[];
  onClaim: (questId: string) => void;
}

export const DailyQuests: React.FC<DailyQuestsProps> = ({ quests, onClaim }) => {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
      <div className="bg-gradient-to-r from-orange-500 to-amber-500 p-6 rounded-3xl shadow-lg text-white mb-6 relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-2xl font-bold mb-1">ภารกิจประจำวัน</h2>
          <p className="opacity-90 text-sm">รีเซ็ตใน: 12 ชม. 30 นาที</p>
        </div>
        <div className="absolute right-0 top-0 text-9xl opacity-10 transform translate-x-4 -translate-y-4">
          📜
        </div>
      </div>

      <div className="space-y-4">
        {quests.map((quest) => {
          const progress = Math.min(100, (quest.currentCount / quest.targetCount) * 100);
          const isCompleted = quest.currentCount >= quest.targetCount;
          
          return (
            <div 
              key={quest.id} 
              className={`bg-slate-800/80 backdrop-blur border border-slate-700 rounded-2xl p-4 transition-all ${isCompleted && !quest.isClaimed ? 'border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.2)]' : ''}`}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-white flex items-center gap-2">
                    {quest.title}
                    {quest.isClaimed && <span className="text-emerald-400 text-xs bg-emerald-900/50 px-2 py-0.5 rounded-full">รับแล้ว</span>}
                  </h3>
                  <p className="text-slate-400 text-sm">{quest.description}</p>
                </div>
                <div className="flex flex-col items-end">
                   <div className="flex gap-2 text-xs font-bold mb-1">
                     <span className="text-yellow-400">+{quest.rewardXP} XP</span>
                     <span className="text-blue-400">+{quest.rewardCrystals} 💎</span>
                   </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400 font-bold">
                  <span>ความคืบหน้า</span>
                  <span>{Math.min(quest.currentCount, quest.targetCount)} / {quest.targetCount}</span>
                </div>
                <div className="h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                  <div 
                    className={`h-full transition-all duration-500 ${isCompleted ? 'bg-gradient-to-r from-yellow-400 to-orange-500' : 'bg-indigo-500'}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {isCompleted && !quest.isClaimed && (
                <Button 
                  onClick={() => onClaim(quest.id)} 
                  variant="success" 
                  size="sm" 
                  className="w-full mt-4 animate-bounce-short"
                >
                  รับรางวัล (Claim)
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};