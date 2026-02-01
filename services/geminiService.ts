import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Difficulty, Topic, Question } from "../types";

// Helper to safely get env vars
const getEnv = (key: string) => {
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      // @ts-ignore
      const val = import.meta.env[key] || import.meta.env[`VITE_${key}`];
      if (val) return val;
    }
  } catch (e) {}

  try {
    if (typeof process !== 'undefined' && process.env) {
      return process.env[key] || process.env[`REACT_APP_${key}`];
    }
  } catch (e) {}

  return undefined;
};

// Helper to clean key (Remove hidden characters/non-ASCII)
const sanitizeKey = (key: string | undefined | null): string => {
  if (!key) return '';
  // Remove whitespace and any non-ASCII characters (fixes 'String contains non ISO-8859-1 code point')
  return key.replace(/[^\x00-\x7F]/g, "").trim();
};

// Helper to get API Key safely (Priority: Env -> LocalStorage)
const getApiKey = (): string => {
  // 1. Check Env
  const envKey = getEnv('API_KEY');
  if (envKey) return sanitizeKey(envKey);
  
  // 2. Check Local Storage
  return sanitizeKey(localStorage.getItem('gemini_api_key'));
};

export const isGeminiConfigured = (): boolean => !!getApiKey();

export const saveGeminiKey = (key: string) => {
  if (!key) return;
  const cleanKey = sanitizeKey(key);
  localStorage.setItem('gemini_api_key', cleanKey);
  window.location.reload();
};

const questionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING, description: "The question text. For SPEAKING: The INSTRUCTION in Thai. For others: The question." },
          audioContent: { type: Type.STRING, description: "The English answer target/audio." },
          options: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Array of 4 possible answers." 
          },
          correctAnswerIndex: { type: Type.INTEGER, description: "The index (0-3) of the correct answer." },
          explanation: { type: Type.STRING, description: "Clear Thai explanation." }
        },
        required: ["text", "options", "correctAnswerIndex", "explanation"]
      }
    }
  }
};

export const generateBattleQuestions = async (
  difficulty: Difficulty,
  topic: Topic,
  count: number = 5,
  situation: string = 'General'
): Promise<Question[]> => {
  
  const apiKey = getApiKey();
  
  if (!apiKey) {
    return [{
      id: 'setup-error',
      text: "API Key Missing! Please configure your Gemini API Key in the settings.",
      options: ["Setup", "Cancel", "Retry", "Exit"],
      correctAnswerIndex: 0,
      explanation: "Go to settings to enter your Google Gemini API Key."
    }];
  }

  const ai = new GoogleGenAI({ apiKey });

  const levelMap: Record<number, string> = {
    1: "A1 (Novice)", 2: "A1 (Beginner)", 3: "A2 (Elementary)", 4: "A2 (Pre-Intermediate)",
    5: "B1 (Intermediate)", 6: "B1 (Upper-Intermediate)", 7: "B2 (Advanced)",
    8: "B2+ (Pro)", 9: "C1 (Expert)", 10: "C2 (Master)"
  };

  const levelDesc = levelMap[difficulty] || levelMap[2];

  const prompt = `
    Generate ${count} English questions for Thai students.
    Level: ${difficulty}/10 (${levelDesc}).
    Topic: ${topic}.
    Situation: "${situation}".
    
    Instructions:
    1. SPEAKING: 'text' is Thai instruction, 'audioContent' is English target.
    2. LISTENING: 'text' is "ฟังและเลือกคำแปล", 'audioContent' is English audio.
    3. OTHERS: Standard multiple choice.
    
    Format: JSON. Explanation MUST be in Thai.
  `;

  // List of models to try in order (Fallback mechanism)
  const modelsToTry = ['gemini-3-flash-preview', 'gemini-2.0-flash-exp', 'gemini-1.5-flash'];
  let lastError: any = null;

  for (const model of modelsToTry) {
    try {
      console.log(`Attempting to generate with model: ${model}`);
      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: questionSchema,
          systemInstruction: "You are an English teacher.",
          temperature: 0.75
        }
      });

      const text = response.text;
      if (!text) throw new Error(`Empty response from ${model}`);

      const data = JSON.parse(text);
      
      return data.questions.map((q: any, index: number) => ({
        ...q,
        id: `q-${Date.now()}-${index}`
      }));

    } catch (error) {
      console.warn(`Model ${model} failed:`, error);
      lastError = error;
      // Continue to next model in loop
    }
  }

  // If all models fail
  console.error("All models failed:", lastError);
  return [
    {
      id: 'fallback-1',
      text: `System Error: Could not generate questions. (${lastError?.message || 'Unknown Error'})`,
      options: ["Retry", "Check Key", "Wait", "Exit"],
      correctAnswerIndex: 0,
      explanation: "Please check your API Key quota or internet connection."
    }
  ];
};