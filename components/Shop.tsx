import React from 'react';
import { ShopItem, UserStats } from '../types';
import { Button } from './Button';

interface ShopProps {
  stats: UserStats;
  onBuy: (item: ShopItem) => void;
  onEquip: (item: ShopItem) => void;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'wizard', name: 'Wizard', icon: '🧙‍♂️', price: 0, description: 'ชุดเริ่มต้นสำหรับผู้ใช้เวทมนตร์' },
  { id: 'knight', name: 'Knight', icon: '💂', price: 50, description: 'อัศวินผู้กล้าหาญ' },
  { id: 'ninja', name: 'Ninja', icon: '🥷', price: 100, description: 'ว่องไวและเงียบเชียบ' },
  { id: 'robot', name: 'Cyborg', icon: '🤖', price: 150, description: 'เทคโนโลยีจากอนาคต' },
  { id: 'king', name: 'King', icon: '🤴', price: 300, description: 'ผู้ปกครองอาณาจักร' },
  { id: 'alien', name: 'Alien', icon: '👽', price: 500, description: 'ผู้มาเยือนจากต่างดาว' },
  { id: 'dragon', name: 'Dragonborn', icon: '🐲', price: 1000, description: 'ตำนานที่มีชีวิต' },
];

export const Shop: React.FC<ShopProps> = ({ stats, onBuy, onEquip }) => {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
      
      {/* Currency Display */}
      <div className="bg-slate-800/80 backdrop-blur border border-slate-700 p-6 rounded-3xl flex justify-between items-center sticky top-0 z-10 shadow-lg">
        <div>
          <h2 className="text-2xl font-bold text-white">ร้านค้า (Shop)</h2>
          <p className="text-slate-400 text-sm">แต่งตัวละครของคุณ</p>
        </div>
        <div className="bg-slate-900 px-4 py-2 rounded-xl border border-slate-700 flex items-center gap-2">
          <span className="text-2xl">💎</span>
          <span className="text-xl font-bold text-blue-400">{stats.crystals}</span>
        </div>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-2 gap-4">
        {SHOP_ITEMS.map((item) => {
          const isOwned = stats.inventory.includes(item.id);
          const isEquipped = stats.avatar === item.id; // Currently equipped ID, stored as 'avatar' in DB usually stores the ID or the icon char. We should ensure consistency.
                                                       // Assuming 'avatar' in DB stores the ID (e.g., 'wizard').
          
          return (
            <div 
              key={item.id}
              className={`relative bg-slate-800/50 border rounded-2xl p-4 flex flex-col items-center text-center transition-all ${
                isEquipped ? 'border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)] bg-slate-800' : 'border-slate-700 hover:border-slate-600'
              }`}
            >
              <div className="text-6xl mb-3 transform transition-transform hover:scale-110 cursor-pointer">
                {item.icon}
              </div>
              
              <h3 className="font-bold text-white mb-1">{item.name}</h3>
              <p className="text-xs text-slate-400 mb-4 min-h-[40px]">{item.description}</p>

              {isOwned ? (
                <Button 
                  size="sm" 
                  variant={isEquipped ? 'success' : 'outline'}
                  className="w-full"
                  disabled={isEquipped}
                  onClick={() => onEquip(item)}
                >
                  {isEquipped ? 'ใส่อยู่ (Equipped)' : 'สวมใส่ (Equip)'}
                </Button>
              ) : (
                <Button 
                  size="sm" 
                  variant="primary"
                  className="w-full"
                  disabled={stats.crystals < item.price}
                  onClick={() => onBuy(item)}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>{item.price}</span>
                    <span className="text-xs">💎</span>
                    <span>ซื้อ</span>
                  </div>
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};