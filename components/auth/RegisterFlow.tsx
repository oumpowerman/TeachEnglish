import React, { useState } from 'react';
import { Button } from '../Button';
import { signUp } from '../../services/supabaseService';
import { Gender } from '../../types';
import { SHOP_ITEMS } from '../Shop';

interface RegisterFlowProps {
  onSuccess: () => void;
  onBackToLogin: () => void;
  onSqlError: () => void;
}

// Starter avatars (Free ones)
const STARTER_AVATARS = SHOP_ITEMS.filter(item => item.price === 0);

interface RegisterWrapperProps {
  children: React.ReactNode;
  step: number;
  title: string;
  onBack?: () => void;
  error: string | null;
}

const RegisterWrapper: React.FC<RegisterWrapperProps> = ({ children, step, title, onBack, error }) => (
  <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
    <div className="w-full max-w-md bg-slate-800/80 backdrop-blur-xl border border-slate-700 rounded-3xl p-8 shadow-2xl animate-in slide-in-from-right duration-300">
      <div className="flex justify-between items-center mb-6">
         {onBack ? (
           <button onClick={onBack} className="text-slate-400 hover:text-white">← Back</button>
         ) : <div />}
         <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Step {step}/3</span>
      </div>
      <h2 className="text-2xl font-bold text-white mb-6 text-center">{title}</h2>
      {children}
      {error && (
        <div className="p-3 bg-red-900/50 border border-red-500/50 rounded-xl text-red-200 text-sm mb-4 animate-in fade-in">
          ⚠️ {error}
        </div>
      )}
    </div>
  </div>
);

export const RegisterFlow: React.FC<RegisterFlowProps> = ({ onSuccess, onBackToLogin, onSqlError }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false); // New State for Success Popup

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [gender, setGender] = useState<Gender>('OTHER');
  const [selectedAvatar, setSelectedAvatar] = useState<string>(STARTER_AVATARS[0].id);

  const handleRegisterFinal = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!username) throw new Error("Please enter a username");
      
      await signUp(email, password, username, gender, selectedAvatar);
      
      // Success! Show Popup
      setIsSuccess(true);
      
      // Wait 2 seconds then go to game
      setTimeout(() => {
        onSuccess();
      }, 2000);

    } catch (err: any) {
      console.error(err);
      
      // Handle Specific Errors
      const msg = err.message || "";
      
      if (msg.includes("Database error saving new user")) {
        onSqlError();
        setError("Database Setup Required. Check the guide.");
      } else if (msg.includes("User already registered") || msg.includes("already registered")) {
        setError("อีเมลนี้เคยสมัครใช้งานแล้ว (Email already registered)");
      } else {
        setError(msg || "Registration failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === 1) onBackToLogin();
    else setStep(prev => prev - 1);
  };

  // 4. Success View
  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
        <div className="w-full max-w-md bg-emerald-900/40 backdrop-blur-xl border border-emerald-500 rounded-3xl p-10 shadow-[0_0_50px_rgba(16,185,129,0.2)] text-center animate-in zoom-in duration-500">
           <div className="text-8xl mb-6 animate-bounce">🎉</div>
           <h2 className="text-3xl font-extrabold text-white mb-2">ยินดีต้อนรับ!</h2>
           <p className="text-emerald-200 text-lg font-bold">สมัครสมาชิกสำเร็จ</p>
           <p className="text-slate-400 mt-4 text-sm animate-pulse">กำลังเข้าสู่โลก LingoQuest...</p>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <RegisterWrapper step={1} title="Account Details" onBack={handleBack} error={error}>
        <div className="space-y-4">
          <div>
            <label className="block text-slate-300 text-sm font-bold mb-2">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-indigo-500 transition-colors" placeholder="hero@example.com" />
          </div>
          <div>
            <label className="block text-slate-300 text-sm font-bold mb-2">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-indigo-500 transition-colors" placeholder="••••••••" minLength={6} />
          </div>
          <Button onClick={() => { if(email && password.length >= 6) setStep(2); else setError("กรุณากรอก Email และรหัสผ่านอย่างน้อย 6 ตัว"); }} className="w-full mt-4">
            Next: Profile
          </Button>
        </div>
      </RegisterWrapper>
    );
  }

  if (step === 2) {
    return (
      <RegisterWrapper step={2} title="Who are you?" onBack={handleBack} error={error}>
        <div className="space-y-6">
          <div>
            <label className="block text-slate-300 text-sm font-bold mb-2">Hero Name</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-indigo-500 transition-colors" placeholder="Sir Lancelot..." />
          </div>
          
          <div>
            <label className="block text-slate-300 text-sm font-bold mb-2">Gender</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'MALE', label: 'Male', icon: '👨' },
                { id: 'FEMALE', label: 'Female', icon: '👩' },
                { id: 'OTHER', label: 'Other', icon: '🧑' }
              ].map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGender(g.id as Gender)}
                  className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1 ${
                    gender === g.id 
                      ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                      : 'bg-slate-900 border-slate-700 text-slate-500 hover:border-slate-500'
                  }`}
                >
                  <span className="text-2xl">{g.icon}</span>
                  <span className="text-xs font-bold">{g.label}</span>
                </button>
              ))}
            </div>
          </div>
          
          <Button onClick={() => { if(username) setStep(3); else setError("กรุณาตั้งชื่อตัวละคร"); }} className="w-full mt-4">
            Next: Choose Avatar
          </Button>
        </div>
      </RegisterWrapper>
    );
  }

  // Step 3
  return (
    <RegisterWrapper step={3} title="Choose your Style" onBack={handleBack} error={error}>
      <div className="grid grid-cols-2 gap-3 mb-6">
        {STARTER_AVATARS.map((avatar) => (
          <button
            key={avatar.id}
            onClick={() => setSelectedAvatar(avatar.id)}
            className={`relative p-4 rounded-xl border-2 transition-all group ${
              selectedAvatar === avatar.id 
                ? 'bg-emerald-600/20 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)]' 
                : 'bg-slate-900 border-slate-700 hover:border-slate-500'
            }`}
          >
            <div className="text-5xl mb-2 transition-transform group-hover:scale-110">{avatar.icon}</div>
            <div className="text-sm font-bold text-white">{avatar.name}</div>
            {selectedAvatar === avatar.id && (
              <div className="absolute top-2 right-2 text-emerald-400">✓</div>
            )}
          </button>
        ))}
        <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex flex-col items-center justify-center text-slate-600 opacity-60">
           <span className="text-3xl mb-1">🔒</span>
           <span className="text-xs">More in Shop</span>
        </div>
      </div>

      <Button onClick={handleRegisterFinal} loading={loading} variant="success" size="lg" className="w-full">
        เริ่มผจญภัย! 🚀
      </Button>
    </RegisterWrapper>
  );
};