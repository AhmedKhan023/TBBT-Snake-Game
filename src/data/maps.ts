export interface ArenaMap {
  id: string;
  name: string;
  emoji: string;
  accentColor: string;
  bgFillColor: string;
  bgGridColor: string;
  boundaryColor: string;
  description: string;
  quotes: string[];
}

export const ARENA_MAPS: ArenaMap[] = [
  {
    id: "physics_lab",
    name: "Caltech Physics Lab",
    emoji: "⚛️",
    accentColor: "#FDE047",
    bgFillColor: "#0f172a",
    bgGridColor: "#1e293b",
    boundaryColor: "#ffffff",
    description: "The classic Caltech classroom environment loaded with quantum formulas and white chalkboard equations.",
    quotes: [
      "E = mc² ⚛️",
      "Schrödinger's Cat 🐈",
      "Bazinga! Arena",
      "F = G(m₁m₂)/r²",
      "Quantum Particle Accelerator 🌀"
    ]
  },
  {
    id: "hawking_stadium",
    name: "Hawking Space-Time Rift",
    emoji: "🌌",
    accentColor: "#a855f7",
    bgFillColor: "#090514",
    bgGridColor: "#25123e",
    boundaryColor: "#a855f7",
    description: "Battle through a stellar black hole gravity field featuring astrophysics calculations and stellar anomalies.",
    quotes: [
      "Singularity Event Horizon 🕳️",
      "Wormhole Trail 🌌",
      "Hψ = Eψ 🌠",
      "Hawking Radiation 🌡️",
      "F_g = (G * M₁ * M₂) / r²"
    ]
  },
  {
    id: "comic_shop",
    name: "Stuart's Comic Center",
    emoji: "🦸‍♂️",
    accentColor: "#ec4899",
    bgFillColor: "#0a0a0c",
    bgGridColor: "#f59e0b",
    boundaryColor: "#ec4899",
    description: "Slam rivals inside Stuart's legendary comic book universe surrounded by super-hero typography and geek memorabilia.",
    quotes: [
      "KABOOM! 💥",
      "ZAP! ⚡",
      "POW! 👊",
      "Bazinga-Man Issue #1",
      "STAN LEE IS HERE! 🦸‍♂️"
    ]
  },
  {
    id: "apartment_4a",
    name: "Apartment 4A Living Room",
    emoji: "🛋️",
    accentColor: "#ef4444",
    bgFillColor: "#17100b",
    bgGridColor: "#3a2215",
    boundaryColor: "#ef4444",
    description: "Wunderkind headquarters. Guard Sheldon's spot on the leather couch and sign the roommate agreement.",
    quotes: [
      "Roommate Agreement 📜",
      "Soft Kitty, Warm Kitty... 🐱",
      "That is My Spot! 🛋️",
      "Tea is for guests ☕",
      "No food in the laundry room!"
    ]
  }
];
