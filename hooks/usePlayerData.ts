import { useState, useEffect, useCallback } from 'react';
import { UserStats, Achievement, DailyQuest } from '../types';
import { 
  getCurrentUser, 
  getUserProfile, 
  updateUserProfile, 
  signOut,
  isSupabaseConfigured 
} from '../services/supabaseService';

// --- CONSTANTS ---
const INITIAL_STATS: UserStats = {
  xp: 0,
  level: 1,
  crystals: 0,
  monstersDefeated: 0,
  questionsAnswered: 0,
  correctAnswers: 0,
  streak: 0,
  inventory: ['wizard'],
  avatar: 'wizard',
  gender: 'OTHER',
  battleHistory: []
};

const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: '1', name: 'Novice Slayer', description: 'Defeat 5 Monsters', icon: '🗡️', unlocked: false, condition: (s) => s.monstersDefeated >= 5 },
  { id: '2', name: 'Grammar Guardian', description: 'Answer 50 questions', icon: '🛡️', unlocked: false, condition: (s) => s.questionsAnswered >= 50 },
  { id: '3', name: 'Crystal Collector', description: 'Earn 100 crystals', icon: '💎', unlocked: false, condition: (s) => s.crystals >= 100 },
  { id: '4', name: 'Unstoppable', description: 'Reach a 10 day streak', icon: '🔥', unlocked: false, condition: (s) => s.streak >= 10 },
];

const INITIAL_QUESTS: DailyQuest[] = [
  { id: 'q1', title: 'นักรบฝึกหัด', description: 'ตอบคำถามให้ถูก 5 ข้อ', targetCount: 5, currentCount: 0, rewardXP: 50, rewardCrystals: 10, isClaimed: false, type: 'CORRECT_ANSWER' },
  { id: 'q2', title: 'ผู้พิชิต', description: 'กำจัดมอนสเตอร์ 1 ตัว', targetCount: 1, currentCount: 0, rewardXP: 100, rewardCrystals: 20, isClaimed: false, type: 'MONSTER' },
  { id: 'q3', title: 'การต่อสู้', description: 'เล่นโหมด Battle 3 ครั้ง', targetCount: 3, currentCount: 0, rewardXP: 75, rewardCrystals: 15, isClaimed: false, type: 'BATTLE' }
];

export const usePlayerData = () => {
  const [user, setUser] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [stats, setStats] = useState<UserStats>(INITIAL_STATS);
  const [achievements, setAchievements] = useState<Achievement[]>(INITIAL_ACHIEVEMENTS);
  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>(INITIAL_QUESTS);

  // Helper to update achievements based on stats
  const updateAchievements = useCallback((currentStats: UserStats) => {
    setAchievements(prev => prev.map(ach => ({
      ...ach,
      unlocked: ach.unlocked || ach.condition(currentStats)
    })));
  }, []);

  const checkSession = useCallback(async () => {
    if (!isSupabaseConfigured()) {
       setLoadingData(false);
       return false;
    }

    try {
      const currentUser = await getCurrentUser();
      if (currentUser) {
        const profile = await getUserProfile(currentUser.id);
        
        // Merge Supabase User with Profile Data
        const enhancedUser = {
            ...currentUser,
            user_metadata: {
                ...currentUser.user_metadata,
                username: profile?.username || currentUser.user_metadata?.username
            }
        };
        
        setUser(enhancedUser);
        
        if (profile) {
           const loadedStats: UserStats = {
            xp: profile.xp,
            level: profile.level,
            crystals: profile.crystals,
            monstersDefeated: profile.monstersDefeated,
            questionsAnswered: profile.questionsAnswered,
            correctAnswers: profile.correctAnswers,
            streak: profile.streak,
            inventory: profile.inventory || ['wizard'],
            avatar: profile.avatar || 'wizard',
            gender: profile.gender || 'OTHER',
            battleHistory: profile.battleHistory || []
          };
          setStats(loadedStats);
          updateAchievements(loadedStats);
        }
        return true;
      }
    } catch (e) {
      console.error("Session check failed", e);
    } finally {
      setLoadingData(false);
    }
    return false;
  }, [updateAchievements]);

  // Initial Check
  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Core Action: Update Stats & Sync to DB
  const updateStats = async (newStats: UserStats) => {
    setStats(newStats);
    updateAchievements(newStats);
    if (user) {
        await updateUserProfile(user.id, newStats);
    }
  };

  const claimQuest = async (questId: string) => {
    const quest = dailyQuests.find(q => q.id === questId);
    if (!quest || quest.isClaimed || quest.currentCount < quest.targetCount) return;

    const newStats = {
        ...stats,
        xp: stats.xp + quest.rewardXP,
        crystals: stats.crystals + quest.rewardCrystals
    };

    setDailyQuests(prev => prev.map(q => q.id === questId ? { ...q, isClaimed: true } : q));
    await updateStats(newStats);
  };

  const updateQuestProgress = (type: 'CORRECT_ANSWER' | 'MONSTER' | 'BATTLE', amount: number = 1) => {
    setDailyQuests(prev => prev.map(q => {
      if (q.type === type) {
         return { ...q, currentCount: Math.min(q.currentCount + amount, q.targetCount) };
      }
      return q;
    }));
  };

  const logout = async () => {
    await signOut();
    setUser(null);
    setStats(INITIAL_STATS);
  };

  return {
    user,
    loadingData,
    stats,
    achievements,
    dailyQuests,
    checkSession,
    updateStats,
    claimQuest,
    updateQuestProgress,
    logout,
    // Expose setters if needed for simpler logic, but prefer actions
    setDailyQuests 
  };
};