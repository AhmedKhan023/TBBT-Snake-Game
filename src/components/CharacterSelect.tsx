import React from "react";
import { Character, CharacterId } from "../types";
import { CHARACTERS } from "../characters";
import { Sparkles, Trophy, Volume2, Gamepad2, Mic, CheckCircle2 } from "lucide-react";
import { audio } from "../utils/audio";
import { ARENA_MAPS, ArenaMap } from "../data/maps";

interface CharacterSelectProps {
  selectedCharacter: Character;
  onSelect: (character: Character) => void;
  selectedMap: ArenaMap;
  onSelectMap: (map: ArenaMap) => void;
  onEnterArena: () => void;
}

export const CharacterSelect: React.FC<CharacterSelectProps> = ({
  selectedCharacter,
  onSelect,
  selectedMap,
  onSelectMap,
  onEnterArena,
}) => {
  const handleTestDialogue = (text: string, charId: CharacterId) => {
    audio.speakDialogue(text, charId);
  };

  const getCharNumberStr = (id: CharacterId) => {
    switch (id) {
      case CharacterId.SHELDON: return "01";
      case CharacterId.LEONARD: return "02";
      case CharacterId.PENNY: return "03";
      case CharacterId.HOWARD: return "04";
      case CharacterId.RAJ: return "05";
      default: return "00";
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-6 py-8 text-white flex flex-col gap-10">
      
      {/* Visual Header Branding - Bold Typography style */}
      <div className="text-center md:text-left flex flex-col justify-between items-center md:items-end md:flex-row pb-6 border-b-4 border-white gap-6">
        <div className="flex flex-col items-center md:items-start">
          <h1 className="text-6xl md:text-[5.5rem] font-black tracking-tighter leading-none italic uppercase mb-2 text-[#FDE047] font-archivo">
            SNAKE.IO
          </h1>
          <p className="text-xl md:text-2xl font-bold tracking-widest uppercase text-slate-400 font-mono">
            CALTECH EXPERIMENTAL EDITION
          </p>
        </div>
        <div className="text-center md:text-right">
          <div className="text-xs font-black uppercase text-slate-500 mb-1 tracking-widest font-mono">Quantum Physics Stage</div>
          <div className="text-3xl md:text-5xl font-black italic tracking-tighter uppercase text-white font-archivo">
            Bazinga! Arena
          </div>
        </div>
      </div>

      {/* Grid of character select cards - Bold Typography layout */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-0 border-4 border-white divide-y-4 md:divide-y-0 md:divide-x-4 divide-white overflow-hidden bg-slate-950">
        {CHARACTERS.map((char) => {
          const isSelected = char.id === selectedCharacter.id;
          const numStr = getCharNumberStr(char.id);

          // Build a distinct brutalist card color profile matching the design theme
          let cardBg = "bg-slate-900";
          let textColor = "text-white";
          let subTextColor = "text-slate-400";
          
          if (char.id === CharacterId.SHELDON) {
            cardBg = "bg-blue-700 hover:bg-blue-600";
          } else if (char.id === CharacterId.LEONARD) {
            cardBg = "bg-red-700 hover:bg-red-600";
          } else if (char.id === CharacterId.PENNY) {
            cardBg = "bg-amber-500 hover:bg-amber-400";
            textColor = "text-black";
            subTextColor = "text-slate-900";
          } else if (char.id === CharacterId.HOWARD) {
            cardBg = "bg-purple-700 hover:bg-purple-600";
          } else if (char.id === CharacterId.RAJ) {
            cardBg = "bg-emerald-700 hover:bg-emerald-600";
          }

          return (
            <div
              key={char.id}
              onClick={() => onSelect(char)}
              id={`char-select-card-${char.id}`}
              className={`relative flex flex-col justify-between p-6 cursor-pointer transition-all duration-300 minimum-h-[460px] ${cardBg} ${textColor} ${
                isSelected ? "ring-8 ring-amber-300 ring-inset" : ""
              }`}
            >
              {/* Massive index number watermark of Bold Typography theme */}
              <div className="flex justify-between items-start mb-6">
                <span className={`text-6xl font-black font-archivo tracking-tighter opacity-35 leading-none`}>
                  {numStr}
                </span>

                {/* Highlight badge indicator */}
                {isSelected && (
                  <span className="text-[10px] font-black uppercase bg-black text-white px-2 py-1 tracking-widest border border-white">
                    SELECTED
                  </span>
                )}
              </div>

              {/* Character Details & Title */}
              <div className="mt-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-3xl leading-none">{char.designDetails.icon}</span>
                  <p className="text-xs font-bold uppercase tracking-widest bg-black text-white px-1.5 py-0.5 border border-white/20">
                    {char.designDetails.headDecor?.toUpperCase() || "PHYSICS"}
                  </p>
                </div>
                
                <h2 className="text-3xl font-black uppercase tracking-tight leading-none mt-2 font-archivo">
                  {char.name ? char.name.replace("Dr. ", "") : char.id}
                </h2>
                <p className={`text-xs font-bold mt-1 uppercase ${subTextColor}`}>
                  {char.actor}
                </p>
              </div>

              {/* Ability box */}
              <div className="mt-6 space-y-4">
                <div className="bg-white text-black p-3.5 font-black text-xs uppercase leading-tight border-2 border-black">
                  <div className="mb-1 text-red-600 font-archivo tracking-wider">Ability: {char.powerName}</div>
                  {char.powerDescription}
                </div>

                {/* Dialect Triggering Lines */}
                <div className="space-y-2 opacity-95">
                  <p className={`text-[11px] font-bold uppercase tracking-wide opacity-60 mb-1 font-mono`}>Dialogue keys:</p>
                  {char.voiceCommands.map((cmd) => (
                    <button
                      key={cmd.text}
                      id={`test-voice-${char.id}-${cmd.text.replace(/\s+/g, '-')}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTestDialogue(cmd.text, char.id);
                      }}
                      className="w-full flex items-center justify-between p-1.5 rounded bg-black/40 hover:bg-black/70 text-left border border-white/10 text-white cursor-pointer transition duration-150"
                    >
                      <span className="text-[10px] font-black italic uppercase tracking-tighter truncate max-w-[140px]">
                        &ldquo;{cmd.text}&rdquo;
                      </span>
                      <Volume2 className="h-3 w-3 text-white flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Map Selector System - Bold Brutalist Deck */}
      <div className="flex flex-col gap-4 border-4 border-white bg-slate-950 p-6 shadow-[8px_8px_0px_0px_rgba(255,255,255,0.15)] animate-fade-in">
        <h4 className="text-xl md:text-2xl font-black font-archivo tracking-wider text-[#FDE047] uppercase border-b-2 border-white/20 pb-3 flex items-center gap-2">
          <span>🗺️</span> SELECT EXPERIMENTAL ARENA GRID
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-2">
          {ARENA_MAPS.map((map) => {
            const isMapSelected = map.id === selectedMap.id;
            return (
              <div
                key={map.id}
                onClick={() => onSelectMap(map)}
                className={`flex flex-col p-5 border-4 cursor-pointer text-left transition-all duration-200 justify-between ${
                  isMapSelected
                    ? "bg-black border-yellow-300 text-white shadow-[6px_6px_0px_0px_rgba(253,224,71,1)]"
                    : "bg-slate-900 border-white text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <span className="text-3xl leading-none">{map.emoji}</span>
                    <span className="text-md font-black uppercase font-archivo tracking-tight leading-tight">
                      {map.name.replace("Caltech ", "").replace("Apartment ", "")}
                    </span>
                  </div>
                  <p className="text-[10.5px] uppercase font-mono font-medium leading-relaxed opacity-85">
                    {map.description}
                  </p>
                </div>
                
                <div className="mt-5 pt-2.5 border-t border-white/10 flex items-center justify-between w-full text-[9px] font-mono uppercase font-bold text-amber-300">
                  <span>Theme: {map.id === "physics_lab" ? "Slate Blue-Gray" : map.id === "hawking_stadium" ? "Stellar Purple" : map.id === "comic_shop" ? "Neon Pink Grid" : "Rose Red"}</span>
                  {isMapSelected && (
                    <span className="bg-white text-black px-1.5 py-0.5 font-bold border border-white leading-none">
                      ACTIVE
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation Area - Heavy brutalist button with shadow stamp */}
      <div className="flex flex-col items-center gap-5 mt-6 pb-8">
        <button
          onClick={onEnterArena}
          id="enter-arena-btn"
          className="bg-black text-white text-2xl md:text-3.5xl font-black px-12 py-5 border-4 border-white uppercase tracking-widest hover:scale-105 active:scale-95 transform transition-all shadow-[12px_12px_0px_0px_rgba(253,224,71,1)] active:translate-y-2 active:shadow-none font-archivo cursor-pointer"
        >
          Press to Enter Arena
        </button>
        
        <p className="text-xs uppercase font-mono tracking-widest text-slate-400 font-bold flex items-center gap-1.5 text-center px-4 leading-normal">
          🎙️ SPEECH SUPPORT ENABLED: Shout characters&apos; famous line phrases to instantly trigger ultimate skills in real-time.
        </p>
      </div>

    </div>
  );
};
