export enum CharacterId {
  SHELDON = "sheldon",
  LEONARD = "leonard",
  HOWARD = "howard",
  RAJ = "raj",
  PENNY = "penny"
}

export interface DialogueCommand {
  text: string;
  effect: string;
  cooldownMs: number;
}

export interface Character {
  id: CharacterId;
  name: string;
  actor: string;
  color: string; // Tail color or hex
  borderColor: string;
  secondaryColor: string;
  powerName: string;
  powerDescription: string;
  voiceCommands: DialogueCommand[];
  designDetails: {
    icon: string;
    shirtSymbol?: string;
    headDecor?: "glasses" | "turtleneck" | "sweater" | "hairbow" | "lightning";
  };
}

export interface Point {
  x: number;
  y: number;
}

export interface SnakeSegment extends Point {
  angle: number;
}

export interface Snake {
  id: string; // "player" or random ID for bots
  name: string;
  characterId: CharacterId;
  segments: SnakeSegment[];
  speed: number;
  baseSpeed: number;
  angle: number;
  targetAngle: number;
  score: number;
  color: string;
  borderColor: string;
  secondaryColor: string;
  isDead: boolean;
  isBot: boolean;
  powerActive: boolean;
  powerTimeRemaining: number; // in draw cycles or ticks
  powerCooldown: number; // in ms or ticks
  lastShoutedTime: number;
  activeShout: {
    text: string;
    durationMs: number;
    startTime: number;
  } | null;
  // Character specific state
  lastPowerUsedAt: number;
  shieldActive?: boolean;
  invisibleActive?: boolean;
  isBoosting?: boolean;
}

export interface Food {
  id: string;
  x: number;
  y: number;
  value: number;
  color: string;
  pulsate: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  alpha: number;
  life: number;
}

export interface ShrunkZone {
  id: string;
  x: number;
  y: number;
  radius: number;
  creatorId: string;
  durationMs: number;
  createdAt: number;
}

export interface LeaderboardEntry {
  name: string;
  characterId: CharacterId;
  score: number;
  date: string;
}
