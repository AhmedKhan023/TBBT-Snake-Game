import React, { useEffect, useState, useRef } from "react";
import { Character, DialogueCommand } from "../types";
import { Mic, MicOff, Volume2, Sparkles, Keyboard } from "lucide-react";
import audio from "../utils/audio";

interface VoiceControllerProps {
  selectedCharacter: Character;
  onCommandTriggered: (command: DialogueCommand) => void;
  cooldowns: Record<string, number>; // Maps command text to cooldown timestamps
}

export const VoiceController: React.FC<VoiceControllerProps> = ({
  selectedCharacter,
  onCommandTriggered,
  cooldowns,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [hasMicSupport, setHasMicSupport] = useState(false);
  const [showHotkeysHelp, setShowHotkeysHelp] = useState(true);
  
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check for web speech recognition API
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      setHasMicSupport(true);
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = (event: any) => {
        let currentTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
        }
        
        const cleanText = currentTranscript.toLowerCase().trim();
        setTranscript(cleanText);

        // Check if any available character voice keywords are spoken
        selectedCharacter.voiceCommands.forEach((cmd) => {
          const matchTarget = cmd.text.toLowerCase().replace(/[^a-z0-9\s]/g, "");
          const spokenClean = cleanText.replace(/[^a-z0-9\s]/g, "");

          if (spokenClean.includes(matchTarget)) {
            // Trigger command if not on active cooldown
            const now = Date.now();
            const lastUsed = cooldowns[cmd.text] || 0;
            if (now - lastUsed >= cmd.cooldownMs) {
              onTrigger(cmd);
              // reset transcript to prevent double triggers
              setTranscript("");
              if (recognitionRef.current) {
                try {
                  recognitionRef.current.stop();
                  setTimeout(() => {
                    if (isListening) recognitionRef.current.start();
                  }, 400);
                } catch (e) {}
              }
            }
          }
        });
      };

      rec.onerror = (e: any) => {
        console.warn("Speech recognition error:", e);
        if (e.error === "not-allowed") {
          setIsListening(false);
        }
      };

      rec.onend = () => {
        // Autorestart if we want to keep listening
        if (isListening) {
          try {
            recognitionRef.current.start();
          } catch (e) {}
        }
      };

      recognitionRef.current = rec;
    } else {
      setHasMicSupport(false);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, [selectedCharacter, isListening, cooldowns]);

  // Handle hotkeys (keyboard triggering 1, 2, 3 as shortcuts)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      
      if (e.key === "1") {
        triggerIndex(0);
      } else if (e.key === "2") {
        triggerIndex(1);
      } else if (e.key === "3") {
        triggerIndex(2);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCharacter, cooldowns]);

  const toggleMic = () => {
    if (!hasMicSupport) {
      alert("Web Speech Recognition is not supported in this browser. Please use the Click/Hotkey controls instead!");
      return;
    }

    if (isListening) {
      setIsListening(false);
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    } else {
      setIsListening(true);
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error("Failed to start speech recognition:", e);
      }
    }
  };

  const triggerIndex = (index: number) => {
    if (index >= 0 && index < selectedCharacter.voiceCommands.length) {
      const cmd = selectedCharacter.voiceCommands[index];
      const now = Date.now();
      const lastUsed = cooldowns[cmd.text] || 0;
      if (now - lastUsed >= cmd.cooldownMs) {
        onTrigger(cmd);
      }
    }
  };

  const onTrigger = (cmd: DialogueCommand) => {
    // Say it!
    audio.speakDialogue(cmd.text, selectedCharacter.id);
    // Execute power
    onCommandTriggered(cmd);

    // Briefly flash transcript visually
    setTranscript(`"${cmd.text.toUpperCase()}!"`);
    setTimeout(() => {
      setTranscript("");
    }, 2000);
  };

  return (
    <div id="voice-command-hud" className="bg-[#0F172A] border-4 border-white p-4 shadow-[8px_8px_0px_0px_rgba(253,224,71,1)] max-w-md w-full text-white flex flex-col gap-3">
      <div className="flex items-center justify-between pb-2 border-b-2 border-white/20">
        <div className="flex flex-col">
          <div className="text-[10px] font-black uppercase text-amber-400 tracking-wider font-mono">
            CALTECH VOCAL INTERACTION
          </div>
          <p className="text-xs text-slate-400 font-bold uppercase font-mono">SHOUT LINES TO LAUNCH SKILLS</p>
        </div>

        <button
          onClick={toggleMic}
          id="mic-toggle-btn"
          className={`flex items-center gap-2 px-3 py-2 border-2 border-white uppercase text-xs font-black cursor-pointer transition-all duration-200 ${
            isListening
              ? "bg-red-600 text-white animate-pulse shadow-[3px_3px_0px_0px_rgba(255,255,255,1)]"
              : "bg-black hover:bg-slate-900 text-slate-300 shadow-[3px_3px_0px_0px_rgba(251,191,36,1)]"
          }`}
          title={hasMicSupport ? "Toggle Microphone Recognition" : "Microphone unsupported"}
        >
          {isListening ? (
            <>
              <Mic className="h-3.5 w-3.5" />
              <span>LISTENING</span>
            </>
          ) : (
            <>
              <MicOff className="h-3.5 w-3.5" />
              <span>{hasMicSupport ? "MIC RESET" : "MIC OFF"}</span>
            </>
          )}
        </button>
      </div>

      {/* Spoken Word Feedback Indicator */}
      {isListening && (
        <div className="min-h-12 flex flex-col justify-center px-3 py-2 border-2 border-white bg-black">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-black font-mono text-red-500 uppercase tracking-widest flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-ping"></span> INTENSITY METER
            </span>
            <span className="text-[9px] text-slate-500 font-mono uppercase font-black">Voice Signal</span>
          </div>
          <p className="text-xs font-black italic text-[#FDE047] uppercase font-archivo">
            {transcript ? `"${transcript}"` : "...waiting for voice commands..."}
          </p>
        </div>
      )}

      {/* Interactive Dialogue Bubbles/Click trigger deck */}
      <div className="flex flex-col gap-2.5 mt-1">
        <p className="text-xs font-black text-white flex items-center gap-1.5 uppercase tracking-widest font-mono">
          <Volume2 className="h-3.5 w-3.5 text-amber-400" /> DECK TRANSCRIPT SHORTCUTS
        </p>

        <div className="grid grid-cols-1 gap-2.5">
          {selectedCharacter.voiceCommands.map((cmd, index) => {
            const now = Date.now();
            const lastUsed = cooldowns[cmd.text] || 0;
            const diff = now - lastUsed;
            const isOnCooldown = diff < cmd.cooldownMs;
            const cooldownPct = isOnCooldown ? Math.max(0, 100 - (diff / cmd.cooldownMs) * 100) : 0;
            const remainingSec = isOnCooldown ? Math.ceil((cmd.cooldownMs - diff) / 1000) : 0;

            const formattedCommand = cmd.text.toUpperCase();

            return (
              <button
                key={cmd.text}
                id={`dialogue-shout-${index}`}
                disabled={isOnCooldown}
                onClick={() => triggerIndex(index)}
                className={`relative overflow-hidden flex flex-col items-start p-3 border-2 text-left cursor-pointer transition-all duration-200 ${
                  isOnCooldown
                    ? "bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed opacity-65"
                    : "bg-slate-900 hover:bg-black border-white hover:border-yellow-300 text-white hover:-translate-y-0.5 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.15)] hover:shadow-[4px_4px_0px_0px_rgba(253,224,71,1)]"
                }`}
              >
                {/* Visual progress bar overlay on cooldown */}
                {isOnCooldown && (
                  <div
                    className="absolute bottom-0 left-0 top-0 bg-red-600/15 transition-all duration-100 ease-linear"
                    style={{ width: `${cooldownPct}%` }}
                  ></div>
                )}

                <div className="w-full flex items-center justify-between gap-2 z-10">
                  <span className="text-[10px] font-black font-mono bg-black border border-white/20 px-2 py-0.5 text-[#FDE047]">
                    KEY {index + 1}
                  </span>
                  
                  <span className="text-[10px] font-mono leading-none font-bold">
                    {isOnCooldown ? (
                      <span className="text-red-400 font-black px-1.5 py-0.5 border border-red-500/25 bg-red-950/20">CHARGING: {remainingSec}S</span>
                    ) : (
                      <span className="text-emerald-400 font-bold uppercase tracking-widest text-[9px] bg-emerald-950/40 border border-emerald-500/35 px-1.5 py-0.5">READY</span>
                    )}
                  </span>
                </div>

                <div className="mt-2.5 z-10 w-full">
                  <p className="text-sm font-black text-white italic tracking-tight uppercase font-archivo leading-none">
                    &ldquo;{cmd.text}&rdquo;
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1 uppercase font-mono leading-tight font-medium">
                    {cmd.effect}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
