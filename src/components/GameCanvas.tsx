import React, { useEffect, useRef, useState } from "react";
import {
  Character,
  CharacterId,
  Food,
  LeaderboardEntry,
  Particle,
  Point,
  Snake,
  SnakeSegment,
} from "../types";
import { CHARACTERS } from "../characters";
import { audio } from "../utils/audio";
import { Trophy, Compass, RotateCcw, Volume2, VolumeX, Swords, AlertCircle, Play, Mic, Pause } from "lucide-react";
import { ArenaMap } from "../data/maps";

interface GameCanvasProps {
  playerCharacter: Character;
  selectedMap: ArenaMap;
  activeCommandTrigger: { text: string; time: number } | null;
  onLeaderboardUpdate: (score: number) => void;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  onToggleSound: (enabled: boolean) => void;
  onToggleVoice: (enabled: boolean) => void;
}

const MAP_SIZE = 2400; // Total Arena size of the board
const INITIAL_LENGTH = 15;
const BOT_COUNT = 8;
const SEGMENT_DISTANCE = 11; // Distance between snake segments
const HEAD_RADIUS = 16;
const BODY_RADIUS = 12;

export const GameCanvas: React.FC<GameCanvasProps> = ({
  playerCharacter,
  selectedMap,
  activeCommandTrigger,
  onLeaderboardUpdate,
  soundEnabled,
  voiceEnabled,
  onToggleSound,
  onToggleVoice,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Core Game State
  const [gameOver, setGameOver] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const isPausedRef = useRef(false);
  const [score, setScore] = useState(0);
  const [highestScore, setHighestScore] = useState(() => {
    return Number(localStorage.getItem("bbt_snake_high_score") || "0");
  });
  
  // Ref-based performance storage for high-frequency game ticks.
  // This completely eliminates React infinite re-render loops during canvas animation.
  const stateRef = useRef<{
    player: Snake;
    bots: Snake[];
    foods: Food[];
    particles: Particle[];
    asthmaZones: { x: number; y: number; radius: number; durationMs: number; createdAt: number; color: string }[];
    wineZones: { x: number; y: number; radius: number; durationMs: number; createdAt: number; color: string }[];
    mousePos: Point;
    cooldowns: Record<string, number>;
  }>({
    player: createInitialSnake("player", "Player (You)", playerCharacter.id, false),
    bots: [],
    foods: [],
    particles: [],
    asthmaZones: [],
    wineZones: [],
    mousePos: { x: MAP_SIZE / 2, y: MAP_SIZE / 2 },
    cooldowns: {},
  });

  const [liveLeaderboard, setLiveLeaderboard] = useState<{ name: string; score: number; isPlayer: boolean; characterId: CharacterId }[]>([]);
  const [activeCooldowns, setActiveCooldowns] = useState<Record<string, number>>({});
  const [killEvents, setKillEvents] = useState<{
    id: string;
    killerName: string;
    killerIcon: string;
    killedName: string;
    killedIcon: string;
    timestamp: number;
  }[]>([]);

  // Helper names for non-main bots
  const fallbackGuestBots = [
    { name: "Bernadette", charId: CharacterId.PENNY },
    { name: "Dr. Beverly", charId: CharacterId.LEONARD },
    { name: "Stuart Bloom", charId: CharacterId.RAJ },
    { name: "Amy Farrah Fowler", charId: CharacterId.SHELDON },
    { name: "Barry Kripke", charId: CharacterId.HOWARD },
    { name: "Leslie Winkle", charId: CharacterId.LEONARD },
    { name: "Professor Proton", charId: CharacterId.SHELDON },
    { name: "Zack Johnson", charId: CharacterId.PENNY }
  ];

  function createInitialSnake(
    id: string,
    name: string,
    charId: CharacterId,
    isBot: boolean,
    spawnX?: number,
    spawnY?: number
  ): Snake {
    const char = CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
    const x = spawnX !== undefined ? spawnX : Math.random() * (MAP_SIZE - 400) + 200;
    const y = spawnY !== undefined ? spawnY : Math.random() * (MAP_SIZE - 400) + 200;
    const initialAngle = Math.random() * Math.PI * 2;

    const segments: SnakeSegment[] = [];
    for (let i = 0; i < INITIAL_LENGTH; i++) {
      segments.push({
        x: x - Math.cos(initialAngle) * i * SEGMENT_DISTANCE,
        y: y - Math.sin(initialAngle) * i * SEGMENT_DISTANCE,
        angle: initialAngle,
      });
    }

    return {
      id,
      name,
      characterId: charId,
      segments,
      speed: 3,
      baseSpeed: 3,
      angle: initialAngle,
      targetAngle: initialAngle,
      score: INITIAL_LENGTH * 10,
      color: char.color,
      borderColor: char.borderColor,
      secondaryColor: char.secondaryColor,
      isDead: false,
      isBot,
      powerActive: false,
      powerTimeRemaining: 0,
      powerCooldown: 0,
      lastShoutedTime: 0,
      activeShout: null,
      lastPowerUsedAt: 0,
      isBoosting: false,
    };
  }

  // Handle manual/mic triggering of dialogue powers
  useEffect(() => {
    if (activeCommandTrigger && isPlaying) {
      const now = Date.now();
      const cmdText = activeCommandTrigger.text.toLowerCase();
      
      const pChar = CHARACTERS.find((c) => c.id === playerCharacter.id);
      if (!pChar) return;

      const matchingCmd = pChar.voiceCommands.find(
        (c) => c.text.toLowerCase() === cmdText
      );

      if (matchingCmd) {
        stateRef.current.cooldowns[matchingCmd.text] = now;
        setActiveCooldowns({ ...stateRef.current.cooldowns });
        
        // Trigger Sheldon, Leonard, etc power effects
        triggerPowerEffect(stateRef.current.player, matchingCmd.text);
      }
    }
  }, [activeCommandTrigger, isPlaying]);

  // Synchronize audio configuration
  useEffect(() => {
    audio.toggleSound(soundEnabled);
    audio.toggleVoice(voiceEnabled);
  }, [soundEnabled, voiceEnabled]);

  // Initialize and Reset Game
  const restartGame = () => {
    const pChar = CHARACTERS.find((c) => c.id === playerCharacter.id) || playerCharacter;
    
    // Spawn player in the center
    const playerSnake = createInitialSnake(
      "player",
      "Player (You)",
      pChar.id,
      false,
      MAP_SIZE / 2,
      MAP_SIZE / 2
    );

    // Spawn 8 bot snakes randomly representing other cast members
    const newBots: Snake[] = [];
    const usedIndices = new Set<number>();

    // Guaranteed other cast characters
    CHARACTERS.forEach((c) => {
      if (c.id !== playerCharacter.id) {
        newBots.push(
          createInitialSnake(
            `bot_${c.id}`,
            c.name.replace("Dr. ", ""),
            c.id,
            true
          )
        );
      }
    });

    // Fill the rest with guest characters
    while (newBots.length < BOT_COUNT) {
      const guest = fallbackGuestBots[Math.floor(Math.random() * fallbackGuestBots.length)];
      const uniqueId = `bot_guest_${Math.random().toString(36).substr(2, 6)}`;
      newBots.push(
        createInitialSnake(uniqueId, guest.name, guest.charId, true)
      );
    }

    // Spawn rich initial food spread
    const initialFoods: Food[] = [];
    for (let i = 0; i < 240; i++) {
      initialFoods.push(spawnFoodItem());
    }

    stateRef.current = {
      player: playerSnake,
      bots: newBots,
      foods: initialFoods,
      particles: [],
      asthmaZones: [],
      wineZones: [],
      mousePos: { x: MAP_SIZE / 2 + 100, y: MAP_SIZE / 2 },
      cooldowns: {},
    };

    setGameOver(false);
    setIsPlaying(true);
    setIsPaused(false);
    isPausedRef.current = false;
    setScore(playerSnake.score);
    setActiveCooldowns({});
    setKillEvents([]);
  };

  const spawnFoodItem = (x?: number, y?: number, bigValue?: number): Food => {
    const isSpecialValue = bigValue !== undefined;
    const colors = ["#ff3e3e", "#ffd43b", "#4dabf7", "#51cf66", "#f783ac", "#ae3ec9", "#ffa94d"];
    
    return {
      id: Math.random().toString(36).substr(2, 9),
      x: x !== undefined ? x : Math.random() * (MAP_SIZE - 40) + 20,
      y: y !== undefined ? y : Math.random() * (MAP_SIZE - 40) + 20,
      value: isSpecialValue ? bigValue : Math.floor(Math.random() * 5) + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      pulsate: Math.random() * Math.PI,
    };
  };

  const triggerPowerEffect = (snake: Snake, commandText: string) => {
    const now = Date.now();
    snake.powerActive = true;
    snake.powerTimeRemaining = 350; // frames (~5-6s)
    snake.lastShoutedTime = now;
    snake.activeShout = {
      text: commandText.toUpperCase() + "!",
      durationMs: 2500,
      startTime: now
    };

    // Play specific dynamic retro synthesizer sound effect
    audio.playPowerSound(snake.characterId);

    // Apply specific BBT powers to state
    switch (snake.characterId) {
      case CharacterId.SHELDON:
        if (commandText.includes("bazinga")) {
          // Shield + speedy food pull
          snake.speed = 6.0;
          snake.shieldActive = true;
        } else if (commandText.includes("spot")) {
          // Shockwave pushes surrounding bots
          spawnShockwaveParticles(snake.segments[0], "#ffd43b");
          stateRef.current.bots.forEach((b) => {
            const dist = getDistance(snake.segments[0], b.segments[0]);
            if (dist < 320 && b.id !== snake.id) {
              const dx = b.segments[0].x - snake.segments[0].x;
              const dy = b.segments[0].y - snake.segments[0].y;
              const angle = Math.atan2(dy, dx);
              b.angle = angle;
              b.targetAngle = angle;
              b.segments.forEach((seg) => {
                seg.x += Math.cos(angle) * 110;
                seg.y += Math.sin(angle) * 110;
              });
              b.activeShout = {
                text: "Ouch! Physics!",
                durationMs: 1500,
                startTime: now
              };
            }
          });
        } else if (commandText.includes("knock")) {
          // Sheldon Triple Dash
          snake.speed = 7.5;
          setTimeout(() => { if (!snake.isDead) snake.speed = snake.baseSpeed; }, 2000);
        }
        break;

      case CharacterId.LEONARD:
        if (commandText.includes("asthma")) {
          // Drop asthma clouds that shrink & slow down enemies
          const intervalId = setInterval(() => {
            if (snake.isDead || !snake.powerActive) {
              clearInterval(intervalId);
              return;
            }
            stateRef.current.asthmaZones.push({
              x: snake.segments[snake.segments.length - 1].x,
              y: snake.segments[snake.segments.length - 1].y,
              radius: 110,
              durationMs: 4000,
              createdAt: Date.now(),
              color: "rgba(81, 207, 102, 0.45)"
            });
          }, 300);
          setTimeout(() => clearInterval(intervalId), 4500);
        } else if (commandText.includes("penny please")) {
          // Draw nearby food directly to head
          const head = snake.segments[0];
          stateRef.current.foods.forEach((f) => {
            const dist = getDistance(head, f);
            if (dist < 400) {
              f.x = head.x + (f.x - head.x) * 0.2;
              f.y = head.y + (f.y - head.y) * 0.2;
            }
          });
        } else if (commandText.includes("babies")) {
          // Spawns 5 high value food atoms behind tail
          const tail = snake.segments[snake.segments.length - 1];
          for (let i = 0; i < 5; i++) {
            stateRef.current.foods.push(spawnFoodItem(tail.x + (Math.random() * 60 - 30), tail.y + (Math.random() * 60 - 30), 20));
          }
        }
        break;

      case CharacterId.HOWARD:
        if (commandText.includes("astronaut")) {
          // Weightless Zero-G speed glide
          snake.speed = 6.2;
          // Howard becomes immune to crash but has loose slippery control
          snake.shieldActive = true;
        } else if (commandText.includes("date")) {
          // Maternal Scream stuns bots for 3 seconds
          stateRef.current.bots.forEach((b) => {
            const dist = getDistance(snake.segments[0], b.segments[0]);
            if (dist < 600) {
              b.speed = 0.5;
              b.activeShout = {
                text: "Mrs. Wolowitz is scary!",
                durationMs: 2000,
                startTime: now
              };
              setTimeout(() => {
                b.speed = b.baseSpeed;
              }, 3000);
            }
          });
        } else if (commandText.includes("mademoiselle")) {
          // Vacuum food instantly within radius
          const head = snake.segments[0];
          stateRef.current.foods.forEach((f) => {
            const d = getDistance(head, f);
            if (d < 350) {
              f.x = head.x;
              f.y = head.y;
            }
          });
        }
        break;

      case CharacterId.RAJ:
        if (commandText.includes("women")) {
          // Invisiblity stealth mutism
          snake.invisibleActive = true;
          snake.shieldActive = true;
        } else if (commandText.includes("sweater vest")) {
          // Shield armor
          snake.shieldActive = true;
        } else if (commandText.includes("house")) {
          // Shockwave turns foods into gold multiplier chunks
          const head = snake.segments[0];
          stateRef.current.foods.forEach((f) => {
            if (getDistance(head, f) < 300) {
              f.value = 35;
              f.color = "#ffd43b"; // glow gold
            }
          });
          spawnShockwaveParticles(head, "#fd7e14");
        }
        break;

      case CharacterId.PENNY:
        if (commandText.includes("crap")) {
          // Drop wine slip zones
          const intervalId = setInterval(() => {
            if (snake.isDead || !snake.powerActive) {
              clearInterval(intervalId);
              return;
            }
            stateRef.current.wineZones.push({
              x: snake.segments[snake.segments.length - 1].x,
              y: snake.segments[snake.segments.length - 1].y,
              radius: 120,
              durationMs: 5000,
              createdAt: Date.now(),
              color: "rgba(230, 73, 128, 0.4)"
            });
          }, 400);
          setTimeout(() => clearInterval(intervalId), 4500);
        } else if (commandText.includes("sweetie")) {
          // Charm: Make adjacent bots steer towards Penny's tail
          const tail = snake.segments[snake.segments.length - 1];
          stateRef.current.bots.forEach((b) => {
            if (getDistance(tail, b.segments[0]) < 450) {
              const angle = Math.atan2(tail.y - b.segments[0].y, tail.x - b.segments[0].x);
              b.targetAngle = angle;
              b.activeShout = {
                text: "Yes, Penny? 😍",
                durationMs: 1500,
                startTime: now
              };
            }
          });
        } else if (commandText.includes("physics")) {
          // Drain adjacent snake sizes
          const head = snake.segments[0];
          stateRef.current.bots.forEach((b) => {
            if (getDistance(head, b.segments[0]) < 280) {
              if (b.segments.length > 8) {
                b.segments.splice(-4);
                b.score -= 40;
                // Spawn cake pieces around Penny
                for (let i = 0; i < 4; i++) {
                  stateRef.current.foods.push(
                    spawnFoodItem(
                      head.x + (Math.random() * 80 - 40),
                      head.y + (Math.random() * 80 - 40),
                      15
                    )
                  );
                }
              }
            }
          });
        }
        break;
    }
  };

  const spawnShockwaveParticles = (center: Point, color: string) => {
    for (let i = 0; i < 35; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 4;
      stateRef.current.particles.push({
        id: Math.random().toString(),
        x: center.x,
        y: center.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        radius: Math.random() * 4 + 2,
        alpha: 1.0,
        life: 1.0,
      });
    }
  };

  const spawnBoostSparks = (center: Point, color: string, angle: number) => {
    const backAngle = angle + Math.PI + (Math.random() * 0.6 - 0.3);
    const speed = Math.random() * 3 + 1.5;
    stateRef.current.particles.push({
      id: Math.random().toString(),
      x: center.x,
      y: center.y,
      vx: Math.cos(backAngle) * speed,
      vy: Math.sin(backAngle) * speed,
      color,
      radius: Math.random() * 3.5 + 1.2,
      alpha: 1.0,
      life: Math.random() * 0.4 + 0.3,
    });
  };

  const spawnAbsorbedEnergySparks = (center: Point, color: string) => {
    for (let i = 0; i < 24; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3 + 1.5;
      stateRef.current.particles.push({
        id: Math.random().toString(),
        x: center.x,
        y: center.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: color || "#10B981", // Emerald green energy absorption color
        radius: Math.random() * 4.5 + 2,
        alpha: 1.0,
        life: Math.random() * 0.5 + 0.5,
      });
    }
  };

  const getDistance = (p1: Point, p2: Point) => {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    return Math.sqrt(dx * dx + dy * dy);
  };

  // Trigger random power utilization for Bot Snakes
  const handleBotTriggers = (bot: Snake, now: number) => {
    if (now - bot.lastPowerUsedAt > 12000 + Math.random() * 10000) {
      const char = CHARACTERS.find((c) => c.id === bot.characterId);
      if (char) {
        const randomCmd = char.voiceCommands[Math.floor(Math.random() * char.voiceCommands.length)];
        triggerPowerEffect(bot, randomCmd.text);
        bot.lastPowerUsedAt = now;

        // Occasionally speech synthesize bot voice as well!
        if (Math.random() < 0.4 && voiceEnabled) {
          audio.speakDialogue(randomCmd.text, bot.characterId);
        }
      }
    }
  };

  // Main Canvas Setup and Animation Loop
  useEffect(() => {
    let animationId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Resize observer handling to ensure precise coordinate tracking on any layout
    const resizeCanvas = () => {
      if (containerRef.current && canvas) {
        canvas.width = containerRef.current.clientWidth;
        canvas.height = containerRef.current.clientHeight;
      }
    };

    const observer = new ResizeObserver(() => resizeCanvas());
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    resizeCanvas();

    // Track mouse inputs / touch events for steering
    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mouseCanvasX = e.clientX - rect.left;
      const mouseCanvasY = e.clientY - rect.top;

      const playerHead = stateRef.current.player.segments[0];
      
      // Calculate delta to convert pointer relation to absolute arena coordinates
      const camX = playerHead.x - canvas.width / 2;
      const camY = playerHead.y - canvas.height / 2;

      stateRef.current.mousePos = {
        x: mouseCanvasX + camX,
        y: mouseCanvasY + camY,
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const rect = canvas.getBoundingClientRect();
        const touchCanvasX = e.touches[0].clientX - rect.left;
        const touchCanvasY = e.touches[0].clientY - rect.top;

        const playerHead = stateRef.current.player.segments[0];
        const camX = playerHead.x - canvas.width / 2;
        const camY = playerHead.y - canvas.height / 2;

        stateRef.current.mousePos = {
          x: touchCanvasX + camX,
          y: touchCanvasY + camY,
        };
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.target && (e.target as HTMLElement).closest("button")) return;
      stateRef.current.player.isBoosting = true;
    };

    const handleMouseUp = () => {
      stateRef.current.player.isBoosting = false;
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.target && (e.target as HTMLElement).closest("button")) return;
      stateRef.current.player.isBoosting = true;
    };

    const handleTouchEnd = () => {
      stateRef.current.player.isBoosting = false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        stateRef.current.player.isBoosting = true;
      }
      if (e.code === "Escape" || e.key.toLowerCase() === "p") {
        if (isPlaying && !gameOver) {
          e.preventDefault();
          const nextVal = !isPausedRef.current;
          setIsPaused(nextVal);
          isPausedRef.current = nextVal;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        stateRef.current.player.isBoosting = false;
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    // Loop tick tracker
    const gameLoop = () => {
      if (!isPlaying || gameOver) return;

      if (isPausedRef.current) {
        animationId = requestAnimationFrame(gameLoop);
        return;
      }

      const now = Date.now();
      const st = stateRef.current;
      const player = st.player;

      // 1. UPDATE PLAYER PHYSICS
      if (!player.isDead) {
        const playerHead = player.segments[0];
        // Rotate towards mouse coordinate
        const dx = st.mousePos.x - playerHead.x;
        const dy = st.mousePos.y - playerHead.y;
        player.targetAngle = Math.atan2(dy, dx);

        // Smoothly rotate
        let angleDiff = player.targetAngle - player.angle;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        player.angle += angleDiff * 0.12;

        // Adjust speed back to base if power runs out
        if (player.powerActive) {
          player.powerTimeRemaining--;
          if (player.powerTimeRemaining <= 0) {
            player.powerActive = false;
            player.shieldActive = false;
            player.invisibleActive = false;
            player.speed = player.baseSpeed;
          }
        }

        // Apply slide constraints on active wine spills
        let densitySlowdown = 1.0;
        st.wineZones.forEach((w) => {
          if (getDistance(playerHead, w) < w.radius) {
            densitySlowdown = 0.5; // Slip zone causes heavy inertia
            player.angle += Math.sin(now / 150) * 0.1; // wild slide
          }
        });

        // Apply slow limits inside Leonard's asthma zones
        st.asthmaZones.forEach((az) => {
          if (getDistance(playerHead, az) < az.radius) {
            densitySlowdown = 0.35;
          }
        });

        let currentSpeed = player.speed;
        if (player.isBoosting && player.score > 80) {
          currentSpeed = player.speed * 1.8; // 80% speed boost!
          
          if (Math.random() < 0.12 && player.segments.length > 5) {
            player.score -= 3;
            if (player.score < 50) player.score = 50; // Keep minimum score
            const popped = player.segments.pop();
            if (popped) {
              st.foods.push({
                id: Math.random().toString(36).substr(2, 9),
                x: popped.x + (Math.random() * 10 - 5),
                y: popped.y + (Math.random() * 10 - 5),
                value: 2,
                color: player.color, // Color trail matching character
                pulsate: Math.random() * Math.PI,
              });
            }
          }
        }

        const activeSpeed = currentSpeed * densitySlowdown;
        const newHeadX = playerHead.x + Math.cos(player.angle) * activeSpeed;
        const newHeadY = playerHead.y + Math.sin(player.angle) * activeSpeed;

        // Apply boundaries
        const boundedHeadX = Math.max(10, Math.min(MAP_SIZE - 10, newHeadX));
        const boundedHeadY = Math.max(10, Math.min(MAP_SIZE - 10, newHeadY));

        // Shift segments
        const newSegments: SnakeSegment[] = [{ x: boundedHeadX, y: boundedHeadY, angle: player.angle }];
        
        let prevPoint = newSegments[0];
        for (let i = 1; i < player.segments.length; i++) {
          const seg = player.segments[i];
          const dist = getDistance(prevPoint, seg);
          if (dist > SEGMENT_DISTANCE) {
            const angle = Math.atan2(prevPoint.y - seg.y, prevPoint.x - seg.x);
            seg.x = prevPoint.x - Math.cos(angle) * SEGMENT_DISTANCE;
            seg.y = prevPoint.y - Math.sin(angle) * SEGMENT_DISTANCE;
            seg.angle = angle;
          }
          newSegments.push(seg);
          prevPoint = seg;
        }
        player.segments = newSegments;

        // Spawn tail sparks during player speed boost
        if (player.isBoosting && player.score > 80 && player.segments.length > 0) {
          const tail = player.segments[player.segments.length - 1];
          const secondToLast = player.segments[player.segments.length - 2] || player.segments[0];
          spawnBoostSparks(tail, player.color, secondToLast.angle);
        }
      }

      // 2. UPDATE BOT PHYSICS & AI BEHAVIOR
      st.bots.forEach((bot) => {
        if (bot.isDead) return;

        const head = bot.segments[0];
        handleBotTriggers(bot, now);

        // Simple Bot AI: steer toward closest food
        let closestFood: Food | null = null;
        let minDist = 350;
        st.foods.forEach((f) => {
          const d = getDistance(head, f);
          if (d < minDist) {
            minDist = d;
            closestFood = f;
          }
        });

        if (closestFood) {
          bot.targetAngle = Math.atan2((closestFood as Food).y - head.y, (closestFood as Food).x - head.x);
        } else {
          // Wander randomly
          if (Math.random() < 0.05) {
            bot.targetAngle += (Math.random() * 2 - 1) * 0.8;
          }
        }

        // Steer away from edges
        if (head.x < 150) bot.targetAngle = 0;
        else if (head.x > MAP_SIZE - 150) bot.targetAngle = Math.PI;
        
        if (head.y < 150) bot.targetAngle = Math.PI / 2;
        else if (head.y > MAP_SIZE - 150) bot.targetAngle = -Math.PI / 2;

        // Anti-collision pathfinding (dodge nearby snakes)
        st.bots.concat([player]).forEach((other) => {
          if (other.id === bot.id || other.isDead || other.invisibleActive) return;
          const otherHead = other.segments[0];
          const dist = getDistance(head, otherHead);
          if (dist < 120) {
            // steer in opposite direction
            const escapeAngle = Math.atan2(head.y - otherHead.y, head.x - otherHead.x);
            bot.targetAngle = escapeAngle;
          }
        });

        // Rotate bot
        let angleDiff = bot.targetAngle - bot.angle;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        bot.angle += angleDiff * 0.1;

        // Bot Speed and Effects
        if (bot.powerActive) {
          bot.powerTimeRemaining--;
          if (bot.powerTimeRemaining <= 0) {
            bot.powerActive = false;
            bot.shieldActive = false;
            bot.invisibleActive = false;
            bot.speed = bot.baseSpeed;
          }
        }

        let botSlowMultiplier = 1.0;
        st.asthmaZones.forEach((az) => {
          if (getDistance(head, az) < az.radius) botSlowMultiplier = 0.4;
        });
        st.wineZones.forEach((w) => {
          if (getDistance(head, w) < w.radius) botSlowMultiplier = 0.5;
        });

        // Organic Bot speed boosting decisions
        if (bot.score > 120 && !bot.isBoosting && Math.random() < 0.01) {
          bot.isBoosting = true;
        } else if (bot.isBoosting && (bot.score < 80 || Math.random() < 0.05)) {
          bot.isBoosting = false;
        }

        let currentBotSpeed = bot.speed;
        if (bot.isBoosting) {
          currentBotSpeed = bot.speed * 1.7; // 70% speed boost for bots
          if (Math.random() < 0.12 && bot.segments.length > 5) {
            bot.score -= 3;
            const popped = bot.segments.pop();
            if (popped) {
              st.foods.push({
                id: Math.random().toString(36).substr(2, 9),
                x: popped.x + (Math.random() * 8 - 4),
                y: popped.y + (Math.random() * 8 - 4),
                value: 2,
                color: bot.color,
                pulsate: Math.random() * Math.PI,
              });
            }
          }
        }

        const activeBotSpeed = currentBotSpeed * botSlowMultiplier;
        const newBotHeadX = Math.max(10, Math.min(MAP_SIZE - 10, head.x + Math.cos(bot.angle) * activeBotSpeed));
        const newBotHeadY = Math.max(10, Math.min(MAP_SIZE - 10, head.y + Math.sin(bot.angle) * activeBotSpeed));

        const newBotSegments: SnakeSegment[] = [{ x: newBotHeadX, y: newBotHeadY, angle: bot.angle }];
        let prevBPoint = newBotSegments[0];
        for (let i = 1; i < bot.segments.length; i++) {
          const seg = bot.segments[i];
          const d = getDistance(prevBPoint, seg);
          if (d > SEGMENT_DISTANCE) {
            const rot = Math.atan2(prevBPoint.y - seg.y, prevBPoint.x - seg.x);
            seg.x = prevBPoint.x - Math.cos(rot) * SEGMENT_DISTANCE;
            seg.y = prevBPoint.y - Math.sin(rot) * SEGMENT_DISTANCE;
            seg.angle = rot;
          }
          newBotSegments.push(seg);
          prevBPoint = seg;
        }
        bot.segments = newBotSegments;

        // Spawn visual sparks for boosting bots
        if (bot.isBoosting && bot.segments.length > 0) {
          const tail = bot.segments[bot.segments.length - 1];
          const secondToLast = bot.segments[bot.segments.length - 2] || bot.segments[0];
          spawnBoostSparks(tail, bot.color, secondToLast.angle);
        }
      });

      // 3. COLLISION DETECTION (Eating food)
      const allSnakes = [player].concat(st.bots).filter((s) => !s.isDead);
      
      st.foods.forEach((f) => {
        allSnakes.forEach((snake) => {
          const head = snake.segments[0];
          // Determine eat radius (Sheldon vacuum has larger intake)
          const eatRadius = (snake.characterId === CharacterId.SHELDON && snake.shieldActive) ? 45 : 22;
          
          if (getDistance(head, f) < eatRadius) {
            // Eat food!
            snake.score += f.value;
            
            // Add segments proportionally
            if (snake.score % 28 === 0 || f.value > 12) {
              const lastSeg = snake.segments[snake.segments.length - 1];
              snake.segments.push({
                x: lastSeg.x,
                y: lastSeg.y,
                angle: lastSeg.angle,
              });
            }

            // Relocate/Respawn eaten food items
            f.x = Math.random() * (MAP_SIZE - 40) + 20;
            f.y = Math.random() * (MAP_SIZE - 40) + 20;
            f.value = Math.floor(Math.random() * 5) + 3;
            f.color = ["#ff3e3e", "#ffd43b", "#4dabf7", "#51cf66", "#f783ac", "#ae3ec9"][Math.floor(Math.random() * 6)];

            // Play crunch POP audio feedback if player ate
            if (snake.id === "player") {
              setScore(snake.score);
              audio.playPop();
            }
          }
        });
      });

      // 4. CRASH & DEATH SYSTEM (Rival head-to-body collisions)
      allSnakes.forEach((attacker) => {
        allSnakes.forEach((victim) => {
          if (attacker.id === victim.id) return;
          if (attacker.invisibleActive || victim.invisibleActive) return; // Silent mutism bypasses damage

          const attackerHead = attacker.segments[0];

          // Check if attacker head crashes into any body segment of victim
          for (let sIdx = 1; sIdx < victim.segments.length; sIdx++) {
            const segment = victim.segments[sIdx];
            if (getDistance(attackerHead, segment) < HEAD_RADIUS + BODY_RADIUS / 2) {
              
              // Sheldon/Howard/Raj active shield blocks collision death entirely
              if (attacker.shieldActive) {
                // Bounce attacker back
                attacker.angle += Math.PI;
                continue;
              }

              // Normal crash: Attacker Dies and splits into delicious atomic food particles!
              attacker.isDead = true;
              audio.playCrash();

              // Spawn food atoms at crash nodes
              attacker.segments.forEach((seg, i) => {
                if (i % 2 === 0) {
                  st.foods.push({
                    id: Math.random().toString(),
                    x: seg.x + (Math.random() * 16 - 8),
                    y: seg.y + (Math.random() * 16 - 8),
                    value: 12,
                    color: attacker.color,
                    pulsate: Math.random() * Math.PI,
                  });
                }
              });

              // Sparks burst
              spawnShockwaveParticles(attackerHead, attacker.color);

              // Reward killer with score/health and size (segments)
              const bonusScore = 120;
              victim.score += bonusScore;
              
              // Grow size immediately by appending segments to the body length
              const lastSeg = victim.segments[victim.segments.length - 1] || victim.segments[0];
              for (let i = 0; i < 5; i++) {
                victim.segments.push({
                  x: lastSeg.x,
                  y: lastSeg.y,
                  angle: lastSeg.angle,
                });
              }

              // Spawn emerald green/cyan energy absorption sparks at killer head
              const killerHead = victim.segments[0];
              spawnAbsorbedEnergySparks(killerHead, "#10B981");

              // Display sitcom shout/feedback
              victim.activeShout = {
                text: `${attacker.name} vaporized! BAZINGA! (+${bonusScore} MASS & SIZE)`,
                durationMs: 2500,
                startTime: now
              };

              // Register Kill Event in logs
              const killerChar = CHARACTERS.find((c) => c.id === victim.characterId);
              const killedChar = CHARACTERS.find((c) => c.id === attacker.characterId);
              const newKill = {
                id: Math.random().toString(36).substring(2, 9),
                killerName: victim.name,
                killerIcon: killerChar?.designDetails.icon || "🐍",
                killedName: attacker.name,
                killedIcon: killedChar?.designDetails.icon || "🐍",
                timestamp: now,
              };
              setKillEvents((prev) => [newKill, ...prev].slice(0, 10));

              // Update primary HUD score immediately if player made the kill
              if (victim.id === "player") {
                setScore(victim.score);
              }

              if (attacker.id === "player") {
                setGameOver(true);
                onLeaderboardUpdate(attacker.score);
                // Save storage high score
                if (attacker.score > highestScore) {
                  setHighestScore(attacker.score);
                  localStorage.setItem("bbt_snake_high_score", attacker.score.toString());
                }
              }
              break;
            }
          }
        });
      });

      // Remove dead bots and respawn them instantly to maintain multiplayer activity
      st.bots = st.bots.filter((bot) => {
        if (bot.isDead) {
          const randChar = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
          const guest = fallbackGuestBots[Math.floor(Math.random() * fallbackGuestBots.length)];
          setTimeout(() => {
            if (isPlaying && !gameOver) {
              st.bots.push(createInitialSnake(
                `bot_respawn_${Math.random()}`,
                guest.name,
                randChar.id,
                true
              ));
            }
          }, 3500); // 3.5s delay
          return false;
        }
        return true;
      });

      // Update environmental clouds
      st.asthmaZones = st.asthmaZones.filter((az) => now - az.createdAt < az.durationMs);
      st.wineZones = st.wineZones.filter((w) => now - w.createdAt < w.durationMs);

      // Clean/Update particles
      st.particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.02;
        p.life -= 0.02;
      });
      st.particles = st.particles.filter((p) => p.life > 0);

      // 5. RENDERING ENGINE
      ctx.fillStyle = selectedMap.bgFillColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Compute camera translations (Lock player in screen center)
      const playerHead = player.segments[0];
      const offsetX = canvas.width / 2 - playerHead.x;
      const offsetY = canvas.height / 2 - playerHead.y;

      // Draw Grid board background texture
      ctx.save();
      ctx.translate(offsetX, offsetY);

      // Custom styled gridlines based on active Map Grid preset
      ctx.strokeStyle = selectedMap.bgGridColor; 
      ctx.lineWidth = 1;
      const gridSpacing = 80;
      
      // Draw gridlines
      for (let x = 0; x <= MAP_SIZE; x += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, MAP_SIZE);
        ctx.stroke();
      }
      for (let y = 0; y <= MAP_SIZE; y += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(MAP_SIZE, y);
        ctx.stroke();
      }

      // Draw boundary border walls
      ctx.strokeStyle = selectedMap.boundaryColor;
      ctx.lineWidth = 12;
      ctx.strokeRect(0, 0, MAP_SIZE, MAP_SIZE);

      // Chalkboard scientific/geek diagrams and quotes matching chosen Map
      ctx.fillStyle = selectedMap.id === "comic_shop" ? "rgba(245, 158, 11, 0.05)" : (selectedMap.id === "hawking_stadium" ? "rgba(168, 85, 247, 0.05)" : "rgba(100, 116, 139, 0.05)");
      ctx.font = "bold 120px 'JetBrains Mono', sans-serif";
      
      const quotes = selectedMap.quotes || [];
      ctx.fillText(quotes[0] || "E = mc²", 400, 600);
      ctx.fillText(quotes[1] || "Schrödinger's Cat 🐈", 1200, 1400);
      ctx.fillText(quotes[2] || "Big Bang Arena", 850, 850);
      ctx.fillText(quotes[3] || "F = G(m₁m₂)/r²", 1500, 2000);

      // Draw active environment hazards
      // Leonard's green asthma puff zones
      st.asthmaZones.forEach((az) => {
        ctx.beginPath();
        const radPulse = az.radius + Math.sin(now / 100) * 10;
        const grad = ctx.createRadialGradient(az.x, az.y, 5, az.x, az.y, radPulse);
        grad.addColorStop(0, "rgba(81, 207, 102, 0.35)");
        grad.addColorStop(0.6, "rgba(81, 207, 102, 0.15)");
        grad.addColorStop(1, "rgba(81, 207, 102, 0)");
        ctx.fillStyle = grad;
        ctx.arc(az.x, az.y, radPulse, 0, Math.PI * 2);
        ctx.fill();
      });

      // Penny's pink wine slick spillages
      st.wineZones.forEach((w) => {
        ctx.beginPath();
        const radPulse = w.radius + Math.cos(now / 120) * 8;
        const grad = ctx.createRadialGradient(w.x, w.y, 5, w.x, w.y, radPulse);
        grad.addColorStop(0, "rgba(230, 73, 128, 0.3)");
        grad.addColorStop(0.7, "rgba(230, 73, 128, 0.1)");
        grad.addColorStop(1, "rgba(230, 73, 128, 0)");
        ctx.fillStyle = grad;
        ctx.arc(w.x, w.y, radPulse, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw foods (takeout boxes, atoms, comics!)
      st.foods.forEach((f) => {
        ctx.save();
        ctx.translate(f.x, f.y);
        
        const sizePulse = 1.0 + Math.sin(now / 150 + f.pulsate) * 0.15;
        const scale = sizePulse * (f.value > 12 ? 1.5 : 1.0);

        // Customize graphic asset designs for special foods
        if (f.value > 15) {
          // A premium takeout box!
          ctx.font = `${Math.floor(18 * scale)}px sans-serif`;
          ctx.fillText("🥡", -10, 8);
        } else if (f.value >= 10 && f.value <= 15) {
          // Cheesecake slices or Science Atom
          ctx.font = `${Math.floor(16 * scale)}px sans-serif`;
          ctx.fillText("🍰", -8, 7);
        } else {
          // Standard glowing quantum atoms
          ctx.beginPath();
          ctx.arc(0, 0, 7 * scale, 0, Math.PI * 2);
          ctx.fillStyle = f.color;
          ctx.shadowBlur = 10;
          ctx.shadowColor = f.color;
          ctx.fill();

          // Outer orbitals
          ctx.beginPath();
          ctx.ellipse(0, 0, 11 * scale, 4 * scale, Math.PI / 4, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      });

      // Draw particles
      st.particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
        ctx.globalAlpha = 1.0;
      });

      // Draw snakes with Custom Skins!
      const activeVisSnakes = allSnakes.concat().sort((a, b) => b.score - a.score);

      activeVisSnakes.forEach((snake) => {
        const segments = snake.segments;
        if (segments.length === 0) return;

        // Draw body segments back to front
        for (let i = segments.length - 1; i > 0; i--) {
          const seg = segments[i];

          // Special selective mutism stealth opacity
          if (snake.invisibleActive) {
            ctx.globalAlpha = 0.15;
          }

          ctx.beginPath();
          // Scale segment radius down matching tails
          const currentRadius = BODY_RADIUS * (1 - (i / segments.length) * 0.35);
          ctx.arc(seg.x, seg.y, currentRadius, 0, Math.PI * 2);
          
          // Outer segment border
          ctx.strokeStyle = snake.borderColor;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Alternating color bands matching sweater vests, turtlenecks or comic logos
          if (i % 2 === 0) {
            ctx.fillStyle = snake.color;
          } else {
            ctx.fillStyle = snake.secondaryColor;
          }
          ctx.fill();

          // Special Sheldon lightning symbol on major chunks
          if (snake.characterId === CharacterId.SHELDON && i % 4 === 0) {
            ctx.fillStyle = "#ffffff";
            ctx.font = "8px 'JetBrains Mono'";
            ctx.fillText("⚡", seg.x - 3, seg.y + 3);
          }

          ctx.globalAlpha = 1.0;
        }

        // DRAW SNAKE HEAD
        const head = segments[0];
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(head.angle);

        if (snake.invisibleActive) {
          ctx.globalAlpha = 0.2;
        }

        // Draw Force Shield Glow aura if active
        if (snake.shieldActive) {
          ctx.shadowBlur = 18;
          ctx.shadowColor = snake.borderColor;
          ctx.beginPath();
          ctx.arc(0, 0, HEAD_RADIUS + 9, 0, Math.PI * 2);
          ctx.strokeStyle = snake.borderColor;
          ctx.lineWidth = 4;
          ctx.stroke();
        }

        // Circular head
        ctx.beginPath();
        ctx.arc(0, 0, HEAD_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = snake.color;
        ctx.lineWidth = 3;
        ctx.strokeStyle = snake.borderColor;
        ctx.stroke();
        ctx.fill();

        // DRAW CHARACTER EXCLUSIVE DECORATIONS (Glasses, hairbows, lightning)
        const charData = CHARACTERS.find((c) => c.id === snake.characterId);
        
        // Glasses for Leonard Hofstadter
        if (charData?.designDetails.headDecor === "glasses") {
          ctx.strokeStyle = "#000";
          ctx.lineWidth = 3;
          // Left Lens
          ctx.beginPath();
          ctx.arc(3, -6, 5, 0, Math.PI * 2);
          ctx.stroke();
          // Right Lens
          ctx.beginPath();
          ctx.arc(3, 6, 5, 0, Math.PI * 2);
          ctx.stroke();
          // Bridge
          ctx.beginPath();
          ctx.moveTo(3, -1);
          ctx.lineTo(3, 1);
          ctx.stroke();
        }

        // Purple turtleneck collars for Howard
        if (charData?.designDetails.headDecor === "turtleneck") {
          ctx.fillStyle = "#4a148c";
          ctx.fillRect(-8, -10, 5, 20);
        }

        // Hairbow for Penny
        if (charData?.designDetails.headDecor === "hairbow") {
          ctx.fillStyle = "#ff4081";
          ctx.beginPath();
          ctx.moveTo(-9, -12);
          ctx.lineTo(-3, -7);
          ctx.lineTo(-3, -15);
          ctx.fill();
        }

        // Eye Pupils rotating towards heading angle
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(6, -6, 5, 0, Math.PI * 2);
        ctx.arc(6, 6, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(8, -6, 2.2, 0, Math.PI * 2);
        ctx.arc(8, 6, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.globalAlpha = 1.0;

        // Draw Floating Dialogue Shout Bubble above head
        if (snake.activeShout && now - snake.activeShout.startTime < snake.activeShout.durationMs) {
          ctx.save();
          ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
          ctx.strokeStyle = snake.borderColor;
          ctx.lineWidth = 1.5;

          const text = snake.activeShout.text;
          ctx.font = "bold 12px sans-serif";
          const measure = ctx.measureText(text);
          const bubbleWidth = measure.width + 16;
          const bubbleHeight = 24;
          const bx = head.x - bubbleWidth / 2;
          const by = head.y - HEAD_RADIUS - 38;

          // Draw rounded rectangle dialog bubble
          ctx.beginPath();
          ctx.roundRect(bx, by, bubbleWidth, bubbleHeight, 6);
          ctx.fill();
          ctx.stroke();

          // Pointer tick
          ctx.beginPath();
          ctx.moveTo(head.x - 5, by + bubbleHeight);
          ctx.lineTo(head.x, by + bubbleHeight + 6);
          ctx.lineTo(head.x + 5, by + bubbleHeight);
          ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
          ctx.fill();

          // Text labels
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.fillText(text, head.x, by + 16);
          ctx.restore();
        } else if (snake.activeShout) {
          snake.activeShout = null; // expire
        }

        // Draw small floating label tag below player
        ctx.save();
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.font = "9px 'JetBrains Mono'";
        const tagText = `${snake.name} (${snake.score})`;
        const w = ctx.measureText(tagText).width + 8;
        ctx.beginPath();
        ctx.roundRect(head.x - w / 2, head.y + HEAD_RADIUS + 7, w, 14, 3);
        ctx.fill();
        ctx.fillStyle = snake.id === "player" ? "#ffd43b" : "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(tagText, head.x, head.y + HEAD_RADIUS + 17);
        ctx.restore();
      });

      ctx.restore(); // Return coordinate grids to normal offset

      // Live scoreboard scoring lists in React
      const mappedScores = allSnakes.map((s) => ({
        name: s.name,
        score: s.score,
        isPlayer: s.id === "player",
        characterId: s.characterId,
      })).sort((a, b) => b.score - a.score);
      
      // Update once in a while to prevent heavy state thrash
      if (Math.random() < 0.1) {
        setLiveLeaderboard(mappedScores.slice(0, 5));
      }

      animationId = requestAnimationFrame(gameLoop);
    };

    animationId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      observer.disconnect();
    };
  }, [isPlaying, gameOver, playerCharacter, selectedMap]);

  // Handle Play trigger button click
  const handleStartGame = () => {
    restartGame();
  };

  return (
    <div className="relative w-full h-full flex flex-col md:flex-row bg-[#0F172A] font-sans select-none overflow-hidden">
      
      {/* HUD left controller pane - Bold Typography style */}
      <div className="w-full md:w-80 md:h-full bg-black border-b-4 md:border-b-0 md:border-r-4 border-white p-5 flex flex-col justify-between overflow-y-auto shrink-0 z-20">
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between border-b-2 border-white/20 pb-3">
            <div>
              <h1 className="text-2xl font-black text-[#FDE047] uppercase tracking-tighter italic font-archivo flex items-center gap-1.5 leading-none">
                SNAKE.IO
              </h1>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase font-mono">Quantum Collision Field</p>
            </div>

            <div className="flex gap-1">
              <button
                onClick={() => onToggleSound(!soundEnabled)}
                className={`p-2 border-2 border-white transition-all duration-150 ${
                  soundEnabled
                    ? "bg-[#FDE047] text-black shadow-[3px_3px_0px_0px_rgba(255,255,255,1)]"
                    : "bg-slate-950 text-slate-500 hover:bg-slate-900"
                }`}
                title={soundEnabled ? "Mute Game Sounds" : "Unmute Game Sounds"}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4 text-black" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Active Player Mini Profile */}
          <div className="bg-[#0F172A] border-2 border-white p-3.5 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.15)]">
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 border-2 border-white flex items-center justify-center text-2xl shadow"
                style={{
                  backgroundColor: playerCharacter.color,
                }}
              >
                {playerCharacter.designDetails.icon}
              </div>
              <div>
                <h3 className="text-base font-black tracking-tight text-white uppercase font-archivo leading-none">{playerCharacter.name.replace("Dr. ", "")}</h3>
                <p className="text-[9px] text-[#FDE047] bg-black border border-white/25 px-1.5 py-0.5 mt-1.5 font-black uppercase font-mono tracking-wider w-max">
                  {playerCharacter.powerName.toUpperCase()}
                </p>
              </div>
            </div>

            <div className="mt-3.5 pt-3.5 border-t-2 border-white/10 grid grid-cols-2 gap-2 text-center">
              <div className="bg-black py-1.5 border border-white/10">
                <p className="text-[9px] text-slate-400 uppercase font-mono font-black">ENERGY MASS</p>
                <p className="text-lg font-black text-white font-archivo leading-none mt-1">{score}</p>
              </div>
              <div className="bg-black py-1.5 border border-white/10">
                <p className="text-[9px] text-slate-400 uppercase font-mono font-black">RECORD HIGH</p>
                <p className="text-lg font-black text-[#FDE047] font-archivo leading-none mt-1">{highestScore}</p>
              </div>
            </div>
          </div>

          {/* Live scoreboard ranking */}
          <div className="bg-slate-950 border-2 border-white p-3.5 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.15)] flex flex-col gap-2.5">
            <h4 className="text-[10px] font-black font-mono uppercase text-[#FDE047] flex items-center gap-1.5 border-b-2 border-white/20 pb-2">
              <Trophy className="h-3.5 w-3.5 text-[#FDE047]" /> LEADERBOARD RANK
            </h4>

            <div className="flex flex-col gap-2">
              {liveLeaderboard.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-1 text-center font-mono">EMPTY ARENA</p>
              ) : (
                liveLeaderboard.slice(0, 7).map((rank, idx) => {
                  const speaker = CHARACTERS.find((c) => c.id === rank.characterId);
                  
                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between px-2 py-1.5 border transition duration-200 uppercase font-mono text-[10.5px] font-bold ${
                        rank.isPlayer
                          ? "bg-[#FDE047] text-black border-white shadow-[2.5px_2.5px_0px_0px_rgba(255,255,255,1)]"
                          : "bg-slate-900/60 text-slate-200 border-white/10"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="font-extrabold text-[9.5px] opacity-70">#{idx + 1}</span>
                        <span className="text-sm leading-none" title={speaker?.name}>{speaker?.designDetails.icon}</span>
                        <span className="truncate font-black">{rank.name.replace("Dr. ", "").toUpperCase()}</span>
                      </div>
                      <span className="font-mono font-black">{rank.score}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Real-time Kill Feed (Collision logs) */}
          <div className="bg-slate-950 border-2 border-white p-3.5 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.15)] flex flex-col gap-2.5">
            <h4 className="text-[10px] font-black font-mono uppercase text-[#10B981] flex items-center gap-1.5 border-b-2 border-white/20 pb-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]"></span>
              </span>
              COLLISION REGISTER (KILL FEED)
            </h4>

            <div className="flex flex-col gap-1.5 h-[140px] overflow-y-auto pr-1 overflow-hidden font-mono text-[9px] uppercase scrollbar-thin">
              {killEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 italic font-medium leading-none">
                  <span>AWAITING COLLISION...</span>
                  <span className="text-[7.5px] font-bold mt-1 text-slate-600">WATCH BACK OF TAILS</span>
                </div>
              ) : (
                killEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between bg-black/60 border border-white/5 hover:border-white/10 px-2 py-1.5 rounded transition duration-150 animate-slide-up"
                  >
                    <div className="flex items-center gap-1 truncate max-w-[85%]">
                      <span className="text-xs shrink-0">{evt.killerIcon}</span>
                      <span className="font-extrabold text-white truncate max-w-[65px]">{evt.killerName.replace("Dr. ", "").toUpperCase()}</span>
                      <span className="text-[8.5px] font-black text-rose-500 font-archivo shrink-0 mx-0.5">💥 OBLITERATED</span>
                      <span className="text-xs shrink-0">{evt.killedIcon}</span>
                      <span className="font-bold text-slate-400 truncate max-w-[60px]">{evt.killedName.replace("Dr. ", "").toUpperCase()}</span>
                    </div>
                    <span className="text-[7.5px] font-bold text-amber-500 shrink-0 font-mono">
                      {Math.max(0, Math.floor((Date.now() - evt.timestamp) / 1000))}S AGO
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Steering control tips */}
        <div className="mt-4 pt-3 border-t-2 border-white/15 flex items-center gap-2 text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-400">
          <Compass className="h-4 w-4 text-[#FDE047] animate-spin" style={{ animationDuration: "12s" }} />
          <span>Move cursor to steer. Speak or tap Keys 1, 2, 3.</span>
        </div>
      </div>

      {/* Main interactive viewport */}
      <div ref={containerRef} className="flex-1 relative h-full">
        {/* HTML5 gaming canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full cursor-crosshair" />

        {/* START OVERLAY MENU */}
        {!isPlaying && (
          <div id="start-overlay" className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-30">
            <div className="max-w-md w-full bg-[#0F172A] border-4 border-white p-8 shadow-[12px_12px_0px_0px_rgba(253,224,71,1)] flex flex-col gap-6">
              
              <div className="mx-auto w-16 h-16 border-2 border-white bg-slate-950 flex items-center justify-center text-4.5xl animate-bounce">
                {playerCharacter.designDetails.icon}
              </div>

              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-black text-white tracking-tighter uppercase font-archivo leading-none">
                  READY SEED?
                </h2>
                <p className="text-xs font-mono font-bold uppercase text-slate-400 mt-2">
                  YOU ARE PLAYING AS <span className="text-[#FDE047] font-extrabold">{playerCharacter.name.toUpperCase()}</span>.
                </p>
              </div>

              {/* Character stats summary */}
              <div className="bg-black border-2 border-white p-4.5 text-left flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] font-mono leading-none border-b border-white/10 pb-1.5">
                  <span className="text-slate-400 uppercase font-black">ULTIMATE ABILITY:</span>
                  <span className="text-[#FDE047] font-black">{playerCharacter.powerName.toUpperCase()}</span>
                </div>
                <p className="text-[11px] text-slate-200 leading-normal uppercase font-mono font-medium">
                  {playerCharacter.powerDescription}
                </p>
              </div>

              {/* Tactical Arena Tips Section */}
              <div className="bg-[#0c1322] border-2 border-dashed border-[#FDE047] p-4 text-left flex flex-col gap-2 shadow-[4px_4px_0px_0px_rgba(253,224,71,0.1)]">
                <span className="text-[#FDE047] text-[10px] font-mono leading-none border-b border-white/10 pb-1.5 uppercase font-black tracking-wider flex items-center gap-1">
                  💡 ARENA TACTICAL MANUAL (TIPS)
                </span>
                <div className="flex flex-col gap-1.5 text-[10px] text-slate-300 font-mono uppercase font-bold leading-tight">
                  <p className="flex items-start gap-1">
                    <span className="text-yellow-300">⚡</span>
                    <span>Hold <span className="text-white">SPACEBAR</span> or <span className="text-white">MOUSE CLICK</span> for high-speed boost (expends Mass!).</span>
                  </p>
                  <p className="flex items-start gap-1">
                    <span className="text-emerald-400">🗣️</span>
                    <span>Speak sitcom catchphrases aloud (or press <span className="text-white">1</span>, <span className="text-white">2</span>, <span className="text-white">3</span>) to trigger special skills!</span>
                  </p>
                  <p className="flex items-start gap-1">
                    <span className="text-purple-400">💥</span>
                    <span>Slam enemy bot heads into your tail to vaporize them and absorb their subatomic energy.</span>
                  </p>
                </div>
              </div>

              <button
                onClick={handleStartGame}
                id="play-btn"
                className="w-full py-4 px-6 bg-black text-white text-xl font-black border-4 border-white uppercase tracking-widest hover:scale-105 active:scale-95 transition shadow-[8px_8px_0px_0px_rgba(253,224,71,1)] cursor-pointer font-archivo"
              >
                Launch Reactor Particles
              </button>
            </div>
          </div>
        )}

        {/* GAME OVER CARD OVERLAY */}
        {gameOver && (
          <div id="game-over-overlay" className="absolute inset-0 bg-red-950/50 backdrop-blur-md flex flex-col items-center justify-center p-6 z-30 animate-fade-in">
            <div className="max-w-md w-full text-center bg-black border-4 border-red-600 p-8 shadow-[12px_12px_0px_0px_rgba(239,68,68,1)] flex flex-col gap-6">
              
              <div className="mx-auto w-20 h-20 rounded-full bg-red-500/10 border-2 border-red-500 flex items-center justify-center">
                <AlertCircle className="h-10 w-10 text-red-500 stroke-[2.5]" />
              </div>

              <div>
                <h2 className="text-3xl font-black text-red-500 tracking-tighter uppercase font-archivo leading-none">
                  EXPERIMENT CRASHED!
                </h2>
                <p className="text-[11px] text-slate-400 mt-2 uppercase font-mono font-bold leading-relaxed">
                  Schrödinger&apos;s Cat got out. You collided with a rival trajectory and disintegrated into raw subatomic particles.
                </p>
              </div>

              <div className="bg-[#0F172A] p-4.5 border-2 border-white/20 flex flex-col gap-2.5">
                <div className="flex justify-between text-xs font-mono font-bold uppercase leading-none">
                  <span className="text-slate-400">FINAL ENERGY MASS:</span>
                  <span className="font-mono font-black text-white text-sm">{score}</span>
                </div>
                <div className="flex justify-between text-xs font-mono font-bold uppercase leading-none">
                  <span className="text-slate-400">YOUR ACCUMULATED HIGH SCORE:</span>
                  <span className="font-mono font-black text-[#FDE047] text-sm">{highestScore}</span>
                </div>
              </div>

              <button
                onClick={handleStartGame}
                id="retry-game-btn"
                className="w-full py-4.5 px-6 bg-white text-black text-lg font-black uppercase tracking-wider border-2 border-black hover:bg-slate-200 transition flex items-center justify-center gap-2 cursor-pointer shadow-[6px_6px_0px_0px_rgba(239,68,68,1)] animate-bounce font-archivo"
              >
                <RotateCcw className="h-5 w-5 stroke-[2.5]" /> RESPAWN ACCELERATOR COIL
              </button>
            </div>
          </div>
        )}

        {/* Small UI hints at start */}
        {isPlaying && !gameOver && (
          <div className="absolute top-4 left-4 bg-[#0F172A] backdrop-blur px-3 py-2 border-2 border-white text-[10px] uppercase font-mono font-bold text-white pointer-events-none flex items-center gap-1.5 animate-fade-in z-10">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span>Arena Status: 8 Quantum Bots Active</span>
          </div>
        )}

        {/* FLOATING ACTION PAUSE BUTTON */}
        {isPlaying && !gameOver && !isPaused && (
          <button
            onClick={() => {
              setIsPaused(true);
              isPausedRef.current = true;
            }}
            className="absolute top-4 right-4 bg-black/90 hover:bg-black text-white px-3 py-2 border-2 border-white shadow-[3px_3px_0px_0px_rgba(253,224,71,1)] hover:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] transition-all hover:scale-105 active:scale-95 cursor-pointer z-20 flex items-center gap-1.5 font-mono text-[9.5px] font-black uppercase tracking-wider"
            title="Pause Simulation (Esc / P)"
          >
            <Pause className="h-3.5 w-3.5 text-[#FDE047] fill-[#FDE047]" />
            <span>PAUSE CODE</span>
          </button>
        )}

        {/* PAUSE BLOCK OVERLAY */}
        {isPaused && (
          <div id="pause-overlay" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-30 animate-fade-in">
            <div className="max-w-md w-full bg-[#0F172A] border-4 border-white p-8 shadow-[12px_12px_0px_0px_rgba(253,224,71,1)] flex flex-col gap-6 text-center">
              
              <div className="mx-auto w-16 h-16 border-2 border-white bg-slate-950 flex items-center justify-center text-3xl animate-pulse">
                ⏸️
              </div>

              <div>
                <h2 className="text-3xl font-black text-white tracking-tighter uppercase font-archivo leading-none">
                  REACTOR PAUSED
                </h2>
                <p className="text-xs font-mono font-bold uppercase text-slate-400 mt-2">
                  Simulation frozen at energy mass: <span className="text-[#FDE047] font-extrabold">{score}</span>
                </p>
              </div>

              {/* Pause Helpful Advice Box */}
              <div className="bg-black border-2 border-white p-4.5 text-left flex flex-col gap-2">
                <span className="text-slate-400 text-[10px] font-mono leading-none border-b border-white/10 pb-1.5 uppercase font-black tracking-wider">
                  💡 SCIENCE ADVISEMENT
                </span>
                <p className="text-[10px] text-slate-200 leading-normal uppercase font-mono font-bold">
                  Slamming your accelerator tail into a bot&apos;s face will turn them into atomic energy feeds! Consume them rapidly to climb the quantum scoreboard.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => {
                    setIsPaused(false);
                    isPausedRef.current = false;
                  }}
                  className="w-full py-4 px-6 bg-yellow-300 text-black text-base font-black border-4 border-black uppercase tracking-wider hover:bg-yellow-400 active:scale-95 transition shadow-[5px_5px_0px_0px_rgba(255,255,255,1)] cursor-pointer font-archivo"
                >
                  Resume Experiment
                </button>
                
                <button
                  onClick={() => {
                    setIsPaused(false);
                    isPausedRef.current = false;
                    setIsPlaying(false);
                  }}
                  className="w-full py-2.5 px-6 bg-slate-950 hover:bg-slate-900 text-slate-300 text-xs font-bold border-2 border-white/20 uppercase tracking-widest hover:border-white/40 transition cursor-pointer font-mono"
                >
                  Abort to Main Menu
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
