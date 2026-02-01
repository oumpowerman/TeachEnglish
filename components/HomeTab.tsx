import React, { useMemo, useState } from 'react';
import { UserStats, Difficulty, Topic } from '../types';
import { Button } from './Button';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { SHOP_ITEMS } from './Shop';

interface HomeTabProps {
  stats: UserStats;
  onStartGame: (difficulty: Difficulty, topic: Topic, situation: string) => void;
  onStartPvP: () => void;
}

const TOPIC_CONFIG: Record<Topic, { label: string, icon: string, color: string }> = {
  [Topic.GRAMMAR]: { label: 'ไวยากรณ์ (Grammar)', icon: '📜', color: 'bg-purple-600 border-purple-400' },
  [Topic.VOCABULARY]: { label: 'คำศัพท์ (Vocab)', icon: '📖', color: 'bg-emerald-600 border-emerald-400' },
  [Topic.LISTENING]: { label: 'การฟัง (Listening)', icon: '🎧', color: 'bg-blue-600 border-blue-400' },
  [Topic.SPEAKING]: { label: 'การพูด (Speaking)', icon: '🎤', color: 'bg-rose-600 border-rose-400' }
};

// Common Real-life Scenarios
const SCENARIOS = [
  { id: 'General', label: 'ทั่วไป (General)', icon: '🌍' },
  { id: 'Ordering Food', label: 'สั่งอาหาร (Food)', icon: '🍔' },
  { id: 'Travel & Directions', label: 'เดินทาง (Travel)', icon: '✈️' },
  { id: 'Shopping', label: 'ซื้อของ (Shopping)', icon: '🛍️' },
  { id: 'Job Interview', label: 'สัมภาษณ์งาน (Job)', icon: '💼' },
  { id: 'At the Hotel', label: 'โรงแรม (Hotel)', icon: '🏨' },
  { id: 'Making Friends', label: 'ทำความรู้จัก (Social)', icon: '🤝' },
  { id: 'Hospital', label: 'โรงพยาบาล (Health)', icon: '🏥' },
  { id: 'Love & Dating', label: 'ความรัก (Dating)', icon: '💘' },
  { id: 'Custom', label: 'กำหนดเอง (Custom)', icon: '✍️' }, // Added Custom Option
];

const LEVEL_DEFINITIONS = [
  { level: 1, title: "Novice I", desc: "First Steps", color: "from-sky-400 to-blue-500", icon: "🌱" },
  { level: 2, title: "Novice II", desc: "Basic Phrases", color: "from-sky-500 to-blue-600", icon: "🐣" },
  { level: 3, title: "Apprentice I", desc: "Daily Life", color: "from-green-400 to-emerald-500", icon: "🪵" },
  { level: 4, title: "Apprentice II", desc: "Conversational", color: "from-green-500 to-emerald-600", icon: "⚔️" },
  { level: 5, title: "Warrior I", desc: "Tenses & Time", color: "from-yellow-400 to-orange-500", icon: "🛡️" },
  { level: 6, title: "Warrior II", desc: "Complex Ideas", color: "from-yellow-500 to-orange-600", icon: "🐴" },
  { level: 7, title: "Knight I", desc: "Opinions", color: "from-red-400 to-rose-500", icon: "🏰" },
  { level: 8, title: "Knight II", desc: "Professional", color: "from-red-500 to-rose-600", icon: "👑" },
  { level: 9, title: "Master", desc: "Advanced", color: "from-purple-500 to-indigo-600", icon: "🧙‍♂️" },
  { level: 10, title: "Legend", desc: "Native Level", color: "from-pink-500 to-fuchsia-600", icon: "🐲" },
];

export const HomeTab: React.FC<HomeTabProps> = ({ stats, onStartGame, onStartPvP }) => {
  const [selectedTopic, setSelectedTopic] = useState<Topic>(Topic.GRAMMAR);
  const [selectedSituation, setSelectedSituation] = useState<string>('General');
  const [customSituation, setCustomSituation] = useState<string>(''); // State for custom input
  const [viewLevel, setViewLevel] = useState<number>(1);

  const currentAvatar = SHOP_ITEMS.find(i => i.id === stats.avatar) || SHOP_ITEMS[0];

  const XP_PER_LEVEL = 500;
  const currentLevelXP = stats.xp % XP_PER_LEVEL;
  const progressPercent = (currentLevelXP / XP_PER_LEVEL) * 100;
  const xpNeeded = XP_PER_LEVEL - currentLevelXP;

  const levelMasteryXP = useMemo(() => {
    return (stats.battleHistory || [])
      .filter(record => record.difficulty === viewLevel)
      .reduce((sum, record) => sum + (record.score * 10), 0);
  }, [stats.battleHistory, viewLevel]);

  const dailyStats = useMemo(() => {
    const days = 7;
    const data = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const shortDate = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
      const score = (stats.battleHistory || [])
        .filter(record => record.date.startsWith(d.toISOString().split('T')[0]))
        .reduce((sum, record) => sum + record.score, 0);
      data.push({ date: shortDate, words: score });
    }
    return data;
  }, [stats.battleHistory]);

  const changeLevel = (direction: 'prev' | 'next') => {
    if (direction === 'prev' && viewLevel > 1) setViewLevel(v => v - 1);
    if (direction === 'next' && viewLevel < 10) setViewLevel(v => v + 1);
  };

  const handleStart = () => {
    let finalSituation = selectedSituation;
    if (selectedSituation === 'Custom') {
      if (!customSituation.trim()) return; // Validation
      finalSituation = customSituation.trim();
    }
    onStartGame(viewLevel, selectedTopic, finalSituation);
  };

  const currentLevelConfig = LEVEL_DEFINITIONS[viewLevel - 1];

  return (
    <div className="animate-in fade-in duration-500 space-y-8">
      
      {/* Hero Section */}
      <div className="flex flex-col items-center justify-center py-4 relative">
         <div className="absolute w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl animate-pulse -z-10"></div>
         <div className="relative animate-float cursor-pointer group mb-4">
            <div className="text-[7rem] filter drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] transform transition-transform group-hover:scale-110">
               {currentAvatar.icon}
            </div>
            <div className="absolute -bottom-2 w-full text-center">
               <span className="bg-slate-900/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold border border-slate-600 text-yellow-400 shadow-lg">
                  LV. {stats.level}
               </span>
            </div>
         </div>
         <div className="w-full max-w-xs px-4">
            <div className="flex justify-between text-[10px] text-slate-400 font-bold mb-1 uppercase tracking-wider">
               <span>EXP {currentLevelXP} / {XP_PER_LEVEL}</span>
               <span className="text-indigo-400">Next: {xpNeeded}</span>
            </div>
            <div className="h-4 bg-slate-900 rounded-full border border-slate-700 overflow-hidden relative shadow-inner">
               <div className="h-full bg-gradient-to-r from-indigo-600 via-purple-500 to-pink-500" style={{ width: `${progressPercent}%` }}></div>
            </div>
         </div>
      </div>

      {/* Main Game Setup */}
      <div className="bg-slate-800/80 backdrop-blur-md rounded-3xl p-6 border border-slate-700 shadow-xl">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <span>🗺️</span> เลือกภารกิจ (Select Mission)
        </h2>
        
        {/* Level Selector */}
        <div className="flex items-center justify-between mb-4">
           <button onClick={() => changeLevel('prev')} disabled={viewLevel === 1} className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center hover:bg-slate-600 disabled:opacity-30">◀</button>
           <div className="text-center">
             <span className="text-xs text-slate-400 uppercase font-bold">Level</span>
             <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300">{viewLevel}</div>
           </div>
           <button onClick={() => changeLevel('next')} disabled={viewLevel === 10} className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center hover:bg-slate-600 disabled:opacity-30">▶</button>
        </div>

        {/* Level Card */}
        <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${currentLevelConfig.color} p-1 shadow-lg transition-all mb-4`}>
           <div className="bg-slate-900/95 backdrop-blur-sm rounded-xl p-4 relative">
              <div className="flex justify-between items-start mb-4">
                 <div>
                    <h3 className="text-xl font-bold text-white">{currentLevelConfig.title}</h3>
                    <p className="text-slate-300 text-xs">{currentLevelConfig.desc}</p>
                 </div>
                 <div className="text-4xl">{currentLevelConfig.icon}</div>
              </div>

              {/* Skill Selector */}
              <label className="text-[10px] uppercase font-bold text-slate-500 mb-2 block">Skill Focus</label>
              <div className="grid grid-cols-4 gap-2 mb-4">
                   {Object.values(Topic).map((topic) => (
                      <button
                        key={topic}
                        onClick={() => setSelectedTopic(topic)}
                        className={`p-2 rounded-lg flex flex-col items-center justify-center border transition-all ${
                          selectedTopic === topic
                            ? `${TOPIC_CONFIG[topic].color} text-white shadow-lg scale-105`
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        <span className="text-lg mb-1">{TOPIC_CONFIG[topic].icon}</span>
                      </button>
                   ))}
              </div>

              {/* Scenario Selector */}
              <label className="text-[10px] uppercase font-bold text-slate-500 mb-2 block">Situation (สถานการณ์)</label>
              <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar mb-4">
                {SCENARIOS.map((scen) => (
                  <button
                    key={scen.id}
                    onClick={() => setSelectedSituation(scen.id)}
                    className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
                      selectedSituation === scen.id
                        ? 'bg-white text-slate-900 border-white shadow-lg'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    <span>{scen.icon}</span>
                    <span>{scen.label}</span>
                  </button>
                ))}
              </div>

              {/* Custom Input Field (Shows only when Custom is selected) */}
              {selectedSituation === 'Custom' && (
                <div className="mb-4 animate-in fade-in slide-in-from-top-2">
                  <label className="text-[10px] text-slate-400 mb-1 block ml-1">พิมพ์สถานการณ์ที่คุณอยากฝึก:</label>
                  <input 
                    type="text"
                    value={customSituation}
                    onChange={(e) => setCustomSituation(e.target.value)}
                    placeholder="Ex. เถียงกับแม่เรื่องไม่กินผัก, อธิบายแผนธุรกิจ..."
                    className="w-full bg-slate-800 border-2 border-indigo-500 rounded-xl p-3 text-white text-sm outline-none focus:ring-2 focus:ring-indigo-400/50"
                    autoFocus
                  />
                </div>
              )}

              <Button 
                size="lg" 
                className="w-full relative overflow-hidden group shadow-xl"
                onClick={handleStart}
                disabled={selectedSituation === 'Custom' && !customSituation.trim()}
              >
                <span className="relative z-10">Start Battle</span>
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
              </Button>
           </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-slate-800/80 backdrop-blur-md rounded-3xl p-5 border border-slate-700 shadow-xl h-64">
        <h3 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2">
          <span>📈</span> Learning Stats
        </h3>
        <ResponsiveContainer width="100%" height="85%">
          <AreaChart data={dailyStats}>
            <defs>
              <linearGradient id="colorWords" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#818cf8" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis dataKey="date" stroke="#94a3b8" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
            <YAxis hide />
            <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
            <Area type="monotone" dataKey="words" stroke="#818cf8" fill="url(#colorWords)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
};