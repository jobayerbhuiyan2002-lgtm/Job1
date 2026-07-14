export type ButtonId =
  | "A"
  | "B"
  | "X"
  | "Y"
  | "LB"
  | "RB"
  | "LT"
  | "RT"
  | "L_STICK_CLICK"
  | "R_STICK_CLICK"
  | "START"
  | "BACK"
  | "HOME"
  | "D_UP"
  | "D_DOWN"
  | "D_LEFT"
  | "D_RIGHT";

export type ElementType = "button" | "stick" | "dpad" | "trigger" | "bumper";

export interface LayoutElement {
  id: string;
  type: ElementType;
  label: string;
  x: number; // 0 to 100 percentage
  y: number; // 0 to 100 percentage
  color?: string; // Hex or Tailwind class
  size?: number; // scale multiplier or pixels
}

export interface GamepadLayout {
  id: string;
  name: string;
  isCustom?: boolean;
  elements: LayoutElement[];
}

export interface ClientSettings {
  hapticGame: boolean;
  hapticButtons: boolean;
  steeringSensitivity: number; // 0-100 degrees
  steeringRange: number; // 0-100 percentage
}

export interface ConnectionState {
  isConnected: boolean;
  roomCode: string | null;
  role: "gamepad" | "receiver" | null;
  peerConnected: boolean;
  error: string | null;
}
