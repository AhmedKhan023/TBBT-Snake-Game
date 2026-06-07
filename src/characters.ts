import { Character, CharacterId } from "./types";

export const CHARACTERS: Character[] = [
  {
    id: CharacterId.SHELDON,
    name: "Dr. Sheldon Cooper",
    actor: "Jim Parsons",
    color: "#ef4444", // Flash Red
    borderColor: "#fcc419", // Comic Yellow
    secondaryColor: "#ffffff",
    powerName: "Bazinga! Force Shield",
    powerDescription: "Gain 1.8x speed, total invulnerability to collisions, and attract nearby food like a vacuum.",
    voiceCommands: [
      {
        text: "bazinga",
        effect: "Activates Force Shield and invincibility with food-attracting magnet.",
        cooldownMs: 8000
      },
      {
        text: "thats my spot",
        effect: "Shockwave: Knocks back surrounding snakes and vacuums food instantly.",
        cooldownMs: 6000
      },
      {
        text: "knock knock knock penny",
        effect: "Sheldon Dash: 3 successive lightspeed bursts leaving a trail of glowing particles.",
        cooldownMs: 7000
      }
    ],
    designDetails: {
      icon: "⚡",
      shirtSymbol: "⚡",
      headDecor: "lightning"
    }
  },
  {
    id: CharacterId.LEONARD,
    name: "Dr. Leonard Hofstadter",
    actor: "Johnny Galecki",
    color: "#228be6", // Blue
    borderColor: "#495057", // Dark Slate
    secondaryColor: "#e9ecef",
    powerName: "Asthma Cloud Emission",
    powerDescription: "Releases a chemical aerosol trail behind him. Opponents that touch it shrink and slow down.",
    voiceCommands: [
      {
        text: "i have asthma",
        effect: "Asthma Cloud: Drops thick green chemical zones behind him that freeze and shrink rival snakes.",
        cooldownMs: 7000
      },
      {
        text: "penny please",
        effect: "Insecurity Beam: Screams in desperation, causing all foods within 300px to rush to Leonard.",
        cooldownMs: 6000
      },
      {
        text: "our babies will be smart and beautiful",
        effect: "Genetic Surge: Rapidly spawns 5 high-nutrition food atoms immediately behind Leonard's tail.",
        cooldownMs: 8000
      }
    ],
    designDetails: {
      icon: "👓",
      shirtSymbol: "⚛",
      headDecor: "glasses"
    }
  },
  {
    id: CharacterId.HOWARD,
    name: "Howard Wolowitz",
    actor: "Simon Helberg",
    color: "#9c27b0", // Purple turtleneck color
    borderColor: "#ff8f00", // Yellow-orange belt buckle
    secondaryColor: "#1a1a1a",
    powerName: "Zero-G Propulsion & Grasp",
    powerDescription: "Engages a robotic collector hand that instantly grabs food. Enter Zero-G glide state.",
    voiceCommands: [
      {
        text: "i am an astronaut",
        effect: "Zero-G Glide: Howard achieves weightlessness, gliding through snakes with zero turning limit.",
        cooldownMs: 8000
      },
      {
        text: "ma i am on a date",
        effect: "Maternal Cry: Screams in terror, freezing all other snakes in visual range for 3 seconds.",
        cooldownMs: 9000
      },
      {
        text: "bonjour mademoiselle",
        effect: "Wolo-Glamour: Converts all nearby rival segments into digestible sweet treats.",
        cooldownMs: 7000
      }
    ],
    designDetails: {
      icon: "🚀",
      shirtSymbol: "🪐",
      headDecor: "turtleneck"
    }
  },
  {
    id: CharacterId.RAJ,
    name: "Dr. Rajesh Koothrappali",
    actor: "Kunal Nayyar",
    color: "#fd7e14", // Sweater orange
    borderColor: "#12b886", // Teal stripes
    secondaryColor: "#fff3bf",
    powerName: "Selective Mutism Stealth",
    powerDescription: "Drinking a Grasshopper cocktail renders him invisible and completely phased from crash damage.",
    voiceCommands: [
      {
        text: "cannot talk to women",
        effect: "Selective Mutism: Becomes 90% invisible and phases right through all existing segments for 6s.",
        cooldownMs: 8500
      },
      {
        text: "its a sweater vest",
        effect: "Sweater Vest Shield: Encases Raj in thick knit-armor; other snakes crashing into his front explode.",
        cooldownMs: 7500
      },
      {
        text: "rajesh is in the house",
        effect: "Exotic Accent: Releases a sonic shockwave that turns nearby obstacles into shiny stardust.",
        cooldownMs: 6500
      }
    ],
    designDetails: {
      icon: "🍹",
      shirtSymbol: "🦁",
      headDecor: "sweater"
    }
  },
  {
    id: CharacterId.PENNY,
    name: "Penny",
    actor: "Kaley Cuoco",
    color: "#e64980", // Stylish Pink
    borderColor: "#fcc419", // Blonde gold
    secondaryColor: "#fff0f6",
    powerName: "Cheesecake Outburst",
    powerDescription: "Pours wine causing opponents to slide wildly, and collects double nutrients at speed.",
    voiceCommands: [
      {
        text: "holy crap",
        effect: "Wine spill: Creates greasy spillages that make bot snakes slip and make extreme wide turns.",
        cooldownMs: 7000
      },
      {
        text: "sweetie",
        effect: "Penny's Charm: Attracts all other snakeheads towards her tail without hurting her.",
        cooldownMs: 6500
      },
      {
        text: "whats up physics guys",
        effect: "Sarcasm Pulse: Drains size from the largest nearby snake and spawns cheesecake slices to eat.",
        cooldownMs: 8000
      }
    ],
    designDetails: {
      icon: "🍷",
      shirtSymbol: "🎀",
      headDecor: "hairbow"
    }
  }
];
