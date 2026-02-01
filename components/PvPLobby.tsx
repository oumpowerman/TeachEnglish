import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../services/supabaseService';
import { Button } from './Button';
import { UserStats } from '../types';

interface PvPLobbyProps {
  user: any;
  userStats: UserStats;
  onMatchFound: (roomId: string, opponent: any, isHost: boolean) => void;
  onCancel: () => void;
}

export const PvPLobby: React.FC<PvPLobbyProps> = ({ user, userStats, onMatchFound, onCancel }) => {
  const [status, setStatus] = useState('searching'); // searching, matching
  const [onlineCount, setOnlineCount] = useState(1);
  const channelRef = useRef<any>(null);
  const username = user?.user_metadata?.username || 'Hero';

  useEffect(() => {
    if (!supabase) return;

    // Use a fixed lobby channel to find players
    const channel = supabase.channel('pvp-lobby', {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    channelRef.current = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        const newState = channel.presenceState();
        const users = Object.values(newState).flat() as any[];
        setOnlineCount(users.length);

        // Simple Matchmaking Logic
        // Find someone else who is not me
        const opponent = users.find((u: any) => u.user_id !== user.id && u.status === 'searching');

        if (opponent) {
           // To prevent race conditions, the user with the lexicographically smaller ID acts as "Host"
           const isHost = user.id < opponent.user_id;
           const roomId = isHost ? `${user.id}-${opponent.user_id}` : `${opponent.user_id}-${user.id}`;
           
           setStatus('matching');
           
           // Small delay to ensure both see each other
           setTimeout(() => {
             onMatchFound(roomId, opponent, isHost);
           }, 1000);
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          // Track my presence
          await channel.track({
            user_id: user.id,
            username: username,
            level: userStats.level,
            avatar: userStats.avatar,
            status: 'searching' // searching, playing
          });
        }
      });

    return () => {
      channel.unsubscribe();
    };
  }, [user.id, username, userStats, onMatchFound]);

  return (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-in fade-in duration-500">
      
      <div className="relative mb-8">
        <div className="w-32 h-32 rounded-full bg-slate-800 border-4 border-slate-700 flex items-center justify-center text-6xl animate-pulse">
           📡
        </div>
        <div className="absolute -bottom-2 -right-2 bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full border border-slate-900">
           {onlineCount} Online
        </div>
      </div>

      <h2 className="text-3xl font-bold text-white mb-2">
        {status === 'searching' ? 'กำลังหาคู่ต่อสู้...' : 'เจอคู่ต่อสู้แล้ว!'}
      </h2>
      <p className="text-slate-400 mb-8">
        ระบบกำลังค้นหานักรบภาษาอังกฤษที่เหมาะสมกับคุณ
      </p>

      {status === 'searching' && (
        <Button variant="danger" onClick={onCancel}>
          ยกเลิก
        </Button>
      )}
      
      {status === 'matching' && (
        <div className="text-emerald-400 font-bold animate-bounce">
          กำลังเตรียมสนามประลอง...
        </div>
      )}
    </div>
  );
};