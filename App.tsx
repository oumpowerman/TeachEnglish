import React, { useState, useEffect } from 'react';
import { generateBattleQuestions } from './services/geminiService';
import { Dashboard } from './components/Dashboard';
import { BattleScene } from './components/BattleScene';
import { AuthScreen } from './components/AuthScreen';
import { PvPLobby } from './components/PvPLobby';
import { PvPBattleScene } from './components/PvPBattleScene';
import { Difficulty, Topic, Question, BattleRecord } from './types';
import { Button } from './components/Button';
import { isSupabaseConfigured } from './services/supabaseService';
import { usePlayerData } from './hooks/usePlayerData';

enum Screen {
  AUTH,
  MENU,
  LOADING,
  GAME,
  REWARDS,
  PVP_LOBBY,
  PVP_GAME
}

const App: React.FC = () => {
  const { 
    user, 
    loadingData, 
    stats, 
    achievements, 
    dailyQuests, 
    checkSession, 
    updateStats, 
    claimQuest, 
    updateQuestProgress,
    logout 
  } = usePlayerData();

  const [screen, setScreen] = useState<Screen>(Screen.AUTH);
  
  const [currentQuestions, setCurrentQuestions] = useState<Question[]>([]);
  const [currentGameSettings, setCurrentGameSettings] = useState<{difficulty: Difficulty, topic: Topic, situation: string} | null>(null);
  const [lastGameResult, setLastGameResult] = useState<{victory: boolean, xpGained: number, crystalsGained: number} | null>(null);

  const [pvpRoomId, setPvpRoomId] = useState<string>('');
  const [pvpOpponent, setPvpOpponent] = useState<any>(null);
  const [isPvpHost, setIsPvpHost] = useState(false);

  useEffect(() => {
    if (!loadingData) {
      if (user) {
        if (screen === Screen.AUTH) setScreen(Screen.MENU);
      } else {
        if (isSupabaseConfigured()) setScreen(Screen.AUTH);
      }
    }
  }, [user, loadingData, screen]);

  const handleStartGame = async (difficulty: Difficulty, topic: Topic, situation: string = 'General') => {
    setScreen(Screen.LOADING);
    setCurrentGameSettings({ difficulty, topic, situation });
    const questions = await generateBattleQuestions(difficulty, topic, 5, situation);
    setCurrentQuestions(questions);
    setScreen(Screen.GAME);
  };

  const handleStartPvP = () => {
    if (!user) {
      alert("กรุณาเข้าสู่ระบบเพื่อเล่นโหมดออนไลน์");
      return;
    }
    setScreen(Screen.PVP_LOBBY);
  };

  const handlePvPMatchFound = (roomId: string, opponent: any, isHost: boolean) => {
    setPvpRoomId(roomId);
    setPvpOpponent(opponent);
    setIsPvpHost(isHost);
    setScreen(Screen.PVP_GAME);
  };

  const handlePvPGameEnd = async (victory: boolean) => {
    const xpReward = victory ? 150 : 50;
    const crystalReward = victory ? 30 : 5;

    setLastGameResult({
      victory,
      xpGained: xpReward,
      crystalsGained: crystalReward
    });

    const newStats = {
      ...stats,
      xp: stats.xp + xpReward,
      crystals: stats.crystals + crystalReward,
      questionsAnswered: stats.questionsAnswered + 10, 
    };
    
    await updateStats(newStats);
    setScreen(Screen.REWARDS);
  };

  const handleGameEnd = async (victory: boolean, correctCount: number) => {
    const baseXP = victory ? 100 : 25;
    const bonusXP = correctCount * 10;
    const totalXP = baseXP + bonusXP;
    const crystalsFound = victory ? Math.floor(Math.random() * 5) + 5 : 1;

    setLastGameResult({
      victory,
      xpGained: totalXP,
      crystalsGained: crystalsFound
    });

    // --- Streak Logic ---
    let newStreak = stats.streak;
    if (victory) {
       const today = new Date().toDateString();
       const lastBattle = stats.battleHistory.length > 0 ? new Date(stats.battleHistory[stats.battleHistory.length - 1].date).toDateString() : null;
       
       if (lastBattle !== today) {
          // Check if consecutive day
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          
          if (lastBattle === yesterday.toDateString()) {
             newStreak += 1;
          } else if (stats.battleHistory.length === 0) {
             newStreak = 1;
          } else {
             // Reset if skipped a day, OR logic to determine if it's a new streak
             // Simple version: If last played was NOT yesterday and NOT today, reset to 1
             newStreak = 1; 
          }
       }
       // If played today already, streak remains same
    }

    let updatedHistory = [...stats.battleHistory];
    if (victory && currentGameSettings) {
      const record: BattleRecord = {
        id: `battle-${Date.now()}`,
        date: new Date().toISOString(),
        topic: currentGameSettings.topic,
        difficulty: currentGameSettings.difficulty,
        situation: currentGameSettings.situation,
        score: correctCount,
        maxScore: currentQuestions.length,
        questions: currentQuestions 
      };
      if (updatedHistory.length >= 50) updatedHistory.shift();
      updatedHistory.push(record);
    }

    const newStats = {
      ...stats,
      xp: stats.xp + totalXP,
      crystals: stats.crystals + crystalsFound,
      monstersDefeated: victory ? stats.monstersDefeated + 1 : stats.monstersDefeated,
      questionsAnswered: stats.questionsAnswered + currentQuestions.length,
      correctAnswers: stats.correctAnswers + correctCount,
      level: Math.floor((stats.xp + totalXP) / 500) + 1,
      gender: stats.gender,
      battleHistory: updatedHistory,
      streak: newStreak
    };

    await updateStats(newStats);

    updateQuestProgress('CORRECT_ANSWER', correctCount);
    if (victory) updateQuestProgress('MONSTER', 1);
    updateQuestProgress('BATTLE', 1);

    setScreen(Screen.REWARDS);
  };

  const handleBackToMenu = () => {
    setScreen(Screen.MENU);
    setLastGameResult(null);
  };

  const handleLogout = async () => {
    await logout();
    setScreen(Screen.AUTH);
  };

  if (loadingData) {
     return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      
      {screen === Screen.AUTH && (
        <AuthScreen onLoginSuccess={checkSession} />
      )}

      {screen !== Screen.AUTH && (
        <>
          <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
            <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
              <div className="flex items-center gap-2 cursor-pointer" onClick={() => screen !== Screen.GAME && setScreen(Screen.MENU)}>
                <div className="bg-indigo-600 p-2 rounded-lg text-xl shadow-lg shadow-indigo-500/30">🏰</div>
                <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-300">
                  LingoQuest
                </span>
              </div>
              {screen === Screen.MENU && (
                <button onClick={handleLogout} className="text-xs text-slate-400 hover:text-white border border-slate-700 px-3 py-1 rounded-lg">
                  Sign Out
                </button>
              )}
            </div>
          </nav>

          <main className={`h-full ${screen === Screen.MENU ? 'h-screen overflow-hidden' : 'h-[calc(100vh-64px)] overflow-y-auto'}`}>
            
            {screen === Screen.MENU && (
              <Dashboard 
                stats={stats} 
                onStartGame={handleStartGame}
                onStartPvP={handleStartPvP}
                achievements={achievements} 
                dailyQuests={dailyQuests}
                onClaimQuest={claimQuest}
                user={user}
                onUpdateStats={updateStats}
              />
            )}

            {screen === Screen.LOADING && (
              <div className="flex flex-col items-center justify-center h-full space-y-6">
                <div className="relative">
                  <div className="w-24 h-24 border-8 border-slate-800 border-t-indigo-500 rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center text-4xl animate-pulse">🔮</div>
                </div>
                <h2 className="text-2xl font-bold text-slate-300 animate-pulse">กำลังอัญเชิญมอนสเตอร์...</h2>
                <p className="text-slate-500">สร้างโจทย์ภาษาอังกฤษด้วย AI</p>
                {currentGameSettings?.situation && (
                   <div className="bg-slate-800 px-4 py-2 rounded-lg text-sm text-indigo-400 border border-slate-700">
                      Scenario: {currentGameSettings.situation}
                   </div>
                )}
              </div>
            )}

            {screen === Screen.GAME && (
              <BattleScene 
                questions={currentQuestions} 
                monsterType="Goblin" 
                situation={currentGameSettings?.situation || 'General'}
                avatarId={stats.avatar}
                onGameEnd={handleGameEnd}
                onExit={handleBackToMenu}
              />
            )}

            {screen === Screen.PVP_LOBBY && user && (
              <PvPLobby 
                user={user}
                userStats={stats}
                onMatchFound={handlePvPMatchFound}
                onCancel={handleBackToMenu}
              />
            )}

            {screen === Screen.PVP_GAME && user && (
              <PvPBattleScene
                roomId={pvpRoomId}
                isHost={isPvpHost}
                user={user}
                userStats={stats}
                opponentInfo={pvpOpponent}
                onGameEnd={handlePvPGameEnd}
                onExit={handleBackToMenu}
              />
            )}

            {screen === Screen.REWARDS && lastGameResult && (
              <div className="flex flex-col items-center justify-center h-full p-4 animate-in zoom-in duration-500">
                <div className="max-w-md w-full bg-slate-800 rounded-3xl p-8 border border-slate-700 shadow-2xl text-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                  <div className="text-6xl mb-6 animate-bounce-short">{lastGameResult.victory ? '🎁' : '🩹'}</div>
                  <h2 className="text-3xl font-bold text-white mb-2">{lastGameResult.victory ? 'ภารกิจสำเร็จ!' : 'ล่าถอย!'}</h2>
                  <p className="text-slate-400 text-sm mb-4">
                     {lastGameResult.victory ? 'บันทึกบทเรียนลงคัมภีร์เรียบร้อยแล้ว' : 'พยายามใหม่อีกครั้งนะ'}
                  </p>
                  <div className="grid grid-cols-2 gap-4 mb-8 mt-6">
                    <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700 flex flex-col items-center">
                       <span className="text-yellow-400 text-2xl mb-1">✨</span>
                       <span className="text-xl font-bold text-white">+{lastGameResult.xpGained}</span>
                    </div>
                    <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700 flex flex-col items-center">
                       <span className="text-blue-400 text-2xl mb-1">💎</span>
                       <span className="text-xl font-bold text-white">+{lastGameResult.crystalsGained}</span>
                    </div>
                  </div>
                  <Button onClick={handleBackToMenu} className="w-full" size="lg">กลับสู่หมู่บ้าน</Button>
                </div>
              </div>
            )}
          </main>
        </>
      )}
    </div>
  );
};

export default App;