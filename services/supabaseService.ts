import { createClient } from '@supabase/supabase-js';
import { LeaderboardEntry, UserStats, Gender } from '../types';

// 🔴🔴🔴 HARDCODE YOUR KEYS HERE (ใส่ URL และ Key ตรงนี้ถ้า .env ใช้ไม่ได้) 🔴🔴🔴
const HARDCODED_SUPABASE_URL = "https://axxvrrzdiyymtcocwaoh.supabase.co"; 
const HARDCODED_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4eHZycnpkaXl5bXRjb2N3YW9oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk4NDM3NDEsImV4cCI6MjA4NTQxOTc0MX0.Lplc5IhP1uDraj3qRaofhkkX4MfuikLb26WpmeDYDLg";

// Helper to safely get env vars (Supports both Vite and Standard Process)
const getEnv = (key: string) => {
  try {
    // 1. Vite Support (import.meta.env)
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      // @ts-ignore
      const val = import.meta.env[key] || import.meta.env[`VITE_${key}`];
      if (val) return val;
    }
  } catch (e) {}

  try {
    // 2. Node/Webpack Support
    if (typeof process !== 'undefined' && process.env) {
      return process.env[key] || process.env[`REACT_APP_${key}`];
    }
  } catch (e) {}

  return undefined;
};

// Priority: 1. Hardcoded -> 2. Environment Variable -> 3. LocalStorage (Fallback UI)
const supabaseUrl = HARDCODED_SUPABASE_URL || getEnv('SUPABASE_URL') || localStorage.getItem('sb_url') || '';
const supabaseKey = HARDCODED_SUPABASE_KEY || getEnv('SUPABASE_KEY') || localStorage.getItem('sb_key') || '';

// Helper to check if Supabase is configured
export const isSupabaseConfigured = () => !!(supabaseUrl && supabaseKey);

// Safe initialization
export let supabase: any = null;
try {
  if (isSupabaseConfigured()) {
    supabase = createClient(supabaseUrl, supabaseKey);
  }
} catch (error) {
  console.error("Supabase init failed:", error);
}

export const saveSupabaseConfig = (url: string, key: string) => {
  if (!url || !key) return;
  localStorage.setItem('sb_url', url);
  localStorage.setItem('sb_key', key);
  window.location.reload(); // Reload to re-initialize supabase client
};

export const clearSupabaseConfig = () => {
  localStorage.removeItem('sb_url');
  localStorage.removeItem('sb_key');
  window.location.reload();
};

// --- AUTHENTICATION ---

export const signUp = async (
  email: string, 
  password: string, 
  username: string, 
  gender: Gender, 
  avatar: string
) => {
  if (!supabase) throw new Error("Supabase not configured");
  
  // 1. Create Auth User
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { 
        username, // Keep metadata for future reference
        gender,
        avatar
      } 
    }
  });

  if (error) {
    // Re-throw with original message to catch in UI
    throw error;
  }

  // 2. Manually Create Profile Row (Safety fallback if SQL Trigger is missing)
  if (data.user) {
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
         id: data.user.id,
         username: username,
         gender: gender,
         avatar: avatar,
         xp: 0,
         level: 1,
         crystals: 0,
         monsters_defeated: 0,
         questions_answered: 0,
         correct_answers: 0,
         streak: 0,
         inventory: ['wizard'],
         battle_history: [],
         updated_at: new Date().toISOString()
      }, { onConflict: 'id' }); // Avoid error if trigger already created it

    if (profileError) {
      console.warn("Manual profile creation warning (might be handled by trigger):", profileError);
    }
  }

  return data;
};

export const signIn = async (email: string, password: string) => {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  if (error) throw error;
  return data;
};

export const signOut = async () => {
  if (!supabase) return;
  await supabase.auth.signOut();
};

export const getCurrentUser = async () => {
  if (!supabase) return null;
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user || null;
};

// --- DATA PERSISTENCE ---

export const getUserProfile = async (userId: string): Promise<UserStats & { username: string } | null> => {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error("Error fetching profile:", error);
    // If profile is missing but user exists, return default stats to prevent crash
    return {
      username: 'Hero',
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
  }

  // Map DB columns to UserStats object
  return {
    username: data.username,
    xp: data.xp,
    level: data.level,
    crystals: data.crystals,
    monstersDefeated: data.monsters_defeated,
    questionsAnswered: data.questions_answered,
    correctAnswers: data.correct_answers,
    streak: data.streak,
    inventory: data.inventory || ['wizard'], 
    avatar: data.avatar || 'wizard',
    gender: data.gender || 'OTHER',
    battleHistory: data.battle_history || []
  };
};

export const updateUserProfile = async (userId: string, stats: UserStats) => {
  if (!supabase) return;

  const { error } = await supabase
    .from('profiles')
    .update({
      xp: stats.xp,
      level: stats.level,
      crystals: stats.crystals,
      monsters_defeated: stats.monstersDefeated,
      questions_answered: stats.questionsAnswered,
      correct_answers: stats.correctAnswers,
      streak: stats.streak,
      inventory: stats.inventory,
      avatar: stats.avatar,
      gender: stats.gender,
      battle_history: stats.battleHistory, // Sync history
      last_played: new Date().toISOString()
    })
    .eq('id', userId);

  if (error) console.error("Error saving progress:", error);
};

export const updateUsername = async (userId: string, newUsername: string) => {
  if (!supabase) return;
  
  const { error } = await supabase
    .from('profiles')
    .update({ username: newUsername })
    .eq('id', userId);
    
  if (error) throw error;
};

// --- LEADERBOARD ---

export const fetchLeaderboard = async (): Promise<LeaderboardEntry[]> => {
  if (!supabase) return []; // Return empty if no DB

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, xp, level, avatar')
      .order('xp', { ascending: false })
      .limit(20);

    if (error) throw error;
    
    return data.map((entry: any, index: number) => ({
      ...entry,
      rank: index + 1
    }));
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return [];
  }
};