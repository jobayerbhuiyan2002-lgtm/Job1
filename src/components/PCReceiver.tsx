import React, { useState, useEffect, useRef } from "react";
import { Monitor, Laptop, ArrowLeft, Download, ShieldCheck, Gamepad2, Play, RefreshCw, Trophy, QrCode } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface PCReceiverProps {
  onBack: () => void;
  serverUrl: string;
}

export default function PCReceiver({ onBack, serverUrl }: PCReceiverProps) {
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeTab, setActiveTab] = useState<"monitor" | "racing" | "space" | "script">("monitor");
  const [activeGamepadName, setActiveGamepadName] = useState<string>("Racing 1");

  // Gamepad State Diagnostic
  const [gamepadState, setGamepadState] = useState<{
    buttons: Record<string, boolean | number>;
    leftStick: { x: number; y: number };
    rightStick: { x: number; y: number };
  }>({
    buttons: {},
    leftStick: { x: 0, y: 0 },
    rightStick: { x: 0, y: 0 },
  });

  const wsRef = useRef<WebSocket | null>(null);

  // Load pairing code on mount
  useEffect(() => {
    fetch("/api/rooms/create", { method: "POST" })
      .then((res) => res.json())
      .then((data) => {
        if (data.code) {
          setRoomCode(data.code);
          connectWebSocket(data.code);
        }
      })
      .catch((err) => console.error("Error creating room:", err));

    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const connectWebSocket = (code: string) => {
    const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${wsProto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "join", room: code, role: "receiver" }));
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "peer_connected") {
          setIsConnected(true);
        } else if (msg.type === "peer_disconnected") {
          setIsConnected(false);
        } else if (msg.type === "input") {
          const { button, state } = msg;
          setGamepadState((prev) => ({
            ...prev,
            buttons: {
              ...prev.buttons,
              [button]: state,
            },
          }));
        } else if (msg.type === "stick_move") {
          const { stick, x, y } = msg;
          if (stick === "L_STICK") {
            setGamepadState((prev) => ({ ...prev, leftStick: { x, y } }));
          } else if (stick === "R_STICK") {
            setGamepadState((prev) => ({ ...prev, rightStick: { x, y } }));
          }
        } else if (msg.type === "layout_info") {
          setActiveGamepadName(msg.name || "Custom");
        }
      } catch (err) {
        console.error("WS Receive Error:", err);
      }
    };

    ws.onclose = () => {
      console.log("Receiver Socket closed");
    };
  };

  // Racing Game Implementation
  const racingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const racingIntervalRef = useRef<number | null>(null);
  const [racingScore, setRacingScore] = useState(0);
  const [racingBestScore, setRacingBestScore] = useState(0);

  useEffect(() => {
    if (activeTab !== "racing" || !racingCanvasRef.current) return;
    const canvas = racingCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Track states
    let carX = canvas.width / 2;
    let carY = canvas.height - 120;
    let speed = 0;
    const maxSpeed = 12;
    const accel = 0.25;
    const decel = 0.15;
    const handling = 4.5;
    let angle = 0;

    // Road segments
    interface Obstacle {
      x: number;
      y: number;
      width: number;
      height: number;
      type: "rock" | "coin";
      passed?: boolean;
    }

    let roadCurve = 0;
    let targetCurve = 0;
    let curveTime = 0;
    let distance = 0;
    let obstacles: Obstacle[] = [];
    let score = 0;

    const spawnObstacle = () => {
      const isCoin = Math.random() > 0.4;
      obstacles.push({
        x: 100 + Math.random() * (canvas.width - 250),
        y: -50,
        width: isCoin ? 20 : 40,
        height: isCoin ? 20 : 40,
        type: isCoin ? "coin" : "rock",
      });
    };

    const gameLoop = () => {
      // 1. Process controller inputs
      const isAcc = gamepadState.buttons["A"] || gamepadState.buttons["RT"] || gamepadState.buttons["D_UP"];
      const isBrk = gamepadState.buttons["B"] || gamepadState.buttons["LT"] || gamepadState.buttons["D_DOWN"];
      const steerX = gamepadState.leftStick.x || (gamepadState.buttons["D_LEFT"] ? -1 : gamepadState.buttons["D_RIGHT"] ? 1 : 0);

      // Accelerate / Decelerate
      if (isAcc) {
        speed = Math.min(speed + accel, maxSpeed);
      } else if (isBrk) {
        speed = Math.max(speed - accel * 1.5, -3);
      } else {
        if (speed > 0) speed = Math.max(speed - decel, 0);
        else speed = Math.min(speed + decel, 0);
      }

      // Steering
      if (Math.abs(speed) > 0.5) {
        carX += steerX * handling * (speed / maxSpeed + 0.3);
      }

      // Constrain car to screen
      if (carX < 40) carX = 40;
      if (carX > canvas.width - 80) carX = canvas.width - 80;

      // Update world curve
      curveTime++;
      if (curveTime > 120) {
        targetCurve = (Math.random() - 0.5) * 4;
        curveTime = 0;
      }
      roadCurve += (targetCurve - roadCurve) * 0.02;
      carX -= roadCurve * (speed / 5);

      // Update road & distance
      distance += speed;
      score = Math.floor(distance / 10);
      setRacingScore(score);

      // Update obstacles
      if (Math.random() < 0.025 && obstacles.length < 8) {
        spawnObstacle();
      }

      obstacles = obstacles.map((obs) => {
        return {
          ...obs,
          y: obs.y + speed + (obs.type === "rock" ? 1 : 0),
        };
      }).filter((obs) => {
        // check hit
        const carWidth = 40;
        const carHeight = 70;
        const hit =
          carX < obs.x + obs.width &&
          carX + carWidth > obs.x &&
          carY < obs.y + obs.height &&
          carY + carHeight > obs.y;

        if (hit && !obs.passed) {
          obs.passed = true;
          if (obs.type === "rock") {
            speed = -4; // crash bounce-back
            distance = Math.max(0, distance - 200);
          } else {
            // coin
            distance += 500; // score bonus
          }
          return false;
        }
        return obs.y < canvas.height;
      });

      // Clear Screen
      ctx.fillStyle = "#110b0b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Horizon/Sky
      ctx.fillStyle = "#1e1414";
      ctx.fillRect(0, 0, canvas.width, canvas.height / 2);

      // Draw Horizon mountains/hills
      ctx.fillStyle = "#2d1b1b";
      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(100, canvas.height / 2 - 40);
      ctx.lineTo(250, canvas.height / 2);
      ctx.lineTo(400, canvas.height / 2 - 60);
      ctx.lineTo(550, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.closePath();
      ctx.fill();

      // Draw Scrolling Road
      ctx.fillStyle = "#261a1a"; // Off-road grass
      ctx.fillRect(0, canvas.height / 2, canvas.width, canvas.height / 2);

      const horizonY = canvas.height / 2;
      const roadW_horizon = 60;
      const roadW_bottom = 350;

      // Draw road polygon
      ctx.fillStyle = "#1e1515"; // Road surface
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2 - roadW_horizon / 2 + roadCurve * 3, horizonY);
      ctx.lineTo(canvas.width / 2 + roadW_horizon / 2 + roadCurve * 3, horizonY);
      ctx.lineTo(canvas.width / 2 + roadW_bottom / 2 + roadCurve * 30, canvas.height);
      ctx.lineTo(canvas.width / 2 - roadW_bottom / 2 + roadCurve * 30, canvas.height);
      ctx.closePath();
      ctx.fill();

      // Draw road markings (dashes)
      ctx.strokeStyle = "#e11d48";
      ctx.lineWidth = 4;
      ctx.setLineDash([20, 30]);
      ctx.lineDashOffset = -distance % 50;
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2 + roadCurve * 3, horizonY);
      ctx.lineTo(canvas.width / 2 + roadCurve * 30, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]); // reset

      // Draw Obstacles
      obstacles.forEach((obs) => {
        if (obs.type === "rock") {
          ctx.fillStyle = "#4b5563";
          ctx.strokeStyle = "#1f2937";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // Coin
          ctx.fillStyle = "#fbbf24";
          ctx.shadowColor = "#fbbf24";
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0; // reset shadow
        }
      });

      // Draw Red F1 Racing Car
      ctx.save();
      ctx.translate(carX + 20, carY + 35);
      // rotate car slightly based on steering
      ctx.rotate(steerX * 0.1);

      // Car body
      ctx.fillStyle = "#dc2626"; // Main chassis
      ctx.fillRect(-15, -25, 30, 50);

      // Rear Spoiler wing
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(-22, 18, 44, 8);

      // Front wing
      ctx.fillRect(-18, -32, 36, 6);

      // Tires
      ctx.fillStyle = "#090505";
      ctx.fillRect(-20, -20, 6, 12); // Front L
      ctx.fillRect(14, -20, 6, 12);  // Front R
      ctx.fillRect(-22, 8, 7, 14);   // Back L
      ctx.fillRect(15, 8, 7, 14);    // Back R

      // Driver helmet
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, -5, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(0, -5, 4, 0, Math.PI);
      ctx.fill();

      ctx.restore();

      // Draw speed HUD on canvas
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px monospace";
      ctx.fillText(`SPEED: ${Math.max(0, Math.floor(speed * 20))} KM/H`, 20, 30);
      ctx.fillText(`SCORE: ${score}`, 20, 50);

      racingIntervalRef.current = requestAnimationFrame(gameLoop);
    };

    racingIntervalRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (racingIntervalRef.current) cancelAnimationFrame(racingIntervalRef.current);
    };
  }, [activeTab, gamepadState]);

  useEffect(() => {
    if (racingScore > racingBestScore) {
      setRacingBestScore(racingScore);
    }
  }, [racingScore, racingBestScore]);

  // Space Shooter Game Implementation
  const spaceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const spaceIntervalRef = useRef<number | null>(null);
  const [spaceScore, setSpaceScore] = useState(0);
  const [spaceBestScore, setSpaceBestScore] = useState(0);

  useEffect(() => {
    if (activeTab !== "space" || !spaceCanvasRef.current) return;
    const canvas = spaceCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let shipX = canvas.width / 2;
    let shipY = canvas.height - 80;
    let bullets: { x: number; y: number }[] = [];
    let meteors: { x: number; y: number; size: number; speed: number }[] = [];
    let spaceScoreCounter = 0;
    let lastShotTime = 0;

    const gameLoop = () => {
      // Inputs
      const steerX = gamepadState.leftStick.x || (gamepadState.buttons["D_LEFT"] ? -1 : gamepadState.buttons["D_RIGHT"] ? 1 : 0);
      const isShooting = gamepadState.buttons["A"] || gamepadState.buttons["X"] || gamepadState.buttons["RT"] || gamepadState.buttons["Y"];

      // Move spaceship
      shipX += steerX * 6;
      if (shipX < 30) shipX = 30;
      if (shipX > canvas.width - 30) shipX = canvas.width - 30;

      // Shoot bullets
      const now = Date.now();
      if (isShooting && now - lastShotTime > 200) {
        bullets.push({ x: shipX, y: shipY - 15 });
        lastShotTime = now;
      }

      // Spawn meteors
      if (Math.random() < 0.04 && meteors.length < 15) {
        meteors.push({
          x: Math.random() * canvas.width,
          y: -20,
          size: 15 + Math.random() * 25,
          speed: 2 + Math.random() * 4,
        });
      }

      // Update positions
      bullets = bullets.map((b) => ({ ...b, y: b.y - 8 })).filter((b) => b.y > 0);
      meteors = meteors.map((m) => ({ ...m, y: m.y + m.speed }));

      // Bullet - Meteor Collision
      bullets.forEach((b, bIdx) => {
        meteors.forEach((m, mIdx) => {
          const dist = Math.hypot(b.x - m.x, b.y - m.y);
          if (dist < m.size + 4) {
            // Collision! Remove both
            bullets.splice(bIdx, 1);
            meteors.splice(mIdx, 1);
            spaceScoreCounter += 100;
            setSpaceScore(spaceScoreCounter);
          }
        });
      });

      // Filter meteors out of bounds
      meteors = meteors.filter((m) => {
        const hitShip = Math.hypot(shipX - m.x, shipY - m.y) < m.size + 15;
        if (hitShip) {
          spaceScoreCounter = Math.max(0, spaceScoreCounter - 300);
          setSpaceScore(spaceScoreCounter);
          return false; // hit ship, disappear
        }
        return m.y < canvas.height;
      });

      // Clear Canvas
      ctx.fillStyle = "#0c0a09";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Stars background
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 30; i++) {
        const sx = (Math.sin(i * 12345) * 0.5 + 0.5) * canvas.width;
        const sy = ((Math.cos(i * 54321) * 0.5 + 0.5) * canvas.height + (Date.now() / 15)) % canvas.height;
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Draw Bullets
      ctx.fillStyle = "#38bdf8";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 8;
      bullets.forEach((b) => {
        ctx.fillRect(b.x - 2, b.y, 4, 12);
      });
      ctx.shadowBlur = 0; // reset

      // Draw Meteors
      ctx.fillStyle = "#78716c";
      ctx.strokeStyle = "#44403c";
      ctx.lineWidth = 2;
      meteors.forEach((m) => {
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Draw Player Spaceship
      ctx.save();
      ctx.translate(shipX, shipY);

      // Rocket fire
      ctx.fillStyle = Math.random() > 0.5 ? "#f97316" : "#ef4444";
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 22 + Math.random() * 8);
      ctx.lineTo(6, 12);
      ctx.closePath();
      ctx.fill();

      // Main wings/body
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(-20, 12);
      ctx.lineTo(0, 5);
      ctx.lineTo(20, 12);
      ctx.closePath();
      ctx.fill();

      // Nose cone
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(-6, -2);
      ctx.lineTo(6, -2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // HUD
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px monospace";
      ctx.fillText(`SCORE: ${spaceScoreCounter}`, 20, 30);

      spaceIntervalRef.current = requestAnimationFrame(gameLoop);
    };

    spaceIntervalRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (spaceIntervalRef.current) cancelAnimationFrame(spaceIntervalRef.current);
    };
  }, [activeTab, gamepadState]);

  useEffect(() => {
    if (spaceScore > spaceBestScore) {
      setSpaceBestScore(spaceScore);
    }
  }, [spaceScore, spaceBestScore]);

  // Download Python Script function
  const downloadPythonScript = () => {
    const pythonCode = `import asyncio
import json
import websockets
import sys

# Remote Gamepad Windows/Mac/Linux Receiver Client
SERVER_URL = "${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws"
ROOM_CODE = "${roomCode || "XXXXXX"}"

KEY_MAP = {
    "A": "space",       # Press Space for A button
    "B": "escape",      # Press ESC for B button
    "X": "x",           # Press X for X button
    "Y": "y",           # Press Y for Y button
    "D_UP": "up",       # Arrow Up for D-pad Up
    "D_DOWN": "down",   # Arrow Down for D-pad Down
    "D_LEFT": "left",   # Arrow Left for D-pad Left
    "D_RIGHT": "right", # Arrow Right for D-pad Right
    "LB": "q",          # Q for Left Bumper
    "RB": "e",          # E for Right Bumper
}

try:
    import keyboard
    print("Keyboard simulation active. Phone keys will press real keys on your PC!")
except ImportError:
    print("Warning: 'keyboard' module not installed. Run 'pip install keyboard' to simulate real PC input.")
    keyboard = None

async def receiver():
    uri = SERVER_URL
    print(f"Connecting to {uri} for Room {ROOM_CODE}...")
    
    try:
        async with websockets.connect(uri) as websocket:
            join_msg = {"type": "join", "room": ROOM_CODE, "role": "receiver"}
            await websocket.send(json.dumps(join_msg))
            print("Successfully joined as receiver. Waiting for mobile input...")
            
            async for message in websocket:
                data = json.loads(message)
                if data.get("type") == "joined":
                    print("Pairing Established successfully!")
                elif data.get("type") == "peer_connected":
                    print("Gamepad connected! Press keys on phone to control PC.")
                elif data.get("type") == "input":
                    btn = data.get("button")
                    state = data.get("state")
                    print(f"Key event: {btn} -> {'Pressed' if state else 'Released'}")
                    if keyboard and btn in KEY_MAP:
                        key = KEY_MAP[btn]
                        if state:
                            keyboard.press(key)
                        else:
                            keyboard.release(key)
                elif data.get("type") == "stick_move":
                    stick = data.get("stick")
                    x = data.get("x", 0)
                    y = data.get("y", 0)
                    print(f"Joystick movement: {stick} at ({x:.2f}, {y:.2f})")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == '__main__':
    asyncio.run(receiver())`;

    const blob = new Blob([pythonCode], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "receiver.py";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 bg-[#0E0909] text-white z-45 flex flex-col h-full select-none">
      {/* Top Bar Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#2D1B1B] bg-[#191010]">
        <div className="flex items-center gap-3">
          <button
            id="receiver-back-button"
            onClick={onBack}
            className="p-2 hover:bg-white/5 rounded-xl transition-all cursor-pointer text-white/80"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Laptop className="w-5 h-5 text-[#DC2626]" />
            <h1 className="text-xs font-black tracking-widest uppercase text-white">PC Remote Receiver</h1>
          </div>
        </div>

        {isConnected ? (
          <span className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-green-500/10 text-green-400 text-xs font-bold border border-green-500/20">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-ping"></span>
            CONNECTED
          </span>
        ) : (
          <span className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#B91C1C]/10 text-[#DC2626] text-xs font-bold border border-[#B91C1C]/20">
            <span className="w-2 h-2 bg-[#DC2626] rounded-full animate-pulse"></span>
            WAITING PAIRING
          </span>
        )}
      </div>

      {!isConnected ? (
        /* Pairing Instructions screen */
        <div className="flex-1 flex flex-col md:flex-row items-center justify-center p-6 gap-10 max-w-5xl mx-auto w-full overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6 max-w-md text-left"
          >
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white uppercase tracking-wider">
                Pair Your Mobile Controller
              </h2>
              <p className="text-xs text-white/55 leading-relaxed">
                Connect your phone as a high-fidelity virtual gamepad to play any racing, sports, or arcade games on your PC.
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-xl bg-[#B91C1C]/10 border border-[#B91C1C]/20 flex items-center justify-center font-bold text-[#DC2626] shrink-0 text-xs">
                  1
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider">Open App on your Phone</h4>
                  <p className="text-[11px] text-white/40 mt-0.5">Go to this App URL on your phone's web browser.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-xl bg-[#B91C1C]/10 border border-[#B91C1C]/20 flex items-center justify-center font-bold text-[#DC2626] shrink-0 text-xs">
                  2
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider">Tap "Connect" on Mobile</h4>
                  <p className="text-[11px] text-white/40 mt-0.5">Select device and click 'Scan QR / PC Code' to trigger scanning.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-xl bg-[#B91C1C]/10 border border-[#B91C1C]/20 flex items-center justify-center font-bold text-[#DC2626] shrink-0 text-xs">
                  3
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs uppercase tracking-wider">Enter Pairing Code</h4>
                  <p className="text-[11px] text-white/40 mt-0.5">Use the 6-digit code displayed on the right to link instantly.</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Code display card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#211615] p-8 rounded-3xl border border-[#3A2220] text-center w-full max-w-sm space-y-6 shadow-2xl relative"
          >
            <div className="space-y-1">
              <span className="text-[10px] font-black text-[#DC2626] uppercase tracking-widest block">PC Pairing Code</span>
              <div className="text-4xl font-black font-mono tracking-wider text-white select-all">
                {roomCode ? (
                  roomCode
                ) : (
                  <span className="inline-block w-24 h-8 bg-[#B91C1C]/10 animate-pulse rounded"></span>
                )}
              </div>
            </div>

            <div className="w-40 h-40 bg-white p-3 rounded-2xl mx-auto flex items-center justify-center shadow-lg relative">
              <QrCode className="w-full h-full text-black" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/5 rounded-2xl">
                <div className="p-2 bg-[#B91C1C] rounded-full text-white">
                  <Gamepad2 className="w-5 h-5" />
                </div>
              </div>
            </div>

            <p className="text-[11px] text-white/50 leading-relaxed px-4">
              Scan this QR with your phone's camera, or enter the code manually inside the connection step popup.
            </p>
          </motion.div>
        </div>
      ) : (
        /* Connected Dashboard with Game selection */
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Subheader selector */}
          <div className="flex border-b border-[#2D1B1B] bg-[#191010] px-4 py-2 overflow-x-auto gap-2 shrink-0">
            {[
              { id: "monitor", label: "Virtual HUD", icon: Monitor },
              { id: "racing", label: "Racing Game (F1)", icon: Play },
              { id: "space", label: "Retro Space Game", icon: Play },
              { id: "script", label: "Desktop Key Mapper", icon: Download },
            ].map((tab) => {
              const IconComp = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}-btn`}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                    activeTab === tab.id
                      ? "bg-[#B91C1C] text-white shadow-lg shadow-red-950/20 border border-[#B91C1C]/10"
                      : "text-white/40 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <IconComp className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-6 bg-[#0E0909] flex flex-col items-center">
            {activeTab === "monitor" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-4xl space-y-6"
              >
                <div className="bg-[#211615] border border-[#3A2220] p-4 rounded-2xl flex items-center justify-between text-left">
                  <div>
                    <h3 className="font-black text-white text-xs uppercase tracking-wider">Virtual Xbox Controller Diagnostic</h3>
                    <p className="text-[11px] text-white/40 mt-1">Press buttons on your phone to watch controller inputs register live.</p>
                  </div>
                  <span className="text-[10px] font-black px-3 py-1.5 bg-[#B91C1C]/10 text-[#DC2626] rounded-xl border border-[#B91C1C]/20 font-sans tracking-widest">
                    ACTIVE: {activeGamepadName}
                  </span>
                </div>

                {/* Simulated Diagnostic Xbox HUD */}
                <div className="relative bg-[#211615] border border-[#3A2220] rounded-3xl p-8 flex items-center justify-center min-h-[320px] overflow-hidden shadow-2xl">
                  {/* Left joystick representation */}
                  <div className="absolute left-10 md:left-24 bottom-12 flex flex-col items-center gap-2">
                    <div className="relative w-24 h-24 rounded-full bg-black/60 border border-white/5 flex items-center justify-center shadow-inner">
                      <div className="absolute w-12 h-12 rounded-full bg-[#130D0D] border border-white/5"></div>
                      <motion.div
                        style={{
                          x: gamepadState.leftStick.x * 30,
                          y: gamepadState.leftStick.y * 30,
                        }}
                        className="w-12 h-12 rounded-full bg-[#B91C1C] border border-[#B91C1C]/20 flex items-center justify-center shadow-lg shadow-red-950/30"
                      >
                        <div className="w-3 h-3 bg-white rounded-full"></div>
                      </motion.div>
                    </div>
                    <span className="text-[10px] text-white/40 font-bold font-mono uppercase tracking-wider">L_STICK ({(gamepadState.leftStick.x).toFixed(2)}, {(gamepadState.leftStick.y).toFixed(2)})</span>
                  </div>

                  {/* Right joystick representation */}
                  <div className="absolute right-10 md:right-24 bottom-12 flex flex-col items-center gap-2">
                    <div className="relative w-24 h-24 rounded-full bg-black/60 border border-white/5 flex items-center justify-center shadow-inner">
                      <div className="absolute w-12 h-12 rounded-full bg-[#130D0D] border border-white/5"></div>
                      <motion.div
                        style={{
                          x: gamepadState.rightStick.x * 30,
                          y: gamepadState.rightStick.y * 30,
                        }}
                        className="w-12 h-12 rounded-full bg-[#B91C1C] border border-[#B91C1C]/20 flex items-center justify-center shadow-lg shadow-red-950/30"
                      >
                        <div className="w-3 h-3 bg-white rounded-full"></div>
                      </motion.div>
                    </div>
                    <span className="text-[10px] text-white/40 font-bold font-mono uppercase tracking-wider">R_STICK ({(gamepadState.rightStick.x).toFixed(2)}, {(gamepadState.rightStick.y).toFixed(2)})</span>
                  </div>

                  {/* D-Pad representation */}
                  <div className="absolute left-10 md:left-24 top-12 flex flex-col items-center gap-2">
                    <div className="relative w-24 h-24">
                      {/* D-pad horizontal body */}
                      <div className="absolute left-2 top-8 w-20 h-8 bg-black/60 rounded-md border border-white/5"></div>
                      {/* D-pad vertical body */}
                      <div className="absolute left-8 top-2 w-8 h-20 bg-black/60 rounded-md border border-white/5"></div>

                      {/* Up */}
                      <div className={`absolute top-2.5 left-8 w-8 h-6 flex items-center justify-center text-xs font-bold ${gamepadState.buttons["D_UP"] ? "bg-[#B91C1C] text-white rounded shadow-md" : "text-white/20"}`}>▲</div>
                      {/* Down */}
                      <div className={`absolute bottom-2.5 left-8 w-8 h-6 flex items-center justify-center text-xs font-bold ${gamepadState.buttons["D_DOWN"] ? "bg-[#B91C1C] text-white rounded shadow-md" : "text-white/20"}`}>▼</div>
                      {/* Left */}
                      <div className={`absolute left-2.5 top-8 w-6 h-8 flex items-center justify-center text-xs font-bold ${gamepadState.buttons["D_LEFT"] ? "bg-[#B91C1C] text-white rounded shadow-md" : "text-white/20"}`}>◀</div>
                      {/* Right */}
                      <div className={`absolute right-2.5 top-8 w-6 h-8 flex items-center justify-center text-xs font-bold ${gamepadState.buttons["D_RIGHT"] ? "bg-[#B91C1C] text-white rounded shadow-md" : "text-white/20"}`}>▶</div>
                    </div>
                    <span className="text-[10px] text-white/40 font-bold font-mono uppercase tracking-wider">D-PAD HUD</span>
                  </div>

                  {/* Action Buttons Representation */}
                  <div className="absolute right-10 md:right-24 top-12 flex flex-col items-center gap-2">
                    <div className="relative w-24 h-24 bg-black/60 rounded-full flex items-center justify-center border border-white/5">
                      {/* Y */}
                      <div className={`absolute top-2 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border border-yellow-500/20 ${gamepadState.buttons["Y"] ? "bg-yellow-400 text-black shadow-lg shadow-yellow-400/30 font-black border-none" : "bg-[#130D0D] text-yellow-400/60"}`}>Y</div>
                      {/* X */}
                      <div className={`absolute left-2 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border border-blue-500/20 ${gamepadState.buttons["X"] ? "bg-blue-500 text-white shadow-lg shadow-blue-500/30 font-black border-none" : "bg-[#130D0D] text-blue-400/60"}`}>X</div>
                      {/* B */}
                      <div className={`absolute right-2 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border border-red-500/20 ${gamepadState.buttons["B"] ? "bg-red-500 text-white shadow-lg shadow-red-500/30 font-black border-none" : "bg-[#130D0D] text-red-500/60"}`}>B</div>
                      {/* A */}
                      <div className={`absolute bottom-2 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border border-green-500/20 ${gamepadState.buttons["A"] ? "bg-[#B91C1C] text-white shadow-lg shadow-red-950/30 font-black border-none" : "bg-[#130D0D] text-[#DC2626]/60"}`}>A</div>
                    </div>
                    <span className="text-[10px] text-white/40 font-bold font-mono uppercase tracking-wider">ACTION BUTTONS</span>
                  </div>

                  {/* Trigger Sliders / Pedals */}
                  <div className="flex gap-12 md:gap-24">
                    {/* LT */}
                    <div className="flex flex-col items-center gap-2 bg-black/60 p-4 rounded-xl border border-white/5 w-20 shadow-inner">
                      <span className="text-xs font-black text-white/60">LT</span>
                      <div className="w-4 h-24 bg-black/50 rounded-full relative overflow-hidden">
                        <div
                          style={{ height: `${gamepadState.buttons["LT"] ? (typeof gamepadState.buttons["LT"] === "number" ? gamepadState.buttons["LT"] * 100 : 100) : 0}%` }}
                          className="absolute bottom-0 w-full bg-[#B91C1C] transition-all duration-75 shadow-[0_0_8px_rgba(220,38,38,0.6)]"
                        ></div>
                      </div>
                      <span className="text-[10px] font-mono text-white/40">{gamepadState.buttons["LT"] ? (typeof gamepadState.buttons["LT"] === "number" ? gamepadState.buttons["LT"].toFixed(1) : "1.0") : "0.0"}</span>
                    </div>

                    {/* Bumpers HUD indicator */}
                    <div className="flex flex-col justify-center gap-4">
                      <div className={`px-4 py-2 text-center rounded-xl border border-white/10 font-bold text-xs ${gamepadState.buttons["LB"] ? "bg-[#B91C1C] text-white border-[#B91C1C]/10 shadow-lg shadow-red-950/20" : "bg-black/60 text-white/20 border-transparent"}`}>
                        LB (BUMPER)
                      </div>
                      <div className={`px-4 py-2 text-center rounded-xl border border-white/10 font-bold text-xs ${gamepadState.buttons["RB"] ? "bg-[#B91C1C] text-white border-[#B91C1C]/10 shadow-lg shadow-red-950/20" : "bg-black/60 text-white/20 border-transparent"}`}>
                        RB (BUMPER)
                      </div>
                    </div>

                    {/* RT */}
                    <div className="flex flex-col items-center gap-2 bg-black/60 p-4 rounded-xl border border-white/5 w-20 shadow-inner">
                      <span className="text-xs font-black text-white/60">RT</span>
                      <div className="w-4 h-24 bg-black/50 rounded-full relative overflow-hidden">
                        <div
                          style={{ height: `${gamepadState.buttons["RT"] ? (typeof gamepadState.buttons["RT"] === "number" ? gamepadState.buttons["RT"] * 100 : 100) : 0}%` }}
                          className="absolute bottom-0 w-full bg-[#B91C1C] transition-all duration-75 shadow-[0_0_8px_rgba(220,38,38,0.6)]"
                        ></div>
                      </div>
                      <span className="text-[10px] font-mono text-white/40">{gamepadState.buttons["RT"] ? (typeof gamepadState.buttons["RT"] === "number" ? gamepadState.buttons["RT"].toFixed(1) : "1.0") : "0.0"}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "racing" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-2xl flex flex-col items-center space-y-4"
              >
                <div className="w-full flex items-center justify-between text-xs text-white/60 bg-[#211615] p-4 rounded-2xl border border-[#3A2220] shadow-md text-left">
                  <div className="flex items-center gap-2">
                    <Gamepad2 className="w-4 h-4 text-[#DC2626]" />
                    <span>Control: <strong>Steer</strong> via phone Left Stick/D-pad. <strong>Accelerate</strong> via RT or A. <strong>Brake</strong> via LT or B.</span>
                  </div>
                  <div className="flex gap-4 font-mono font-bold text-white shrink-0">
                    <span>BEST: {racingBestScore}</span>
                    <span className="text-[#DC2626]">SCORE: {racingScore}</span>
                  </div>
                </div>

                <div className="relative border-4 border-[#3A2220] rounded-2xl overflow-hidden shadow-2xl w-full">
                  <canvas
                    ref={racingCanvasRef}
                    width={600}
                    height={400}
                    className="w-full h-auto bg-[#110b0b]"
                  />
                </div>
              </motion.div>
            )}

            {activeTab === "space" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-2xl flex flex-col items-center space-y-4"
              >
                <div className="w-full flex items-center justify-between text-xs text-white/60 bg-[#211615] p-4 rounded-2xl border border-[#3A2220] shadow-md text-left">
                  <div className="flex items-center gap-2">
                    <Gamepad2 className="w-4 h-4 text-[#DC2626]" />
                    <span>Control: <strong>Move</strong> via phone Left Stick/D-pad. <strong>Shoot</strong> via phone button A, X, or RT.</span>
                  </div>
                  <div className="flex gap-4 font-mono font-bold text-white shrink-0">
                    <span>BEST: {spaceBestScore}</span>
                    <span className="text-[#DC2626]">SCORE: {spaceScore}</span>
                  </div>
                </div>

                <div className="relative border-4 border-[#3A2220] rounded-2xl overflow-hidden shadow-2xl w-full">
                  <canvas
                    ref={spaceCanvasRef}
                    width={600}
                    height={400}
                    className="w-full h-auto bg-[#0a0707]"
                  />
                </div>
              </motion.div>
            )}

            {activeTab === "script" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-2xl bg-[#211615] border border-[#3A2220] rounded-3xl p-6 space-y-6 text-left shadow-lg"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-[#B91C1C]/15 rounded-2xl border border-[#B91C1C]/25 text-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.15)]">
                    <Download className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-white uppercase tracking-widest">Download PC Background Key Mapper</h3>
                    <p className="text-[11px] text-white/40 mt-0.5">Let your phone control standard Windows/Mac/Linux PC Games!</p>
                  </div>
                </div>

                <div className="p-4 bg-[#B91C1C]/10 rounded-2xl border border-[#B91C1C]/20 flex gap-3 text-xs text-[#DC2626] leading-normal font-medium">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <span>The script runs a lightweight WebSocket connection that maps button presses directly to keyboard strokes, enabling you to play <strong>FIFA, GTA, Forza</strong>, or retro emulators for unlimited time!</span>
                </div>

                <div className="space-y-4">
                  <h4 className="font-bold text-xs text-white uppercase tracking-wider">How to Setup the Desktop Mapper:</h4>
                  <div className="space-y-3 text-xs text-white/50 leading-relaxed">
                    <p>1. Install Python 3 on your PC (if not already installed).</p>
                    <p>2. Open terminal/cmd on your PC and install dependencies:</p>
                    <pre className="bg-[#0A0A0C] p-3 rounded-2xl font-mono text-[#DC2626] border border-[#3A2220] shadow-inner">pip install websockets keyboard</pre>
                    <p>3. Download the paired python script for your room:</p>
                    <button
                      id="download-python-receiver"
                      onClick={downloadPythonScript}
                      className="inline-flex items-center gap-2 py-2.5 px-5 bg-[#B91C1C] hover:bg-red-700 text-white font-black text-xs rounded-xl transition-all active:scale-95 cursor-pointer shadow-lg shadow-red-950/20 border border-[#B91C1C]/10 uppercase tracking-widest"
                    >
                      <Download className="w-3.5 h-3.5" /> Download receiver.py
                    </button>
                    <p className="mt-2 text-[10px] leading-normal">
                      4. Run the script: <code className="font-mono bg-[#0A0A0C] text-[#DC2626] px-1.5 py-0.5 rounded border border-[#3A2220]">python receiver.py</code>, it will connect instantly to your phone and map buttons perfectly! Keep the script active while you play.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
