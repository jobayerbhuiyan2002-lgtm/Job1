import { GamepadLayout } from "./types";

export const defaultLayouts: GamepadLayout[] = [
  {
    id: "racing_1",
    name: "Racing 1",
    elements: [
      { id: "LB", type: "bumper", label: "LB", x: 12, y: 15, color: "#991b1b" },
      { id: "RB", type: "bumper", label: "RB", x: 28, y: 15, color: "#991b1b" },
      // Action buttons on the left
      { id: "Y", type: "button", label: "Y", x: 20, y: 35, color: "#e11d48" },
      { id: "X", type: "button", label: "X", x: 12, y: 48, color: "#e11d48" },
      { id: "B", type: "button", label: "B", x: 28, y: 48, color: "#e11d48" },
      { id: "A", type: "button", label: "A", x: 20, y: 62, color: "#e11d48" },
      // D-pad in the middle-left
      { id: "DPAD", type: "dpad", label: "D-Pad", x: 45, y: 45, size: 1.1 },
      // Thumbsticks in lower middle
      { id: "L_STICK", type: "stick", label: "Left stick", x: 38, y: 78, color: "#ef4444" },
      { id: "R_STICK", type: "stick", label: "Right stick", x: 52, y: 78, color: "#3b82f6" },
      // Small menu buttons
      { id: "BACK", type: "button", label: "Menu 1", x: 42, y: 15, color: "#450a0a", size: 0.7 },
      { id: "HOME", type: "button", label: "Home", x: 48, y: 12, color: "#e11d48", size: 0.8 },
      { id: "START", type: "button", label: "Menu 2", x: 54, y: 15, color: "#450a0a", size: 0.7 },
      // Special vertical peddle triggers for Racing 1 on the far right!
      { id: "LT", type: "trigger", label: "LT", x: 75, y: 50, color: "#dc2626", size: 1.5 },
      { id: "RT", type: "trigger", label: "RT", x: 90, y: 50, color: "#dc2626", size: 1.5 },
    ],
  },
  {
    id: "racing_2",
    name: "Racing 2",
    elements: [
      { id: "LT", type: "trigger", label: "LT", x: 10, y: 15, color: "#991b1b" },
      { id: "LB", type: "bumper", label: "LB", x: 22, y: 22, color: "#991b1b" },
      { id: "RT", type: "trigger", label: "RT", x: 90, y: 15, color: "#991b1b" },
      { id: "RB", type: "bumper", label: "RB", x: 78, y: 22, color: "#991b1b" },
      // D-pad on the left
      { id: "DPAD", type: "dpad", label: "D-Pad", x: 18, y: 52 },
      // Joysticks
      { id: "L_STICK", type: "stick", label: "Left stick", x: 38, y: 48, color: "#ef4444" },
      { id: "R_STICK", type: "stick", label: "Right stick", x: 50, y: 48, color: "#ef4444" },
      // Menu/Home
      { id: "BACK", type: "button", label: "Menu 1", x: 40, y: 20, color: "#450a0a", size: 0.7 },
      { id: "HOME", type: "button", label: "Home", x: 46, y: 15, color: "#e11d48", size: 0.8 },
      { id: "START", type: "button", label: "Menu 2", x: 52, y: 20, color: "#450a0a", size: 0.7 },
      // Buttons on the right
      { id: "Y", type: "button", label: "Y", x: 80, y: 42, color: "#dc2626" },
      { id: "X", type: "button", label: "X", x: 72, y: 55, color: "#dc2626" },
      { id: "B", type: "button", label: "B", x: 88, y: 55, color: "#dc2626" },
      { id: "A", type: "button", label: "A", x: 80, y: 68, color: "#dc2626" },
    ],
  },
  {
    id: "game_controller",
    name: "Game controller",
    elements: [
      { id: "LT", type: "trigger", label: "LT", x: 10, y: 15, color: "#991b1b" },
      { id: "LB", type: "bumper", label: "LB", x: 22, y: 22, color: "#991b1b" },
      { id: "RT", type: "trigger", label: "RT", x: 90, y: 15, color: "#991b1b" },
      { id: "RB", type: "bumper", label: "RB", x: 78, y: 22, color: "#991b1b" },
      // Left D-pad
      { id: "DPAD", type: "dpad", label: "D-Pad", x: 18, y: 52 },
      // Left/Right stick split nicely
      { id: "L_STICK", type: "stick", label: "Left stick", x: 34, y: 72, color: "#ef4444" },
      { id: "R_STICK", type: "stick", label: "Right stick", x: 66, y: 72, color: "#3b82f6" },
      // Menu Buttons
      { id: "BACK", type: "button", label: "Menu 1", x: 42, y: 25, color: "#450a0a", size: 0.7 },
      { id: "HOME", type: "button", label: "Home", x: 48, y: 20, color: "#e11d48", size: 0.8 },
      { id: "START", type: "button", label: "Menu 2", x: 54, y: 25, color: "#450a0a", size: 0.7 },
      // Standard colorful ABXY Layout!
      { id: "Y", type: "button", label: "Y", x: 82, y: 40, color: "#e11d48" },
      { id: "X", type: "button", label: "X", x: 74, y: 53, color: "#e11d48" },
      { id: "B", type: "button", label: "B", x: 90, y: 53, color: "#e11d48" },
      { id: "A", type: "button", label: "A", x: 82, y: 66, color: "#e11d48" },
    ],
  },
];
