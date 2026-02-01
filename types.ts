
// Changed from Enum to number to support 1-10 scale
export type Difficulty = number;

export enum Topic {
  GRAMMAR = 'Grammar',
  VOCABULARY = 'Vocabulary',
  LISTENING = 'Listening',
  SPEAKING = 'Speaking'
}

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface Question {
  id: string;
  text: string;
  audioContent?: string; // Text to be spoken for Listening or target for Speaking
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface BattleRecord {
  id: string;
  date: string;
  topic: Topic;
  difficulty: Difficulty;
  situation?: string; // New: Record the scenario
  score: number;
  maxScore: number;
  questions: Question[]; // Save questions for review
}

export interface UserStats {
  xp: number;
  level: number;
  crystals: number;
  monstersDefeated: number;
  questionsAnswered: number;
  correctAnswers: number;
  streak: number;
  inventory: string[]; // List of unlocked avatar IDs
  avatar: string; // Current avatar ID
  gender: Gender;
  battleHistory: BattleRecord[]; // New: Archive of won battles
}

export interface GameState {
  currentHP: number;
  maxHP: number;
  monsterHP: number;
  monsterMaxHP: number;
  questions: Question[];
  currentQuestionIndex: number;
  isGameOver: boolean;
  isVictory: boolean;
}

// --- Multiplayer Types ---

export interface PvPPlayer {
  id: string;
  username: string;
  avatar: string;
  level: number;
  currentHP: number;
  maxHP: number;
  score: number;
}

export interface PvPGameState {
  roomId: string;
  me: PvPPlayer;
  opponent: PvPPlayer;
  questions: Question[];
  currentQuestionIndex: number;
  isGameOver: boolean;
  isVictory?: boolean;
  result: 'WIN' | 'LOSE' | 'DRAW' | null;
}

// -------------------------

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
  condition: (stats: UserStats) => boolean;
}

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  currentCount: number;
  rewardXP: number;
  rewardCrystals: number;
  isClaimed: boolean;
  type: 'BATTLE' | 'MONSTER' | 'CORRECT_ANSWER';
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  xp: number;
  level: number;
  avatar?: string;
  rank?: number;
}

export interface ShopItem {
  id: string;
  name: string;
  icon: string;
  price: number;
  description: string;
}

export interface CustomReward {
  id: string;
  title: string;
  cost: number;
  icon: string;
}
