import React from 'react';
import { Button } from '../Button';

// UPDATED: FULL RESET MODE WITH BATTLE HISTORY
export const SQL_SETUP_SCRIPT = `
-- ⚠️ RESET SECTION: Clears old data/config to fix "Already Exists" errors
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop table if exists public.profiles cascade; 

-- 1. Create profiles table
create table public.profiles (
  id uuid references auth.users not null primary key,
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  username text,
  avatar text,
  gender text,
  xp integer default 0,
  level integer default 1,
  crystals integer default 0,
  monsters_defeated integer default 0,
  questions_answered integer default 0,
  correct_answers integer default 0,
  streak integer default 0,
  inventory text[] default ARRAY['wizard'],
  battle_history jsonb default '[]'::jsonb,
  last_played timestamp with time zone
);

-- 2. Enable RLS (Security)
alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone."
  on profiles for select
  using ( true );

create policy "Users can insert their own profile."
  on profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update own profile."
  on profiles for update
  using ( auth.uid() = id );

-- 3. Create Trigger to handle new user creation automatically
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar, gender, xp, level, crystals, inventory, battle_history)
  values (
    new.id, 
    new.raw_user_meta_data->>'username', 
    new.raw_user_meta_data->>'avatar', 
    new.raw_user_meta_data->>'gender',
    0, 1, 0, ARRAY['wizard'], '[]'::jsonb
  );
  return new;
end;
$$ language plpgsql security definer;

-- 4. Bind Trigger to Auth
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
`;

interface SqlHelperProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SqlHelper: React.FC<SqlHelperProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const copySql = () => {
    navigator.clipboard.writeText(SQL_SETUP_SCRIPT);
    alert("SQL Script Copied! Paste it in Supabase SQL Editor.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur">
      <div className="bg-slate-900 w-full max-w-2xl rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-800">
           <h2 className="text-xl font-bold text-white flex items-center gap-2">
             🛠️ Database Setup Guide
           </h2>
           <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
        </div>
        <div className="p-6 overflow-y-auto">
           <p className="text-slate-300 mb-4">
             To fix the <b>"Database error"</b>, please run this updated script. It will <b className="text-red-400">RESET</b> the profiles table to ensure a clean setup.
           </p>
           <ol className="list-decimal list-inside text-sm text-slate-400 mb-4 space-y-1">
             <li>Go to <a href="https://supabase.com/dashboard" target="_blank" className="text-indigo-400 hover:underline">Supabase Dashboard</a></li>
             <li>Open <b>SQL Editor</b> (on the left sidebar)</li>
             <li>Click <b>New Query</b></li>
             <li>Paste the code below and click <b>Run</b></li>
           </ol>
           <div className="relative">
             <pre className="bg-black/50 p-4 rounded-xl text-xs text-green-400 font-mono overflow-x-auto border border-slate-700">
               {SQL_SETUP_SCRIPT}
             </pre>
             <button 
              onClick={copySql}
              className="absolute top-2 right-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-1 rounded shadow-lg"
             >
               Copy SQL
             </button>
           </div>
        </div>
        <div className="p-4 border-t border-slate-800 bg-slate-900 text-right">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  );
};