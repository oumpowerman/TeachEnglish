import React, { useState, useEffect, useRef } from 'react';
import { GameState, Question } from '../types';
import { Button } from './Button';
import { useSpeech } from '../hooks/useSpeech';
import { SHOP_ITEMS } from './Shop';

interface BattleSceneProps {
  questions: Question[];
  monsterType: string;
  situation: string;
  avatarId: string; // Receive avatar ID from parent instead of Hook
  onGameEnd: (victory: boolean, correctCount: number) => void;
  onExit: () => void;
}

const MONSTER_EMOJIS = ['🐲', '👾', '🧟', '🧛', '🧙‍♀️', '🤖', '👹'];
const BG_GRADIENTS = [
  'from-slate-900 via-purple-900 to-slate-900',
  'from-slate-900 via-blue-900 to-slate-900',
  'from-slate-900 via-emerald-900 to-slate-900'
];

export const BattleScene: React.FC<BattleSceneProps> = ({ questions, monsterType, situation, avatarId, onGameEnd, onExit }) => {
  // Use passed prop for avatar to avoid Hook duplication
  const myAvatar = SHOP_ITEMS.find(i => i.id === avatarId)?.icon || '🧙‍♂️';

  const [gameState, setGameState] = useState<GameState>({
    currentHP: 3,
    maxHP: 3,
    monsterHP: questions.length,
    monsterMaxHP: questions.length,
    questions: questions,
    currentQuestionIndex: 0,
    isGameOver: false,
    isVictory: false
  });

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState<'correct' | 'incorrect' | null>(null);
  const [shaking, setShaking] = useState(false);
  const [attacking, setAttacking] = useState(false);
  const [monsterHit, setMonsterHit] = useState(false);
  const [bgGradient] = useState(() => BG_GRADIENTS[Math.floor(Math.random() * BG_GRADIENTS.length)]);
  const [monsterEmoji] = useState(() => MONSTER_EMOJIS[Math.floor(Math.random() * MONSTER_EMOJIS.length)]);

  const { isListening, transcript, isPlayingAudio, startListening, speakText, resetTranscript } = useSpeech();
  const questionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (gameState.isGameOver) {
      const timer = setTimeout(() => {
        onGameEnd(gameState.isVictory, gameState.monsterMaxHP - gameState.monsterHP);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [gameState.isGameOver, gameState.isVictory, onGameEnd, gameState.monsterMaxHP, gameState.monsterHP]);

  // Speaking Construction Mode Logic
  const checkSpeakingAnswer = (spokenText: string) => {
    const currentQ = gameState.questions[gameState.currentQuestionIndex];
    if (!currentQ) return; // Guard clause

    const target = currentQ.audioContent || "";
    
    // Normalize logic
    const cleanSpoken = spokenText.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
    const cleanTarget = target.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();

    // Calculate similarity simply (contains or is contained) or exact match
    const isMatch = cleanSpoken === cleanTarget || 
                    (cleanTarget.length > 5 && cleanSpoken.includes(cleanTarget)) || 
                    (cleanSpoken.length > 5 && cleanTarget.includes(cleanSpoken));

    if (isMatch) handleCorrect();
    else handleIncorrect();
  };

  const handleCorrect = () => {
    setShowResult('correct');
    speakText("Correct!"); // Feedback
    setAttacking(true);
    setTimeout(() => {
        setAttacking(false);
        setMonsterHit(true); 
        setTimeout(() => setMonsterHit(false), 500);
    }, 400);
  };

  const handleIncorrect = () => {
    setShowResult('incorrect');
    setShaking(true);
    setTimeout(() => setShaking(false), 500);
  };

  const handleAnswer = (index: number) => {
    if (showResult !== null) return;
    setSelectedOption(index);

    const currentQ = gameState.questions[gameState.currentQuestionIndex];
    if (index === currentQ.correctAnswerIndex) handleCorrect();
    else handleIncorrect();
  };

  const handleNext = () => {
    if (showResult === null) return;
    const isCorrect = showResult === 'correct';
    
    setGameState(prev => {
      const newMonsterHP = isCorrect ? prev.monsterHP - 1 : prev.monsterHP;
      const newPlayerHP = !isCorrect ? prev.currentHP - 1 : prev.currentHP;
      const nextIndex = prev.currentQuestionIndex + 1;
      
      const victory = newMonsterHP === 0;
      const defeat = newPlayerHP === 0;
      const outOfQuestions = nextIndex >= prev.questions.length;
      
      let isOver = victory || defeat || outOfQuestions;
      if (outOfQuestions && newMonsterHP > 0) isOver = true; 

      return {
        ...prev,
        monsterHP: newMonsterHP,
        currentHP: newPlayerHP,
        currentQuestionIndex: nextIndex,
        isGameOver: isOver,
        isVictory: victory
      };
    });

    setSelectedOption(null);
    setShowResult(null);
    resetTranscript();
  };

  // --- FIX: Move Game Over check BEFORE accessing currentQuestion ---
  if (gameState.isGameOver) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-in zoom-in duration-500">
        <div className="text-9xl mb-4 animate-bounce">
          {gameState.isVictory ? '🏆' : '💀'}
        </div>
        <h2 className={`text-4xl font-extrabold mb-4 ${gameState.isVictory ? 'text-yellow-400' : 'text-red-500'}`}>
          {gameState.isVictory ? 'ชนะแล้ว!' : 'พ่ายแพ้!'}
        </h2>
        <p className="text-xl text-slate-300 mb-8 font-light">
          {gameState.isVictory ? "Level Up! ภารกิจสำเร็จ" : "พยายามใหม่อีกครั้งนะ"}
        </p>
      </div>
    );
  }

  const currentQuestion = gameState.questions[gameState.currentQuestionIndex];
  
  // Guard against undefined question if state updates are pending or index is out of sync
  if (!currentQuestion) {
    return <div className="flex items-center justify-center h-full text-white">Loading next question...</div>;
  }
  
  // Logic to determine mode
  const hasOptions = currentQuestion.options && currentQuestion.options.length === 4 && currentQuestion.options[0] !== '-';
  const isSpeakingMode = !hasOptions && !!currentQuestion.audioContent; 
  const isListeningMode = hasOptions && currentQuestion.text.includes("ฟัง");

  return (
    <div className="h-full flex flex-col max-w-2xl mx-auto relative overflow-hidden">
      
      {/* HUD */}
      <div className="bg-slate-900/90 backdrop-blur p-4 rounded-b-3xl border-b border-slate-700 flex justify-between items-center z-10 sticky top-0 shadow-lg">
        <Button variant="outline" size="sm" onClick={onExit} className="text-xs px-3 py-1 border-red-900/50 text-red-400 hover:bg-red-900/20">ออก</Button>
        <div className="flex flex-col items-center">
           <div className="text-[10px] uppercase text-slate-400 font-bold tracking-widest">Situation</div>
           <div className="font-bold text-white text-sm bg-indigo-600/50 px-3 py-0.5 rounded-full border border-indigo-500/30">
             {situation}
           </div>
        </div>
        <div className="w-10"></div>
      </div>

      {/* Battle Visuals */}
      <div className="h-64 flex items-end justify-between px-8 pb-4 relative">
         <div className={`flex flex-col items-center transition-all duration-300 ${attacking ? 'animate-attack-right' : 'animate-float'} ${shaking ? 'shake opacity-80' : ''}`}>
            <div className="flex mb-2 space-x-0.5 bg-black/40 p-1 rounded-full">
               {[...Array(gameState.maxHP)].map((_, i) => (
                 <div key={i} className={`w-3 h-3 rounded-full ${i < gameState.currentHP ? 'bg-green-500' : 'bg-red-900'}`} />
               ))}
            </div>
            <div className="text-6xl filter drop-shadow-[0_0_10px_rgba(99,102,241,0.5)]">{myAvatar}</div>
         </div>

         <div className={`flex flex-col items-center transition-all duration-200 ${monsterHit ? 'shake opacity-70 scale-90 brightness-200' : 'animate-float'}`} style={{animationDelay: '1s'}}>
            <div className="w-24 h-2 bg-slate-800 rounded-full mb-2 border border-slate-600 overflow-hidden">
               <div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${(gameState.monsterHP / gameState.monsterMaxHP) * 100}%` }} />
            </div>
            <div className="text-6xl filter drop-shadow-[0_0_10px_rgba(239,68,68,0.5)] transform scale-x-[-1]">{monsterEmoji}</div>
         </div>
      </div>

      {/* Question Card */}
      <div className="flex-1 flex flex-col p-4 overflow-y-auto">
        <div ref={questionRef} className="w-full bg-slate-800/95 backdrop-blur-xl rounded-3xl p-6 border border-slate-600 shadow-2xl animate-in slide-in-from-bottom-10 fade-in duration-500 flex-1 flex flex-col justify-center">
          
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
               <span className="bg-slate-700 text-slate-300 text-[10px] font-bold px-2 py-1 rounded inline-block uppercase tracking-wider">
                 Q {gameState.currentQuestionIndex + 1} / {gameState.questions.length}
               </span>
               {isSpeakingMode && <span className="text-xs text-rose-300 font-bold bg-rose-900/30 px-2 py-1 rounded border border-rose-700 animate-pulse">🎙️ Speaking Challenge</span>}
               {isListeningMode && <span className="text-xs text-emerald-300 font-bold bg-emerald-900/30 px-2 py-1 rounded">👂 Listening</span>}
            </div>
            
            <div className="flex items-start gap-2">
              <h3 className="text-lg md:text-xl font-bold text-white leading-relaxed mb-4 flex-1">
                {currentQuestion.text}
              </h3>
              
              {/* TTS Button for ALL modes (except Listening where it's the main interaction) */}
              {!isListeningMode && currentQuestion.audioContent && !isSpeakingMode && (
                 <button 
                   onClick={() => speakText(currentQuestion.audioContent!)}
                   disabled={isPlayingAudio}
                   className="p-2 bg-slate-700 rounded-full hover:bg-slate-600 transition-colors text-lg shadow"
                   title="Play Sound"
                 >
                   🔊
                 </button>
              )}
            </div>

            {/* Speaking Construction UI */}
            {isSpeakingMode && (
              <div className="text-center mb-6 bg-slate-900/50 p-4 rounded-2xl border border-slate-700">
                <div className="text-indigo-300 text-sm mb-4 font-bold">
                  พูดประโยคภาษาอังกฤษให้ตรงกับโจทย์
                </div>
                {showResult === null && (
                  <button 
                    onClick={() => startListening(checkSpeakingAnswer)}
                    disabled={isListening}
                    className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto text-3xl transition-all shadow-xl ${
                      isListening ? 'bg-red-500 animate-pulse ring-4 ring-red-500/30 scale-110' : 'bg-indigo-600 hover:bg-indigo-500 hover:scale-105'
                    }`}
                  >
                    {isListening ? '⏹️' : '🎙️'}
                  </button>
                )}
                <div className="h-8 mt-2 flex items-center justify-center">
                    {isListening && <span className="text-xs text-red-400 animate-pulse">กำลังฟัง...</span>}
                </div>

                {transcript && (
                  <div className="mt-2 bg-black/40 p-3 rounded-lg border border-white/10">
                    <p className="text-xs text-slate-400 mb-1">คุณพูดว่า:</p>
                    <p className="text-white italic text-lg">"{transcript}"</p>
                  </div>
                )}
              </div>
            )}

            {/* Listening UI */}
            {isListeningMode && currentQuestion.audioContent && (
               <div className="flex justify-center mb-6">
                 <button 
                   onClick={() => speakText(currentQuestion.audioContent!)}
                   disabled={isPlayingAudio}
                   className={`px-8 py-5 rounded-2xl flex items-center gap-3 transition-all ${
                     isPlayingAudio ? 'bg-emerald-600 scale-95' : 'bg-emerald-500 hover:bg-emerald-400 shadow-xl shadow-emerald-500/20 hover:-translate-y-1'
                   }`}
                 >
                   <span className="text-3xl">{isPlayingAudio ? '🔊' : '▶️'}</span>
                   <span className="font-bold text-white text-lg">{isPlayingAudio ? 'Playing...' : 'ฟังเสียง'}</span>
                 </button>
               </div>
            )}
          </div>

          {/* Options (For Non-Speaking) */}
          {hasOptions && (
            <div className="grid gap-3">
              {currentQuestion.options.map((option, idx) => {
                let btnClass = "text-left transition-all p-3 rounded-xl border-2 font-medium text-slate-200 bg-slate-900/50 border-slate-700 hover:bg-slate-700 active:scale-95";
                if (showResult !== null) {
                  if (idx === currentQuestion.correctAnswerIndex) btnClass = "text-left p-3 rounded-xl border-2 font-bold bg-emerald-900/80 border-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.5)]";
                  else if (idx === selectedOption) btnClass = "text-left p-3 rounded-xl border-2 font-bold bg-red-900/80 border-red-500 text-white opacity-80";
                  else btnClass = "text-left p-3 rounded-xl border-2 bg-slate-900/30 border-slate-800 text-slate-600 opacity-50";
                }
                return <button key={idx} onClick={() => handleAnswer(idx)} disabled={showResult !== null} className={btnClass}>{option}</button>;
              })}
            </div>
          )}

          {/* Result & Explanation */}
          {showResult !== null && (
            <div className={`mt-4 p-4 rounded-xl border ${showResult === 'correct' ? 'bg-emerald-900/30 border-emerald-800' : 'bg-red-900/30 border-red-800'} animate-in fade-in zoom-in duration-300`}>
              <div className="flex items-start gap-3">
                 <div className={`text-2xl ${showResult === 'correct' ? 'text-emerald-400' : 'text-red-400'}`}>{showResult === 'correct' ? '✓' : '✗'}</div>
                 <div className="flex-1">
                   <p className={`font-bold ${showResult === 'correct' ? 'text-emerald-400' : 'text-red-400'}`}>{showResult === 'correct' ? 'ยอดเยี่ยม!' : 'พลาดแล้ว!'}</p>
                   {currentQuestion.audioContent && (
                      <div className="mt-2">
                          <p className="text-xs text-slate-400 mb-1">เฉลย:</p>
                          <p className="text-sm text-yellow-200 font-mono bg-black/20 p-2 rounded inline-block border border-yellow-500/20">
                            "{currentQuestion.audioContent}"
                          </p>
                      </div>
                   )}
                   <p className="text-sm text-slate-300 mt-2">{currentQuestion.explanation}</p>
                 </div>
              </div>
              <Button onClick={handleNext} className="w-full mt-4" variant={showResult === 'correct' ? 'success' : 'secondary'}>
                {gameState.currentQuestionIndex === gameState.questions.length - 1 ? 'จบการต่อสู้' : 'ข้อต่อไป'}
              </Button>
            </div>
          )}
        </div>
      </div>
      
      <div className={`fixed inset-0 -z-10 bg-gradient-to-br ${bgGradient} opacity-50`}></div>
      <div className="fixed inset-0 -z-10 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
    </div>
  );
};