import React, { useState } from 'react';
import { Button } from './Button';
import { signIn, isSupabaseConfigured, saveSupabaseConfig } from '../services/supabaseService';
import { isGeminiConfigured, saveGeminiKey } from '../services/geminiService';
import { RegisterFlow } from './auth/RegisterFlow';
import { SqlHelper } from './auth/SqlHelper';

interface AuthScreenProps {
  onLoginSuccess: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [showSqlHelp, setShowSqlHelp] = useState(false);
  
  // Login Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Config State
  const [configSupabaseUrl, setConfigSupabaseUrl] = useState('');
  const [configSupabaseKey, setConfigSupabaseKey] = useState('');
  const [configGeminiKey, setConfigGeminiKey] = useState('');

  // 1. Config Check
  const hasSupabase = isSupabaseConfigured();
  const hasGemini = isGeminiConfigured();
  
  const handleSaveConfig = () => {
     if (configSupabaseUrl && configSupabaseKey) {
        saveSupabaseConfig(configSupabaseUrl.trim(), configSupabaseKey.trim());
     }
     if (configGeminiKey) {
        saveGeminiKey(configGeminiKey.trim());
     }
     // Reload handled by services
  };

  if (!hasSupabase || !hasGemini) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
        <div className="w-full max-w-md bg-slate-800/80 backdrop-blur-xl border border-indigo-500/50 rounded-3xl p-8 shadow-2xl text-center animate-in zoom-in duration-300">
          <div className="text-6xl mb-4 animate-bounce">🛠️</div>
          <h2 className="text-2xl font-bold text-white mb-2">System Setup</h2>
          <p className="text-slate-400 text-sm mb-6">
            กรุณากรอก Key ที่ขาดหายไปเพื่อเริ่มใช้งาน
          </p>
          <div className="space-y-4 text-left">
            {!hasSupabase && (
              <>
                <div>
                  <label className="block text-slate-300 text-xs font-bold mb-1 ml-1">Supabase Project URL</label>
                  <input 
                    value={configSupabaseUrl} 
                    onChange={(e) => setConfigSupabaseUrl(e.target.value)}
                    placeholder="https://xyz.supabase.co"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 text-xs font-bold mb-1 ml-1">Supabase Anon Key</label>
                  <input 
                    value={configSupabaseKey} 
                    onChange={(e) => setConfigSupabaseKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </>
            )}
            
            {!hasGemini && (
              <div>
                <label className="block text-slate-300 text-xs font-bold mb-1 ml-1">Google Gemini API Key</label>
                <input 
                  value={configGeminiKey} 
                  onChange={(e) => setConfigGeminiKey(e.target.value)}
                  placeholder="Paste your key here (AIzaSy...)"
                  type="password"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white text-sm outline-none focus:border-indigo-500 shadow-inner"
                />
                <p className="text-[10px] text-slate-500 mt-2 ml-1">
                   Get key at <a href="https://aistudio.google.com/app/apikey" target="_blank" className="text-indigo-400 underline">aistudio.google.com</a>
                </p>
              </div>
            )}

            <Button onClick={handleSaveConfig} className="w-full mt-4">
              บันทึกและเชื่อมต่อ (Save & Connect)
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Register Flow
  if (isRegistering) {
    return (
      <>
        <RegisterFlow 
          onSuccess={onLoginSuccess} 
          onBackToLogin={() => setIsRegistering(false)}
          onSqlError={() => setShowSqlHelp(true)}
        />
        <SqlHelper isOpen={showSqlHelp} onClose={() => setShowSqlHelp(false)} />
      </>
    );
  }

  // 3. Login Flow (Default)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await signIn(email, password);
      onLoginSuccess();
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("Invalid login credentials")) {
        setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง (หากไม่มีบัญชี กรุณาสมัครสมาชิก)");
      } else {
        setError(msg || "Login failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
      <div className="w-full max-w-md bg-slate-800/80 backdrop-blur-xl border border-slate-700 rounded-3xl p-8 shadow-2xl animate-in zoom-in duration-300 relative">
        
        {/* Connection Status Indicator */}
        <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-slate-900/50 px-2 py-1 rounded-full border border-slate-700">
           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
           <span className="text-[10px] font-bold text-emerald-400">System Ready</span>
        </div>

        {/* Hidden Trigger for Debugging SQL */}
        <button 
          onClick={() => setShowSqlHelp(true)}
          className="absolute top-4 right-4 text-xs text-slate-600 hover:text-slate-400 opacity-50 hover:opacity-100 transition-opacity"
        >
          🔧
        </button>

        <div className="text-center mb-8 mt-4">
          <div className="text-6xl mb-4 animate-bounce-short">🏰</div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-300">
            LingoQuest
          </h1>
          <p className="text-slate-400 mt-2 text-sm">ยินดีต้อนรับสู่อาณาจักรภาษาอังกฤษ</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-slate-300 text-sm font-bold mb-2">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none" required />
          </div>
          <div>
            <label className="block text-slate-300 text-sm font-bold mb-2">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none" required minLength={6} />
          </div>
          
          {error && (
            <div className="p-3 bg-red-900/50 border border-red-500/50 rounded-xl text-red-200 text-sm animate-in fade-in">
              ⚠️ {error}
            </div>
          )}

          <Button type="submit" loading={loading} className="w-full mt-6" size="lg">เข้าสู่ระบบ (Login)</Button>
        </form>

        <div className="mt-6 text-center">
          <button onClick={() => setIsRegistering(true)} className="text-slate-400 hover:text-white text-sm font-semibold transition-colors">
            ยังไม่มีบัญชี? สมัครสมาชิก (Sign Up)
          </button>
        </div>

        <SqlHelper isOpen={showSqlHelp} onClose={() => setShowSqlHelp(false)} />
      </div>
    </div>
  );
};