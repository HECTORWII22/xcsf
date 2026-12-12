/**
 * Kart 3D GP - Global Friend Roster View
 * Inspired by classic globe-backdrop friend channels with 5-portrait carousel,
 * golden navigation arrows, mint speech status bubble, and 12-digit friend codes.
 */

import React, { useState } from 'react';
import { TPLPortrait } from './TPLPortrait';
import { sound } from '../game/audio';
import { ChevronLeft, ChevronRight, Edit3, Globe2, Play, Check } from 'lucide-react';

export interface FriendEntry {
  id: string;
  name: string;
  characterId: string;
  flag: string;
  country: string;
  friendCode: string;
  status: string;
  vrPoints: number;
  favoriteCC: '50cc' | '100cc' | '150cc' | 'Mirror';
}

const DEFAULT_FRIENDS: FriendEntry[] = [
  {
    id: 'fr_sergio',
    name: 'ST★Sergio',
    characterId: 'mb_mii_m',
    flag: '🇪🇸',
    country: 'España',
    friendCode: '4125-0832-3217',
    status: '¡Conectado al Circuito Global GP!',
    vrPoints: 8420,
    favoriteCC: '150cc',
  },
  {
    id: 'fr_nova',
    name: 'Nova Apex',
    characterId: 'mb_mii_f',
    flag: '🇲🇽',
    country: 'México',
    friendCode: '5091-7742-1180',
    status: '¡Buscando rival en Plaza Tropical GP!',
    vrPoints: 7850,
    favoriteCC: 'Mirror',
  },
  {
    id: 'fr_lado',
    name: 'Lado Turbo',
    characterId: 'sa_koopa_m',
    flag: '🇺🇸',
    country: 'EE. UU.',
    friendCode: '3382-9914-0526',
    status: '¡Derrapando con el Volante Táctil!',
    vrPoints: 7190,
    favoriteCC: '150cc',
  },
  {
    id: 'fr_dardery',
    name: 'Dardery',
    characterId: 'lb_mii_f',
    flag: '🇯🇵',
    country: 'Japón',
    friendCode: '9910-4452-8831',
    status: '¡Todos los trofeos en Oro conseguidos!',
    vrPoints: 9999,
    favoriteCC: 'Mirror',
  },
  {
    id: 'fr_kira',
    name: 'Kira Sol',
    characterId: 'la_daisy_m',
    flag: '🇩🇪',
    country: 'Alemania',
    friendCode: '6740-2189-3304',
    status: '¡Cuidado con las cajas ¿ de colores!',
    vrPoints: 6540,
    favoriteCC: '100cc',
  },
  {
    id: 'fr_zane',
    name: 'Zane Drift',
    characterId: 'hb_funky_m',
    flag: '🇧🇷',
    country: 'Brasil',
    friendCode: '2845-6109-7723',
    status: '¡Listo para una copa en 150cc!',
    vrPoints: 8110,
    favoriteCC: '150cc',
  },
];

interface FriendRosterViewProps {
  activePlayerName: string;
  activeCharacterId: string;
  onRaceAgainstFriend: (friend: FriendEntry) => void;
}

export const FriendRosterView: React.FC<FriendRosterViewProps> = ({
  activePlayerName,
  activeCharacterId,
  onRaceAgainstFriend,
}) => {
  const [friends, setFriends] = useState<FriendEntry[]>(DEFAULT_FRIENDS);
  const [selectedIndex, setSelectedIndex] = useState<number>(3); // Start centered on Dardery/middle slot
  const [editingStatus, setEditingStatus] = useState<boolean>(false);
  const [statusDraft, setStatusDraft] = useState<string>('');

  const selectedFriend = friends[selectedIndex] || friends[0];

  // Pick 5 visible carousel slots centered around selectedIndex
  const visibleOffsets = [-2, -1, 0, 1, 2];
  const visibleFriends = visibleOffsets.map((offset) => {
    const idx = (selectedIndex + offset + friends.length) % friends.length;
    return { friend: friends[idx], idx, offset };
  });

  const handlePrev = () => {
    sound.playClick();
    setEditingStatus(false);
    setSelectedIndex((prev) => (prev - 1 + friends.length) % friends.length);
  };

  const handleNext = () => {
    sound.playClick();
    setEditingStatus(false);
    setSelectedIndex((prev) => (prev + 1) % friends.length);
  };

  const handleSaveStatus = () => {
    const nextText = statusDraft.trim() || selectedFriend.status;
    sound.playClick();
    setFriends((prev) =>
      prev.map((f, i) => (i === selectedIndex ? { ...f, status: nextText } : f))
    );
    setEditingStatus(false);
  };

  return (
    <div className="relative flex-1 rounded-2xl overflow-hidden border-2 border-indigo-400/70 bg-gradient-to-b from-[#04145c] via-[#0c2d96] to-[#062a3d] flex flex-col justify-between p-4 sm:p-6 min-h-[420px] shadow-2xl">
      {/* Stylized World Globe Horizon & Continents Backdrop */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Ocean curvature glow */}
        <div className="absolute -bottom-56 left-1/2 -translate-x-1/2 w-[150%] h-[460px] rounded-[100%] bg-[radial-gradient(ellipse_at_top,#1d4ed8_0%,#1e3a8a_48%,#0f172a_100%)] border-t-4 border-sky-300/60 shadow-[0_-20px_70px_rgba(56,189,248,0.45)]" />
        {/* Stylized glowing continent patches */}
        <svg
          viewBox="0 0 800 320"
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-5xl opacity-55"
          aria-hidden="true"
        >
          <path
            d="M120,210 C150,175 210,165 250,195 C270,210 245,245 215,255 C180,265 130,245 120,210 Z"
            fill="#65a30d"
          />
          <path
            d="M350,145 C395,120 465,125 510,150 C540,168 555,205 510,225 C460,245 380,235 350,195 Z"
            fill="#84cc16"
          />
          <path
            d="M420,235 C470,225 520,250 535,295 L410,310 C400,275 405,245 420,235 Z"
            fill="#65a30d"
          />
          <path
            d="M560,170 C620,155 685,180 705,220 C675,245 615,248 568,225 Z"
            fill="#4d7c0f"
          />
        </svg>
      </div>

      {/* Top Counter & Own Code Pill */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/70 border border-sky-300/40 text-xs font-bold text-sky-200">
          <Globe2 className="w-4 h-4 text-emerald-400" />
          <span>Red Mundial GP · Tu piloto: {activePlayerName}</span>
        </div>

        <div className="px-3 py-1 rounded-lg bg-slate-950/80 border border-slate-500/60 font-mono font-black text-sm text-white shadow">
          {selectedIndex + 1}/{friends.length}
        </div>
      </div>

      {/* 5-Portrait Carousel with Golden Arrows */}
      <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-4 my-4">
        <button
          onClick={handlePrev}
          className="w-10 h-20 sm:w-12 sm:h-24 rounded-lg bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-amber-400/80 hover:border-amber-300 flex items-center justify-center text-amber-300 shadow-xl active:scale-95 transition-transform"
          title="Anterior"
        >
          <ChevronLeft className="w-7 h-7 stroke-[3]" />
        </button>

        <div className="flex items-center justify-center gap-2 sm:gap-3.5 overflow-hidden py-1">
          {visibleFriends.map(({ friend, idx, offset }) => {
            const isCenter = offset === 0;
            return (
              <button
                key={`${friend.id}_${offset}`}
                onClick={() => {
                  sound.playClick();
                  setEditingStatus(false);
                  setSelectedIndex(idx);
                }}
                className={`rounded-lg border-2 transition-all bg-gradient-to-b from-slate-700 to-slate-900 p-1 shrink-0 ${
                  isCenter
                    ? 'w-20 h-20 sm:w-24 sm:h-24 border-cyan-300 ring-2 ring-cyan-400/80 scale-105 shadow-[0_0_20px_rgba(34,211,238,0.6)]'
                    : Math.abs(offset) === 2
                    ? 'hidden sm:flex w-14 h-14 border-cyan-500/60 opacity-80 hover:opacity-100'
                    : 'w-14 h-14 sm:w-16 sm:h-16 border-cyan-400/80 opacity-90 hover:opacity-100'
                }`}
              >
                <TPLPortrait
                  characterId={friend.characterId}
                  size={64}
                  alt={friend.name}
                  className="w-full h-full rounded object-cover"
                />
              </button>
            );
          })}
        </div>

        <button
          onClick={handleNext}
          className="w-10 h-20 sm:w-12 sm:h-24 rounded-lg bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-amber-400/80 hover:border-amber-300 flex items-center justify-center text-amber-300 shadow-xl active:scale-95 transition-transform"
          title="Siguiente"
        >
          <ChevronRight className="w-7 h-7 stroke-[3]" />
        </button>
      </div>

      {/* Central Mint Status Bubble + Featured Friend + Friend Code */}
      <div className="relative z-10 flex flex-col items-center gap-2.5 text-center">
        {/* Mint Speech Bubble */}
        <div className="relative max-w-md w-full">
          <div className="px-4 py-2.5 rounded-xl bg-gradient-to-b from-emerald-100 via-teal-200 to-emerald-400 border-2 border-slate-900 shadow-[0_6px_22px_rgba(16,185,129,0.5)] flex items-center justify-center gap-2">
            {editingStatus ? (
              <div className="flex items-center gap-2 w-full">
                <input
                  type="text"
                  value={statusDraft}
                  maxLength={42}
                  autoFocus
                  onChange={(e) => setStatusDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveStatus();
                    if (e.key === 'Escape') setEditingStatus(false);
                  }}
                  className="flex-1 bg-white/95 text-slate-900 font-bold text-sm px-2.5 py-1 rounded-lg border border-emerald-700 outline-none"
                />
                <button
                  onClick={handleSaveStatus}
                  className="p-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-600"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <span className="text-base sm:text-xl font-black text-slate-950 tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
                  {selectedFriend.status}
                </span>
                <button
                  onClick={() => {
                    sound.playClick();
                    setStatusDraft(selectedFriend.status);
                    setEditingStatus(true);
                  }}
                  className="p-1 rounded-lg bg-slate-950/15 hover:bg-slate-950/25 text-slate-900 transition-colors"
                  title="Editar mensaje"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
          {/* Speech Bubble Pointer */}
          <div className="w-4 h-4 bg-emerald-400 border-r-2 border-b-2 border-slate-900 rotate-45 mx-auto -mt-2" />
        </div>

        {/* Selected Driver Avatar + Nameplate + Flag + Friend Code */}
        <div className="flex flex-col items-center gap-1 mt-1">
          <div className="relative">
            <TPLPortrait
              characterId={selectedIndex === 0 ? activeCharacterId : selectedFriend.characterId}
              size={64}
              alt={selectedFriend.name}
              className="w-16 h-16 rounded-2xl border-2 border-sky-300 shadow-[0_0_18px_rgba(56,189,248,0.65)] bg-slate-900"
            />
          </div>
          <div className="flex items-center gap-2 text-base sm:text-lg font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
            <span>{selectedFriend.name}</span>
            <span title={selectedFriend.country}>{selectedFriend.flag}</span>
          </div>
          <span className="font-mono font-black text-sm sm:text-base tracking-widest text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] tabular-nums">
            {selectedFriend.friendCode}
          </span>
          <div className="flex items-center gap-2 mt-1">
            <span className="px-2.5 py-0.5 rounded-full bg-slate-950/75 border border-sky-400/50 text-[11px] font-mono font-bold text-amber-300">
              {selectedFriend.vrPoints} VR · {selectedFriend.favoriteCC}
            </span>
            <button
              onClick={() => {
                sound.playVictory();
                onRaceAgainstFriend(selectedFriend);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Desafiar en Pista</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
