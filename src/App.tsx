import { useState } from "react";
import { Character, DialogueCommand } from "./types";
import { CHARACTERS } from "./characters";
import { CharacterSelect } from "./components/CharacterSelect";
import { GameCanvas } from "./components/GameCanvas";
import { VoiceController } from "./components/VoiceController";
import { audio } from "./utils/audio";
import { Gamepad2, Volume2, VolumeX, Mic, Info, BookOpen, Sparkles, HelpCircle } from "lucide-react";
import { ARENA_MAPS, ArenaMap } from "./data/maps";

export default function App() {
  const [selectedCharacter, setSelectedCharacter] = useState<Character>(CHARACTERS[0]);
  const [selectedMap, setSelectedMap] = useState<ArenaMap>(ARENA_MAPS[0]);
  const [inGame, setInGame] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  
  // High-frequency tracker to pass triggered commands from speech system down to canvas state
  const [activeCommandTrigger, setActiveCommandTrigger] = useState<{ text: string; time: number } | null>(null);
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});

  const handleCommandTriggered = (command: DialogueCommand) => {
    setActiveCommandTrigger({ text: command.text, time: Date.now() });
    
    // Set local cooldown timestamp immediately
    const now = Date.now();
    setCooldowns((prev) => ({
      ...prev,
      [command.text]: now,
    }));
  };

  const handleLeaderboardUpdate = (score: number) => {
    console.log("Player game over score reported:", score);
  };

  const handleToggleSound = (enabled: boolean) => {
    setSoundEnabled(enabled);
    audio.toggleSound(enabled);
  };

  const handleToggleVoice = (enabled: boolean) => {
    setVoiceEnabled(enabled);
    audio.toggleVoice(enabled);
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-white flex flex-col justify-between selection:bg-[#FDE047] selection:text-black font-sans border-4 md:border-8 border-white">
      
      {/* HEADER CONTROLS BAR: Bold Typography brutalist banner */}
      <header className="border-b-4 border-white bg-black sticky top-0 z-30 px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div 
          onClick={() => setInGame(false)} 
          className="flex items-center gap-3 cursor-pointer hover:opacity-90 transition group"
        >
          <div className="w-10 h-10 border-2 border-white bg-[#FDE047] flex items-center justify-center text-2xl font-black text-black font-archivo">
            ⚛
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight leading-none text-white uppercase font-archivo flex items-center gap-2">
              BBT SNAKE.IO <span className="text-[10px] uppercase font-mono bg-[#FDE047] text-black font-black px-1.5 py-0.5 border border-white">STABLE</span>
            </h1>
            <p className="text-[10px] font-mono text-slate-400 mt-1 uppercase tracking-wider font-bold">Sitcom Physics Accelerator</p>
          </div>
        </div>

        {/* Global Settings & Toggles */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="hidden md:flex items-center gap-2 bg-slate-900 border-2 border-white px-3 py-1.5 text-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span className="text-slate-300 font-mono font-bold uppercase">QUANTUM CORE: STABLE</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleToggleSound(!soundEnabled)}
              title={soundEnabled ? "Mute SFX" : "Unmute SFX"}
              className={`px-3 py-2 border-2 border-white text-xs font-black uppercase transition-all duration-150 flex items-center gap-1.5 ${
                soundEnabled
                  ? "bg-[#FDE047] text-black shadow-[3px_3px_0px_0px_rgba(255,255,255,1)]"
                  : "bg-slate-950 text-slate-500 hover:bg-slate-900"
              }`}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-black" /> : <VolumeX className="h-4 w-4" />}
              <span className="font-mono">Sound</span>
            </button>
            <button
              onClick={() => handleToggleVoice(!voiceEnabled)}
              title={voiceEnabled ? "Mute Synthesized Custom Voice Lines" : "Unmute Synthesized Custom Voice Lines"}
              className={`px-3 py-2 border-2 border-white text-xs font-black uppercase transition-all duration-150 flex items-center gap-1.5 ${
                voiceEnabled
                  ? "bg-[#FDE047] text-black shadow-[3px_3px_0px_0px_rgba(255,255,255,1)]"
                  : "bg-slate-950 text-slate-500 hover:bg-slate-900"
              }`}
            >
              <Mic className={`h-4 w-4 ${voiceEnabled ? "text-black" : ""}`} />
              <span className="font-mono">Speech TTS</span>
            </button>
          </div>
        </div>
      </header>

      {/* CORE DISPLAY PORT PANEL */}
      <main className="flex-1 flex flex-col">
        {!inGame ? (
          // Tab 1: Character select screen design
          <div className="flex-1 flex items-center justify-center py-6 bg-[#0F172A]">
            <CharacterSelect
              selectedCharacter={selectedCharacter}
              onSelect={setSelectedCharacter}
              selectedMap={selectedMap}
              onSelectMap={setSelectedMap}
              onEnterArena={() => setInGame(true)}
            />
          </div>
        ) : (
          // Tab 2: High intensity Game Canvas + Speech Input sidebar
          <div className="flex-1 flex flex-col lg:flex-row min-h-[500px] bg-slate-950">
            {/* Playfield Canvas occupies standard center */}
            <div className="flex-1 relative h-[500px] lg:h-auto min-h-[400px]">
              <GameCanvas
                playerCharacter={selectedCharacter}
                selectedMap={selectedMap}
                activeCommandTrigger={activeCommandTrigger}
                onLeaderboardUpdate={handleLeaderboardUpdate}
                soundEnabled={soundEnabled}
                voiceEnabled={voiceEnabled}
                onToggleSound={handleToggleSound}
                onToggleVoice={handleToggleVoice}
              />
            </div>

            {/* Side dashboard layout harboring Speech feedback inputs & comic cheats guides */}
            <div className="w-full lg:w-[420px] bg-[#0F172A] border-t-4 lg:border-t-0 lg:border-l-4 border-white p-5 flex flex-col gap-6 shrink-0 z-20 overflow-y-auto">
              
              {/* Dynamic vocal matching board */}
              <VoiceController
                selectedCharacter={selectedCharacter}
                onCommandTriggered={handleCommandTriggered}
                cooldowns={cooldowns}
              />

              {/* Game Cheat-Sheet instruction details panel */}
              <div className="bg-slate-950 border-4 border-white p-4 flex flex-col gap-4 shadow-[6px_6px_0px_0px_rgba(255,255,255,0.15)]">
                <h4 className="text-xs font-black font-archivo tracking-widest text-[#FDE047] uppercase flex items-center gap-2 border-b-2 border-white/20 pb-2.5">
                  <BookOpen className="h-4 w-4 text-[#FDE047]" /> CHARACTER ABILITY INDEX
                </h4>

                <div className="flex flex-col gap-3 text-xs text-white">
                  <div className="p-3 border-2 border-white bg-blue-900/45">
                    <p className="font-black text-[#FDE047] flex items-center gap-1 uppercase font-archivo">⚡ SHELDON (FLASH SPEED-SHIELD)</p>
                    <p className="text-slate-200 text-[11.5px] mt-1 uppercase font-mono font-medium leading-relaxed">
                      Sprints forward, repelling rivals & vacuuming particles instantly.
                    </p>
                  </div>

                  <div className="p-3 border-2 border-white bg-red-900/40">
                    <p className="font-black text-[#FDE047] flex items-center gap-1 uppercase font-archivo">👓 LEONARD (ASTHMA GRAVITY-FREEZE)</p>
                    <p className="text-slate-200 text-[11.5px] mt-1 uppercase font-mono font-medium leading-relaxed">
                      Triggers deep cold zone trails & dumps high mass nutrition behind him.
                    </p>
                  </div>

                  <div className="p-3 border-2 border-white bg-purple-900/40">
                    <p className="font-black text-[#FDE047] flex items-center gap-1 uppercase font-archivo">🚀 HOWARD (ZERO-G GLIDE)</p>
                    <p className="text-slate-200 text-[11.5px] mt-1 uppercase font-mono font-medium leading-relaxed">
                      Loses friction limits & freezes everyone with his legendary mother cry.
                    </p>
                  </div>

                  <div className="p-3 border-2 border-white bg-emerald-900/40">
                    <p className="font-black text-[#FDE047] flex items-center gap-1 uppercase font-archivo">🍹 RAJ (COCKTAIL MUTISM INVISIBILITY)</p>
                    <p className="text-slate-200 text-[11.5px] mt-1 uppercase font-mono font-medium leading-relaxed">
                      Active invisibility and grants explosion armor to blast bots away.
                    </p>
                  </div>

                  <div className="p-3 border-2 border-white bg-amber-600/40">
                    <p className="font-black text-black flex items-center gap-1 uppercase font-archivo bg-[#FDE047] px-1 py-0.5 w-max">🍷 PENNY (WINE SLIP-TRACTION)</p>
                    <p className="text-slate-100 text-[11.5px] mt-1.5 uppercase font-mono font-medium leading-relaxed">
                      Bounces slip trails & charm-pulls trailing physicists into her trap.
                    </p>
                  </div>
                </div>
              </div>

              {/* Navigation button to pick another character */}
              <button
                onClick={() => setInGame(false)}
                id="back-select-btn"
                className="w-full py-4 bg-black border-4 border-white text-[#FDE047] font-black text-sm uppercase tracking-widest hover:bg-slate-900 transition btn active:translate-y-1 active:shadow-none cursor-pointer"
              >
                ← SELECT NEW HIGGS BOSON
              </button>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t-4 border-white bg-black text-center py-5 px-6 text-[10px] text-slate-400 font-mono uppercase font-bold flex flex-col md:flex-row items-center justify-between gap-3">
        <p>© 2026 BBT SNAKE.IO ARENA. CRAFTED WITH ROBUST CANVAS ACCELERATION & VOICE ENGINE.</p>
        <div className="flex gap-5">
          <span>COGNITIVE STATUS: OK</span>
          <span>BAZINGA V1.4.2</span>
        </div>
      </footer>
    </div>
  );
}
