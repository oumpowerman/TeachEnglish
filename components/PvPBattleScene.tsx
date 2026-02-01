import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../services/supabaseService';
import { Question, PvPPlayer, Difficulty, Topic } from '../types';
import { generateBattleQuestions } from '../services/geminiService';
import { SHOP_ITEMS } from './Shop';
import { Button } from './Button';

interface PvPBattleSceneProps {
  roomId: string;
  isHost: boolean;
  user: any;
  userStats: any;
  opponentInfo: any;
  onGameEnd: (victory: boolean) => void;
  onExit: () => void;
}

export const PvPBattleScene: React.FC<PvPBattleSceneProps> = ({
  roomId,
  isHost,
  user,
  userStats,
  opponentInfo,
  onGameEnd,
  onExit
}) => {
  // Game State
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const [result, setResult] = useState<'WIN' | 'LOSE' | null>(null);

  // Player States
  const [myHP, setMyHP] = useState(100);
  const [opHP, setOpHP] = useState(100);
  const [myScore, setMyScore] = useState(0);
  
  // UI States
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState<'correct' | 'incorrect' | null>(null);
  const [opHit, setOpHit] = useState(false);
  const [meHit, setMeHit] = useState(false);

  const channelRef = useRef<any>(null);

  // Load Avatars
  const myAvatarItem = SHOP_ITEMS.find(i => i.id === userStats.avatar) || SHOP_ITEMS[0];
  const opAvatarItem = SHOP_ITEMS.find(i => i.id === opponentInfo.avatar) || SHOP_ITEMS[0];

  useEffect(() => {
    if (!supabase) return;

    const channel = supabase.channel(`room-${roomId}`, {
       config: {
           broadcast: { self: false } // Don't receive own messages
       }
    });

    channelRef.current = channel;

    channel
      .on('broadcast', { event: 'game_start' }, (payload) => {
        if (!isHost) {
          setQuestions(payload.payload.questions);
          setLoading(false);
          setGameStarted(true);
        }
      })
      .on('broadcast', { event: 'damage' }, (payload) => {
         // Opponent dealt damage to me
         setMyHP(prev => Math.max(0, prev - payload.payload.amount));
         setMeHit(true);
         setTimeout(() => setMeHit(false), 500);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && isHost) {
          // Host generates questions - PvP uses fixed difficulty 5 (Intermediate) for fairness
          const q = await generateBattleQuestions(5, Topic.VOCABULARY, 10);
          setQuestions(q);
          setLoading(false);
          setGameStarted(true);
          // Broadcast to guest
          setTimeout(() => {
              channel.send({
                type: 'broadcast',
                event: 'game_start',
                payload: { questions: q }
              });
          }, 1000);
        }
      });

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [roomId, isHost]);

  // Check Win/Loss Condition
  useEffect(() => {
    if (result) return;

    if (myHP <= 0) {
      setResult('LOSE');
      setTimeout(() => onGameEnd(false), 3000);
    } else if (opHP <= 0) {
      setResult('WIN');
      setTimeout(() => onGameEnd(true), 3000);
    }
  }, [myHP, opHP, result, onGameEnd]);

  const handleAnswer = (index: number) => {
    if (showResult !== null || !gameStarted) return;
    setSelectedOption(index);

    const currentQ = questions[currentIndex];
    const isCorrect = index === currentQ.correctAnswerIndex;

    if (isCorrect) {
      setShowResult('correct');
      const damage = 20; // Fixed damage per correct answer
      setOpHP(prev => Math.max(0, prev - damage));
      setOpHit(true);
      setTimeout(() => setOpHit(false), 500);
      setMyScore(s => s + 100);
      
      // Send damage to opponent
      channelRef.current?.send({
        type: 'broadcast',
        event: 'damage',
        payload: { amount: damage }
      });

    } else {
      setShowResult('incorrect');
      // Penalty? Maybe self damage or just delay
      setMeHit(true);
      setTimeout(() => setMeHit(false), 500);
    }

    // Auto next question after delay
    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSelectedOption(null);
        setShowResult(null);
      } else {
        // Ran out of questions - Decide by HP
        if (myHP > opHP) { setResult('WIN'); onGameEnd(true); }
        else { setResult('LOSE'); onGameEnd(false); }
      }
    }, 1500);
  };

  if (loading) {
     return <div className="flex items-center justify-center h-full text-white animate-pulse">Waiting for host / Generating Questions...</div>;
  }

  if (result) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-in zoom-in duration-500">
        <div className="text-9xl mb-4 animate-bounce">
          {result === 'WIN' ? '👑' : '💀'}
        </div>
        <h2 className={`text-5xl font-extrabold mb-4 ${result === 'WIN' ? 'text-yellow-400' : 'text-red-500'}`}>
          {result === 'WIN' ? 'VICTORY!' : 'DEFEATED!'}
        </h2>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="h-full flex flex-col max-w-2xl mx-auto relative overflow-hidden">
      
      {/* VS Header */}
      <div className="flex justify-between items-center p-4 bg-slate-900/90 border-b border-slate-700">
         {/* Me */}
         <div className={`flex flex-col items-center w-1/3 transition-transform ${meHit ? 'shake bg-red-900/50 rounded-lg' : ''}`}>
            <div className="text-3xl mb-1">{myAvatarItem.icon}</div>
            <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden border border-slate-600">
               <div className="bg-emerald-500 h-full transition-all duration-300" style={{width: `${myHP}%`}}></div>
            </div>
            <span className="text-xs font-bold text-white mt-1">You</span>
         </div>

         <div className="text-2xl font-black text-red-500 italic">VS</div>

         {/* Opponent */}
         <div className={`flex flex-col items-center w-1/3 transition-transform ${opHit ? 'shake bg-red-900/50 rounded-lg' : ''}`}>
            <div className="text-3xl mb-1">{opAvatarItem.icon}</div>
            <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden border border-slate-600">
               <div className="bg-red-500 h-full transition-all duration-300" style={{width: `${opHP}%`}}></div>
            </div>
            <span className="text-xs font-bold text-white mt-1">{opponentInfo.username}</span>
         </div>
      </div>

      {/* Battle Area */}
      <div className="flex-1 p-4 flex flex-col justify-center">
         
         <div className="w-full bg-slate-800/95 backdrop-blur-xl rounded-3xl p-6 border border-slate-600 shadow-2xl relative">
            {/* Question Info */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-900 text-slate-400 text-[10px] px-3 py-1 rounded-full border border-slate-700">
               Question {currentIndex + 1} / {questions.length}
            </div>

            <h3 className="text-lg md:text-xl font-bold text-white leading-relaxed mb-6 text-center mt-2">
              {currentQ.text}
            </h3>

            {/* Options */}
            <div className="grid gap-3">
              {currentQ.options.map((option, idx) => {
                let btnClass = "text-left transition-all p-4 rounded-xl border-2 font-medium text-slate-200 bg-slate-900/50 border-slate-700 hover:bg-slate-700 active:scale-95";
                
                if (showResult !== null) {
                  if (idx === currentQ.correctAnswerIndex) btnClass = "text-left p-4 rounded-xl border-2 font-bold bg-emerald-900/80 border-emerald-500 text-white";
                  else if (idx === selectedOption) btnClass = "text-left p-4 rounded-xl border-2 font-bold bg-red-900/80 border-red-500 text-white opacity-80";
                  else btnClass += " opacity-50";
                }

                return (
                  <button 
                    key={idx} 
                    onClick={() => handleAnswer(idx)} 
                    disabled={showResult !== null} 
                    className={btnClass}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
         </div>
      </div>
      
      <div className="p-4 flex justify-center">
        <Button variant="outline" size="sm" onClick={onExit} className="opacity-50 hover:opacity-100">Surrender</Button>
      </div>
    </div>
  );
};
