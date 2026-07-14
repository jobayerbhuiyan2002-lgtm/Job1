import React, { useState, useEffect, useRef } from "react";
import { GamepadLayout, ClientSettings } from "../types";
import { X, Maximize2, Minimize2, AlertTriangle } from "lucide-react";

interface GamepadAreaProps {
  layout: GamepadLayout;
  settings: ClientSettings;
  onExit: () => void;
  roomCode: string | null;
  ws: WebSocket | null;
  isPro: boolean;
}

interface JoystickProps {
  key?: React.Key;
  element: any;
  sendStickMove: (stick: "L_STICK" | "R_STICK", x: number, y: number) => void;
}

interface DPadProps {
  key?: React.Key;
  element: any;
  sendInput: (button: string, state: boolean | number) => void;
}

interface TriggerProps {
  key?: React.Key;
  element: any;
  sendInput: (button: string, state: boolean | number) => void;
  isRacing: boolean;
}

// Joystick component
function Joystick({ element, sendStickMove }: JoystickProps) {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const isDragging = useRef(false);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    isDragging.current = true;
    handleDrag(e);
  };

  const handleDrag = (e: any) => {
    if (!isDragging.current || !stickRef.current) return;
    const rect = stickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const maxDistance = rect.width / 2;

    // Calculate distance
    const distance = Math.hypot(dx, dy);
    if (distance > maxDistance) {
      dx = (dx / distance) * maxDistance;
      dy = (dy / distance) * maxDistance;
    }

    setOffset({ x: dx, y: dy });

    // Normalized coordinates (-1.0 to 1.0)
    const normX = dx / maxDistance;
    const normY = dy / maxDistance;

    sendStickMove(element.id, normX, normY);
  };

  const handleEnd = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    setOffset({ x: 0, y: 0 });
    sendStickMove(element.id, 0, 0);
  };

  useEffect(() => {
    const handleMoveGlobal = (e: any) => {
      if (isDragging.current) handleDrag(e);
    };
    const handleUpGlobal = () => {
      if (isDragging.current) handleEnd();
    };

    window.addEventListener("mousemove", handleMoveGlobal);
    window.addEventListener("mouseup", handleUpGlobal);
    window.addEventListener("touchmove", handleMoveGlobal, { passive: false });
    window.addEventListener("touchend", handleUpGlobal);

    return () => {
      window.removeEventListener("mousemove", handleMoveGlobal);
      window.removeEventListener("mouseup", handleUpGlobal);
      window.removeEventListener("touchmove", handleMoveGlobal);
      window.removeEventListener("touchend", handleUpGlobal);
    };
  }, []);

  const size = element.size ? element.size * 90 : 90;
  const stickColor = element.color || "#C20C0C";

  return (
    <div
      ref={stickRef}
      onMouseDown={handleStart}
      onTouchStart={handleStart}
      style={{
        left: `${element.x}%`,
        top: `${element.y}%`,
        width: `${size}px`,
        height: `${size}px`,
        marginLeft: `-${size / 2}px`,
        marginTop: `-${size / 2}px`,
        borderColor: stickColor,
      }}
      className="absolute rounded-full bg-black/60 border-4 shadow-inner shadow-black/80 flex items-center justify-center select-none cursor-grab active:cursor-grabbing z-20"
    >
      {/* Concentric rings / ambient grid lines */}
      <div className="absolute w-[80%] h-[80%] border border-white/5 rounded-full pointer-events-none"></div>
      
      {/* Draggable center cap / joystick knob (White inner circular cap) */}
      <div
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px)`,
        }}
        className="absolute w-14 h-14 rounded-full bg-neutral-100 border-2 border-neutral-300 shadow-2xl flex items-center justify-center pointer-events-none"
      >
        <div className="w-5 h-5 bg-neutral-200 border border-neutral-300 rounded-full shadow-inner flex items-center justify-center">
          <div className="w-2 h-2 bg-[#B91C1C] rounded-full"></div>
        </div>
      </div>
      <div className="absolute -bottom-5 text-[8px] font-black text-white/50 uppercase tracking-widest text-center w-24">
        {element.label}
      </div>
    </div>
  );
}

// DPad component
function DPad({ element, sendInput }: DPadProps) {
  const size = element.size ? element.size * 100 : 100;
  const dpadColor = element.color || "#C20C0C";

  return (
    <div
      style={{
        left: `${element.x}%`,
        top: `${element.y}%`,
        width: `${size}px`,
        height: `${size}px`,
        marginLeft: `-${size / 2}px`,
        marginTop: `-${size / 2}px`,
        backgroundColor: dpadColor,
      }}
      className="absolute rounded-full select-none shadow-2xl relative border-none flex items-center justify-center z-20"
    >
      {/* Direction buttons with bold white arrows */}
      <button
        onTouchStart={() => sendInput("D_UP", true)}
        onTouchEnd={() => sendInput("D_UP", false)}
        onMouseDown={() => sendInput("D_UP", true)}
        onMouseUp={() => sendInput("D_UP", false)}
        className="absolute top-1 left-[32%] right-[32%] h-[28%] flex items-center justify-center text-white text-sm font-black active:scale-90 transition-transform cursor-pointer z-20"
      >
        ▲
      </button>

      <button
        onTouchStart={() => sendInput("D_DOWN", true)}
        onTouchEnd={() => sendInput("D_DOWN", false)}
        onMouseDown={() => sendInput("D_DOWN", true)}
        onMouseUp={() => sendInput("D_DOWN", false)}
        className="absolute bottom-1 left-[32%] right-[32%] h-[28%] flex items-center justify-center text-white text-sm font-black active:scale-90 transition-transform cursor-pointer z-20"
      >
        ▼
      </button>

      <button
        onTouchStart={() => sendInput("D_LEFT", true)}
        onTouchEnd={() => sendInput("D_LEFT", false)}
        onMouseDown={() => sendInput("D_LEFT", true)}
        onMouseUp={() => sendInput("D_LEFT", false)}
        className="absolute left-1 top-[32%] bottom-[32%] w-[28%] flex items-center justify-center text-white text-sm font-black active:scale-90 transition-transform cursor-pointer z-20"
      >
        ◀
      </button>

      <button
        onTouchStart={() => sendInput("D_RIGHT", true)}
        onTouchEnd={() => sendInput("D_RIGHT", false)}
        onMouseDown={() => sendInput("D_RIGHT", true)}
        onMouseUp={() => sendInput("D_RIGHT", false)}
        className="absolute right-1 top-[32%] bottom-[32%] w-[28%] flex items-center justify-center text-white text-sm font-black active:scale-90 transition-transform cursor-pointer z-20"
      >
        ▶
      </button>

      {/* Center cap */}
      <div className="w-8 h-8 rounded-full bg-white/20 border border-white/10 z-10 pointer-events-none"></div>
    </div>
  );
}

// Trigger component
function Trigger({ element, sendInput, isRacing }: TriggerProps) {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const [val, setVal] = useState(0); // 0 to 1

  const handleTriggerStart = (e: React.MouseEvent | React.TouchEvent) => {
    handleTriggerMove(e);
  };

  const handleTriggerMove = (e: any) => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    // Calculate percentage inside vertical height (0 to 1)
    let relativeY = (clientY - rect.top) / rect.height;
    relativeY = Math.max(0, Math.min(1, relativeY));

    // Inverse so dragging UP is higher value (like pedal press)
    const currentVal = 1 - relativeY;
    setVal(currentVal);
    sendInput(element.id, currentVal);
  };

  const handleTriggerEnd = () => {
    setVal(0);
    sendInput(element.id, 0);
  };

  const buttonColor = element.color || "#C20C0C";

  // Triggers are simple circular tap buttons to match Photo 2
  if (!isRacing) {
    return (
      <button
        onTouchStart={() => sendInput(element.id, 1)}
        onTouchEnd={() => sendInput(element.id, 0)}
        onMouseDown={() => sendInput(element.id, 1)}
        onMouseUp={() => sendInput(element.id, 0)}
        style={{
          left: `${element.x}%`,
          top: `${element.y}%`,
          backgroundColor: buttonColor,
        }}
        className="absolute w-14 h-14 rounded-full border-none shadow-lg active:scale-90 transition-transform flex items-center justify-center font-black text-white cursor-pointer text-xs uppercase tracking-wider border-b-4 border-black/30 z-20"
      >
        {element.label}
      </button>
    );
  }

  // Racing Pedal/Vertical Slider
  return (
    <div
      ref={triggerRef}
      onMouseDown={handleTriggerStart}
      onTouchStart={handleTriggerStart}
      onMouseMove={(e) => e.buttons === 1 && handleTriggerMove(e)}
      onTouchMove={handleTriggerMove}
      onMouseUp={handleTriggerEnd}
      onMouseLeave={handleTriggerEnd}
      onTouchEnd={handleTriggerEnd}
      style={{
        left: `${element.x}%`,
        top: `${element.y}%`,
      }}
      className="absolute w-14 h-32 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-[#0A0A0C] border border-white/10 flex flex-col justify-end overflow-hidden cursor-ns-resize shadow-2xl select-none z-20"
    >
      <div
        style={{ height: `${val * 100}%`, backgroundColor: buttonColor }}
        className="w-full shadow-[0_0_8px_rgba(220,38,38,0.5)] transition-all duration-75"
      />
      <div className="absolute inset-0 flex items-center justify-center font-black font-sans text-[10px] text-white/30 pointer-events-none uppercase tracking-[0.2em]">
        {element.label}
      </div>
    </div>
  );
}

export default function GamepadArea({ layout, settings, onExit, roomCode, ws, isPro }: GamepadAreaProps) {
  // Pressed buttons state for dynamic glow tracking
  const [pressedButtons, setPressedButtons] = useState<Record<string, boolean>>({});
  const [isPortrait, setIsPortrait] = useState(false);
  const [bypassOrientation, setBypassOrientation] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Send input helper
  const sendInput = (button: string, state: boolean | number) => {
    // update pressed state
    setPressedButtons((prev) => ({ ...prev, [button]: !!state }));

    // Haptics trigger
    if (settings.hapticButtons && typeof window !== "undefined" && window.navigator.vibrate) {
      window.navigator.vibrate(30);
    }

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "input", button, state }));
    }
  };

  const sendStickMove = (stick: "L_STICK" | "R_STICK", x: number, y: number) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "stick_move", stick, x, y }));
    }
  };

  // Orientation checking
  useEffect(() => {
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    return () => window.removeEventListener("resize", checkOrientation);
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 bg-[#0A0606] text-white z-50 flex flex-col h-full select-none overflow-hidden touch-none"
    >
      {/* Portrait mode guidance overlay */}
      {isPortrait && !bypassOrientation && (
        <div className="absolute inset-0 bg-[#130D0D] z-50 flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#B91C1C]/10 border border-[#B91C1C]/20 flex items-center justify-center text-[#DC2626] animate-[spin_4s_linear_infinite]">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black uppercase tracking-widest text-[#DC2626]">Rotate Device</h2>
            <p className="text-xs text-white/50 max-w-xs leading-normal">
              Please turn your mobile device to landscape mode for a full console-sized gamepad layout!
            </p>
          </div>
          <div className="flex gap-2 w-full max-w-xs pt-4">
            <button
              onClick={() => setBypassOrientation(true)}
              className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-[10px] font-bold uppercase tracking-wider rounded-xl border border-white/5"
            >
              Skip
            </button>
            <button
              onClick={onExit}
              className="flex-1 py-3 bg-[#B91C1C] hover:bg-red-700 text-[10px] font-bold uppercase tracking-wider rounded-xl shadow-lg"
            >
              Exit
            </button>
          </div>
        </div>
      )}

      {/* Handheld Console Left Ergonomic Grip Visual Overlay */}
      <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-black via-black/35 to-transparent pointer-events-none z-10 flex items-center">
        <div className="h-[75%] w-1.5 bg-[#DC2626]/20 rounded-r-full shadow-[0_0_15px_rgba(220,38,38,0.35)]"></div>
      </div>

      {/* Handheld Console Right Ergonomic Grip Visual Overlay */}
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-black via-black/35 to-transparent pointer-events-none z-10 flex items-center justify-end">
        <div className="h-[75%] w-1.5 bg-[#DC2626]/20 rounded-l-full shadow-[0_0_15px_rgba(220,38,38,0.35)]"></div>
      </div>

      {/* Unlimited Premium Mode Badge Header (Photo 2 aesthetic) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-35 pointer-events-auto flex items-center gap-3 bg-[#1F1413]/95 border border-[#3A2220] px-5 py-1.5 rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.6)] backdrop-blur-md">
        <button
          id="exit-gamepad-button"
          onClick={onExit}
          className="p-1.5 bg-[#2E1D1B] hover:bg-[#3E2825] rounded-full transition-all cursor-pointer text-white hover:text-[#DC2626]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
        <div className="h-4 w-[1px] bg-white/10" />
        <div className="flex items-center gap-2 pr-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)] animate-pulse"></span>
          <div className="text-left leading-none">
            <div className="text-[7px] font-black text-[#10B981] uppercase tracking-widest font-sans">Premium Active</div>
            <div className="text-[10px] font-black text-white tracking-wide uppercase font-sans mt-0.5">Unlimited Pro Mode</div>
          </div>
        </div>
      </div>

      {/* Controller Canvas viewport (Centers a beautifully proportioned 16:9 canvas on wider screens) */}
      <div className="flex-1 w-full h-full relative max-w-5xl mx-auto aspect-[16/9] md:my-auto" id="gamepad-viewport">
        {/* Ambient grids */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:36px_36px] pointer-events-none"></div>

        {layout.elements.map((el) => {
          if (el.type === "stick") {
            return <Joystick key={el.id} element={el} sendStickMove={sendStickMove} />;
          }
          if (el.type === "dpad") {
            return <DPad key={el.id} element={el} sendInput={sendInput} />;
          }
          if (el.type === "trigger") {
            return <Trigger key={el.id} element={el} sendInput={sendInput} isRacing={layout.id === "racing_1"} />;
          }

          // Standard round buttons (A, B, X, Y, LB, RB, BACK, START, HOME) - all rendered as bold circular buttons with reactive neon shadows
          const size = el.size ? el.size * 56 : 56;
          const buttonColor = el.color || "#C20C0C";
          const isPressed = pressedButtons[el.id];

          return (
            <button
              key={el.id}
              id={`gamepad-btn-${el.id}`}
              onTouchStart={() => sendInput(el.id, true)}
              onTouchEnd={() => sendInput(el.id, false)}
              onMouseDown={() => sendInput(el.id, true)}
              onMouseUp={() => sendInput(el.id, false)}
              style={{
                left: `${el.x}%`,
                top: `${el.y}%`,
                width: `${size}px`,
                height: `${size}px`,
                marginLeft: `-${size / 2}px`,
                marginTop: `-${size / 2}px`,
                backgroundColor: buttonColor,
                boxShadow: isPressed
                  ? `0 0 25px ${buttonColor}, inset 0 0 8px rgba(255,255,255,0.4)`
                  : "0 4px 6px -1px rgba(0,0,0,0.3), 0 2px 4px -1px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.15)",
                transform: isPressed ? "scale(0.88)" : "none",
              }}
              className="absolute rounded-full font-black text-sm md:text-base border-none transition-all flex items-center justify-center cursor-pointer font-sans select-none border-b-4 border-black/30 text-white z-20"
            >
              {el.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
