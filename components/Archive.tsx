import React, { useState } from 'react';
import { BattleRecord, Question } from '../types';
import { Button } from './Button';

interface ArchiveProps {
  history: BattleRecord[];
}

export const Archive: React.FC<ArchiveProps> = ({ history }) => {
  const [selectedRecord, setSelectedRecord] = useState<BattleRecord | null>(null);

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center p-6 animate-in fade-in">
        <div className="text-6xl mb-4 opacity-50">🕸️</div>
        <h3 className="text-xl font-bold text-slate-300">คลังความรู้ว่างเปล่า</h3>
        <p className="text-slate-500 mt-2">ชนะมอนสเตอร์เพื่อเก็บสะสมบทเรียนลงในคัมภีร์เวทมนตร์</p>
      </div>
    );
  }

  // Detail View (Review)
  if (selectedRecord) {
    return (
      <div className="animate-in slide-in-from-right duration-300 pb-24">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="secondary" size="sm" onClick={() => setSelectedRecord(null)}>
            ← กลับ
          </Button>
          <div className="flex-1">
             <h2 className="text-xl font-bold text-white">{selectedRecord.topic} ({selectedRecord.difficulty})</h2>
             <p className="text-xs text-slate-400">{new Date(selectedRecord.date).toLocaleString('th-TH')}</p>
          </div>
          <div className="text-center">
            <span className="text-2xl font-bold text-emerald-400">{selectedRecord.score}/{selectedRecord.maxScore}</span>
          </div>
        </div>

        <div className="space-y-4">
          {selectedRecord.questions.map((q, idx) => (
            <div key={idx} className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-md">
              <div className="flex justify-between items-start mb-2">
                 <span className="bg-slate-700 text-xs px-2 py-0.5 rounded text-slate-300">ข้อที่ {idx + 1}</span>
              </div>
              <p className="font-bold text-white mb-3 text-lg">{q.text}</p>
              {q.audioContent && (
                <div className="bg-slate-900/50 p-2 rounded mb-3 text-sm text-yellow-100 italic">
                  "{q.audioContent}"
                </div>
              )}
              
              <div className="space-y-2 mb-3">
                 {q.options.map((opt, i) => (
                   <div key={i} className={`p-2 rounded border text-sm ${
                     i === q.correctAnswerIndex 
                       ? 'bg-emerald-900/30 border-emerald-500/50 text-emerald-200 font-bold' 
                       : 'bg-slate-900/30 border-slate-800 text-slate-500'
                   }`}>
                     {opt} {i === q.correctAnswerIndex && '✓'}
                   </div>
                 ))}
              </div>

              <div className="bg-indigo-900/20 border border-indigo-500/30 p-3 rounded-lg">
                <p className="text-xs text-indigo-300 font-bold mb-1">💡 คำอธิบาย:</p>
                <p className="text-sm text-slate-300">{q.explanation}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // List View
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
      <div className="bg-gradient-to-r from-purple-800 to-indigo-900 p-6 rounded-3xl shadow-lg text-white mb-6 relative overflow-hidden border border-purple-500/30">
        <div className="relative z-10">
          <div className="text-4xl mb-2">📖</div>
          <h2 className="text-2xl font-bold mb-1">คัมภีร์เวทมนตร์</h2>
          <p className="opacity-90 text-sm">ทบทวนความรู้จากชัยชนะในอดีต</p>
        </div>
        <div className="absolute -right-4 top-0 text-9xl opacity-10">
          ✨
        </div>
      </div>

      <div className="space-y-3">
        {history.slice().reverse().map((record) => (
          <div 
            key={record.id}
            onClick={() => setSelectedRecord(record)}
            className="bg-slate-800 hover:bg-slate-750 active:scale-98 transition-all p-4 rounded-xl border border-slate-700 flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl shadow-inner ${
                record.topic === 'Grammar' ? 'bg-purple-900/50 text-purple-400' :
                record.topic === 'Vocabulary' ? 'bg-emerald-900/50 text-emerald-400' :
                'bg-blue-900/50 text-blue-400'
              }`}>
                {record.topic === 'Grammar' ? '📜' : record.topic === 'Vocabulary' ? '📖' : '🎧'}
              </div>
              <div>
                <h3 className="font-bold text-white group-hover:text-indigo-400 transition-colors">
                  {record.topic} 
                  <span className="text-xs font-normal text-slate-400 ml-2">({record.difficulty})</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {new Date(record.date).toLocaleDateString('th-TH')} • {new Date(record.date).toLocaleTimeString('th-TH', {hour: '2-digit', minute:'2-digit'})}
                </p>
              </div>
            </div>
            
            <div className="flex flex-col items-end">
               <span className="text-lg font-bold text-emerald-400">{record.score} <span className="text-xs text-slate-500">/ {record.maxScore}</span></span>
               <span className="text-xs text-slate-500">คะแนน</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
