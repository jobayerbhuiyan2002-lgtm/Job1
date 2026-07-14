import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import JSZip from "jszip";

const PORT = 3000;

interface Client {
  ws: WebSocket;
  room: string;
  role: "gamepad" | "receiver";
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  app.use(express.json());

  // CORS middleware to support standalone PC HTML companion cross-origin requests
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, PATCH, DELETE");
    res.setHeader("Access-Control-Allow-Headers", "X-Requested-With,content-type,Authorization");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // Store active rooms and clients
  const rooms = new Map<string, { gamepad?: WebSocket; receiver?: WebSocket }>();

  // API endpoints
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Dynamic Room Code Generation Endpoint
  app.post("/api/rooms/create", (req, res) => {
    let code = "";
    for (let attempt = 0; attempt < 100; attempt++) {
      const testCode = Math.floor(100000 + Math.random() * 900000).toString();
      if (!rooms.has(testCode)) {
        code = testCode;
        break;
      }
    }
    if (!code) {
      return res.status(500).json({ error: "Failed to generate room code" });
    }
    rooms.set(code, {});
    res.json({ code });
  });

  app.get("/api/rooms/create", (req, res) => {
    let code = "";
    for (let attempt = 0; attempt < 100; attempt++) {
      const testCode = Math.floor(100000 + Math.random() * 900000).toString();
      if (!rooms.has(testCode)) {
        code = testCode;
        break;
      }
    }
    if (!code) {
      return res.status(500).json({ error: "Failed to generate room code" });
    }
    rooms.set(code, {});
    res.json({ code });
  });

  // Dynamic PC App Package Download
  app.get("/api/download/pc", async (req, res) => {
    try {
      const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
      const wsProtocol = isHttps ? "wss" : "ws";
      const host = (req.headers["x-forwarded-host"] as string) || req.headers.host || `localhost:${PORT}`;
      const serverUrl = `${wsProtocol}://${host}/ws`;

      const zip = new JSZip();

      // 1. receiver.py
      const pythonCode = `import asyncio
import json
import websockets
import sys
import threading
import time
import tkinter as tk
from tkinter import ttk, messagebox, scrolledtext

# Server endpoint
SERVER_URL = "${serverUrl}"

# Fallback modules check
try:
    import keyboard
    HAS_KEYBOARD = True
except ImportError:
    HAS_KEYBOARD = False

class GamepadReceiverApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Remote Gamepad Pro - PC Companion")
        self.root.geometry("740x550")
        self.root.configure(bg="#0E0909")
        self.root.resizable(False, False)

        self.loop = None
        self.websocket_thread = None
        self.is_connected = False
        self.room_code = ""
        self.active_keys = {}

        # Styled Theme Dictionary
        self.colors = {
            "bg": "#0A0606",
            "card": "#160E0D",
            "accent": "#DC2626",
            "accent_hover": "#F87171",
            "text": "#FFFFFF",
            "text_muted": "#A3A3A3",
            "success": "#10B981",
            "border": "#2D1B1B",
            "btn_active": "#3F1816"
        }

        # Key Mappings (can be customized via GUI in real-time)
        self.key_map = {
            "A": "space",
            "B": "escape",
            "X": "x",
            "Y": "y",
            "D_UP": "up",
            "D_DOWN": "down",
            "D_LEFT": "left",
            "D_RIGHT": "right",
            "LB": "q",
            "RB": "e",
        }

        self.setup_ui()
        self.log("🖥️ PC Receiver App Loaded.")
        if not HAS_KEYBOARD:
            self.log("⚠️ WARNING: Python 'keyboard' library not found. Running in simulation/logging mode.")
            self.log("💡 Run 'pip install keyboard' inside an Administrator prompt to enable simulated game keys.")
        else:
            self.log("🎮 Native keyboard emulation is ACTIVE & ready!")

    def setup_ui(self):
        # Header Area
        header_frame = tk.Frame(self.root, bg=self.colors["bg"], height=70)
        header_frame.pack(fill="x", side="top", padx=15, pady=10)

        title_label = tk.Label(header_frame, text="GAMEPAD PRO RECEIVER", font=("System", 16, "bold"), fg=self.colors["accent"], bg=self.colors["bg"])
        title_label.pack(side="left")

        self.status_pill = tk.Label(header_frame, text="DISCONNECTED", font=("System", 9, "bold"), bg="#211615", fg=self.colors["text_muted"], padx=10, pady=4, relief="flat")
        self.status_pill.pack(side="right")

        # Main Layout: Two Panels
        main_container = tk.Frame(self.root, bg=self.colors["bg"])
        main_container.pack(fill="both", expand=True, padx=15, pady=5)

        # Left Column: Controls & Custom Key Mappings
        left_panel = tk.Frame(main_container, bg=self.colors["card"], bd=1, highlightbackground=self.colors["border"], highlightthickness=1)
        left_panel.place(relx=0, rely=0, relwidth=0.48, relheight=1)

        # Room Code Section
        room_title = tk.Label(left_panel, text="PAIRING SETUP", font=("System", 10, "bold"), fg=self.colors["accent"], bg=self.colors["card"])
        room_title.pack(anchor="w", padx=15, pady=(15, 5))

        room_desc = tk.Label(left_panel, text="Enter the 6-digit code shown on your mobile device:", font=("System", 8), fg=self.colors["text_muted"], bg=self.colors["card"])
        room_desc.pack(anchor="w", padx=15, pady=(0, 10))

        # Room Input Box
        self.room_var = tk.StringVar()
        self.room_entry = tk.Entry(left_panel, textvariable=self.room_var, font=("System", 16, "bold"), justify="center", bg="#0E0909", fg=self.colors["text"], insertbackground=self.colors["text"], bd=1, relief="solid", highlightcolor=self.colors["accent"])
        self.room_entry.pack(fill="x", padx=15, pady=(0, 10))
        self.room_entry.focus()

        # Connect / Disconnect buttons
        self.connect_btn = tk.Button(left_panel, text="LINK CONTROLLER", font=("System", 10, "bold"), bg=self.colors["accent"], fg=self.colors["text"], activebackground=self.colors["accent_hover"], activeforeground=self.colors["text"], relief="flat", bd=0, height=2, cursor="hand2", command=self.toggle_connection)
        self.connect_btn.pack(fill="x", padx=15, pady=(0, 15))

        # Custom Key Map Grid
        map_title = tk.Label(left_panel, text="CUSTOM KEY BINDINGS", font=("System", 10, "bold"), fg=self.colors["accent"], bg=self.colors["card"])
        map_title.pack(anchor="w", padx=15, pady=(10, 5))

        grid_frame = tk.Frame(left_panel, bg=self.colors["card"])
        grid_frame.pack(fill="both", expand=True, padx=15, pady=(0, 15))

        # Left Column Map Items
        keys_list = list(self.key_map.keys())
        self.entry_variables = {}

        for idx, key in enumerate(keys_list):
            row = idx % 5
            col = 0 if idx < 5 else 1
            
            sub_frame = tk.Frame(grid_frame, bg=self.colors["card"])
            sub_frame.grid(row=row, column=col, padx=5, pady=3, sticky="ew")
            
            lbl = tk.Label(sub_frame, text=f"{key}:", font=("System", 8, "bold"), fg=self.colors["text"], bg=self.colors["card"], width=6, anchor="w")
            lbl.pack(side="left")

            val_var = tk.StringVar(value=self.key_map[key])
            self.entry_variables[key] = val_var
            
            ent = tk.Entry(sub_frame, textvariable=val_var, font=("System", 8), justify="center", bg="#0E0909", fg=self.colors["accent"], width=8, bd=1, relief="solid")
            ent.pack(side="left", padx=5)
            ent.bind("<FocusOut>", lambda e, k=key, v=val_var: self.update_key_bind(k, v))

        # Right Column: Visual Console & Debug Console Logs
        right_panel = tk.Frame(main_container, bg=self.colors["card"], bd=1, highlightbackground=self.colors["border"], highlightthickness=1)
        right_panel.place(relx=0.52, rely=0, relwidth=0.48, relheight=1)

        # Virtual Controller Status Visualizer Canvas
        visual_title = tk.Label(right_panel, text="LIVE INPUT TRACKER", font=("System", 10, "bold"), fg=self.colors["accent"], bg=self.colors["card"])
        visual_title.pack(anchor="w", padx=15, pady=(15, 5))

        self.canvas = tk.Canvas(right_panel, bg="#0A0606", height=140, highlightbackground=self.colors["border"], highlightthickness=1)
        self.canvas.pack(fill="x", padx=15, pady=5)
        self.draw_controller_visuals()

        # Debug Logs Console
        console_title = tk.Label(right_panel, text="EVENT LOG", font=("System", 10, "bold"), fg=self.colors["accent"], bg=self.colors["card"])
        console_title.pack(anchor="w", padx=15, pady=(15, 5))

        self.log_area = scrolledtext.ScrolledText(right_panel, wrap="word", font=("Courier", 8), bg="#050303", fg="#D4D4D4", insertbackground="#FFFFFF", state="disabled", highlightbackground=self.colors["border"], highlightthickness=1)
        self.log_area.pack(fill="both", expand=True, padx=15, pady=(0, 15))

    def update_key_bind(self, key_id, var_obj):
        new_val = var_obj.get().strip().lower()
        if new_val:
            self.key_map[key_id] = new_val
            self.log(f"🔧 Key Rebound: Button {key_id} -> PC Key '{new_val}'")

    def draw_controller_visuals(self):
        # Draws a schematic of a console controller to highlight active inputs
        self.canvas.delete("all")
        
        # Draw controller chassis base
        self.canvas.create_oval(20, 20, 160, 120, fill="#120909", outline=self.colors["border"], width=2)
        self.canvas.create_oval(150, 20, 290, 120, fill="#120909", outline=self.colors["border"], width=2)
        self.canvas.create_rectangle(80, 30, 230, 110, fill="#120909", outline="")

        # D-Pad Cross Drawing
        self.draw_indicator("D_UP", 60, 50, "▲")
        self.draw_indicator("D_LEFT", 42, 68, "◀")
        self.draw_indicator("D_RIGHT", 78, 68, "▶")
        self.draw_indicator("D_DOWN", 60, 86, "▼")

        # Action Buttons Cluster (A, B, X, Y)
        self.draw_indicator("Y", 240, 44, "Y")
        self.draw_indicator("X", 218, 66, "X")
        self.draw_indicator("B", 262, 66, "B")
        self.draw_indicator("A", 240, 88, "A")

        # Bumpers (LB, RB)
        self.draw_indicator("LB", 50, 24, "LB", width=35, height=14)
        self.draw_indicator("RB", 250, 24, "RB", width=35, height=14)

    def draw_indicator(self, key_id, x, y, label, width=20, height=20):
        # Change color based on if it's currently pressed
        is_pressed = self.active_keys.get(key_id, False)
        fill_col = self.colors["accent"] if is_pressed else "#231514"
        text_col = "#FFFFFF" if is_pressed else self.colors["text_muted"]

        # Draw either oval or rectangle bumpers
        if key_id in ["LB", "RB"]:
            tag = self.canvas.create_rectangle(x - width/2, y - height/2, x + width/2, y + height/2, fill=fill_col, outline=self.colors["border"], width=1)
        else:
            tag = self.canvas.create_oval(x - width/2, y - height/2, x + width/2, y + height/2, fill=fill_col, outline=self.colors["border"], width=1)

        self.canvas.create_text(x, y, text=label, font=("System", 7, "bold"), fill=text_col)

    def trigger_indicator_state(self, key_id, state):
        self.active_keys[key_id] = state
        self.root.after(0, self.draw_controller_visuals)

    def log(self, text):
        def _append():
            self.log_area.configure(state="normal")
            self.log_area.insert(tk.END, f"[{time.strftime('%H:%M:%S')}] {text}\\n")
            self.log_area.see(tk.END)
            self.log_area.configure(state="disabled")
        self.root.after(0, _append)

    def update_pill_status(self, text, color, bg_col):
        def _update():
            self.status_pill.configure(text=text.upper(), fg=color, bg=bg_col)
        self.root.after(0, _update)

    def toggle_connection(self):
        if self.is_connected:
            self.stop_websocket()
        else:
            code = self.room_var.get().strip().upper()
            if not code or len(code) != 6:
                messagebox.showerror("Error", "Please enter a valid 6-Digit Room Code.")
                return
            self.room_code = code
            self.start_websocket()

    def start_websocket(self):
        self.is_connected = True
        self.connect_btn.configure(text="DISCONNECT", bg="#45110E")
        self.update_pill_status("CONNECTING...", "#F59E0B", "#2A1F0D")
        self.log(f"🌐 Initiating connection to: {SERVER_URL}")
        
        # Boot WebSocket listener inside background daemon thread so Tkinter is non-blocking
        self.loop = asyncio.new_event_loop()
        self.websocket_thread = threading.Thread(target=self.run_async_loop, args=(self.loop,), daemon=True)
        self.websocket_thread.start()

    def stop_websocket(self):
        self.is_connected = False
        self.connect_btn.configure(text="LINK CONTROLLER", bg=self.colors["accent"])
        self.update_pill_status("DISCONNECTED", self.colors["text_muted"], "#211615")
        self.log("🔌 Pairing disconnected.")

        if self.loop:
            self.loop.call_soon_threadsafe(self.loop.stop)

    def run_async_loop(self, loop):
        asyncio.set_event_loop(loop)
        loop.run_until_complete(self.websocket_handler())
        loop.close()

    async def websocket_handler(self):
        try:
            async with websockets.connect(SERVER_URL) as ws:
                self.log("✅ Socket Established! Registering Room Code...")
                self.update_pill_status("LINKED", "#3B82F6", "#0D1E3A")

                # Join Room Packet
                join_msg = {"type": "join", "room": self.room_code, "role": "receiver"}
                await ws.send(json.dumps(join_msg))
                self.log(f"🔑 Successfully joined room: {self.room_code}. Waiting for Mobile Controller...")

                async for message in ws:
                    if not self.is_connected:
                        break

                    data = json.loads(message)
                    msg_type = data.get("type")

                    if msg_type == "joined":
                        self.log("🟢 Room validated. Connection initialized.")
                        self.update_pill_status("AWAITING PEER", "#F59E0B", "#2A1F0D")
                    elif msg_type == "peer_connected":
                        self.log("📱 Mobile paired successfully! Start playing.")
                        self.update_pill_status("PAIRED 🟢", self.colors["success"], "#092419")
                    elif msg_type == "input":
                        btn = data.get("button")
                        state = data.get("state")
                        
                        # Trigger visual change
                        self.trigger_indicator_state(btn, bool(state))
                        
                        # Emulate key presses
                        if btn in self.key_map:
                            target_key = self.key_map[btn]
                            self.log(f"🕹️ Input: {btn} ({'Pressed' if state else 'Released'}) -> Key: {target_key}")
                            if HAS_KEYBOARD:
                                try:
                                    if state:
                                        keyboard.press(target_key)
                                    else:
                                        keyboard.release(target_key)
                                except Exception as e:
                                    self.log(f"❌ Key Emulation Error '{target_key}': {e}")
                    elif msg_type == "stick_move":
                        stick = data.get("stick")
                        x = data.get("x", 0)
                        y = data.get("y", 0)
                        self.log(f"🕹️ Analog stick: {stick} -> x:{x:.2f}, y:{y:.2f}")

        except Exception as e:
            self.log(f"❌ Connection error: {e}")
        finally:
            self.stop_websocket()

if __name__ == "__main__":
    root = tk.Tk()
    app = GamepadReceiverApp(root)
    root.mainloop()
`;

      zip.file("receiver.py", pythonCode);

      // 2. run_windows.bat
      const runWindows = `@echo off
title PC Remote Gamepad Receiver
echo =======================================================
echo  🔄 Starting PC Remote Gamepad Companion App...
echo =======================================================
echo.
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python is not installed on your PC!
    echo Please download and install Python from https://www.python.org/
    echo Make sure to check the "Add Python to PATH" box during installation.
    echo.
    pause
    exit
)

echo 📦 Verifying dependencies...
pip install websockets keyboard --quiet
echo.
echo 🚀 Running receiver...
python receiver.py
pause`;
      zip.file("run_windows.bat", runWindows);

      // 3. run_mac_linux.sh
      const runMacLinux = `#!/bin/bash
clear
echo "======================================================="
echo " 🔄 Starting PC Remote Gamepad Companion App..."
echo "======================================================="
echo ""

if ! command -v python3 &> /dev/null
then
    echo "❌ Python3 is not installed!"
    echo "Please install python3 via brew or from https://www.python.org/"
    exit 1
fi

echo "📦 Installing required python packages..."
pip3 install websockets keyboard --quiet

echo "🚀 Running receiver..."
python3 receiver.py`;
      zip.file("run_mac_linux.sh", runMacLinux);

      // 4. requirements.txt
      zip.file("requirements.txt", "websockets>=10.0\nkeyboard>=0.13.5\n");

      // 5. README_PC.txt
      const readmePc = `=======================================================
🎮 PC REMOTE GAMEPAD - DESKTOP COMPANION APP 🎮
=======================================================

This package lets you control real games on your PC (GTA, FIFA, Forza, emulators) 
using your custom-styled mobile touchscreen controller!

INSTALLATION & RUN INSTRUCTIONS:
--------------------------------
1. Extract this entire zip file to a folder on your PC.

2. Run the script:
   - WINDOWS: Double-click on "run_windows.bat"
   - MAC / LINUX: Open a terminal inside this directory, run 'chmod +x run_mac_linux.sh' and then run './run_mac_linux.sh'

3. It will automatically check for Python, install required packages (websockets, keyboard),
   and ask you for the 6-Digit Room Code.

4. Open the web controller on your mobile phone, type the room code to pair, and start playing!

Happy Gaming! 🕹️`;
      zip.file("README_PC.txt", readmePc);

      const contentBuffer = await zip.generateAsync({ type: "nodebuffer" });
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", "attachment; filename=PC_Gamepad_Receiver.zip");
      res.send(contentBuffer);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to generate PC package" });
    }
  });

  // Dynamic Android Setup Package Download
  app.get("/api/download/android", async (req, res) => {
    try {
      const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
      const protocol = isHttps ? "https" : "http";
      const host = (req.headers["x-forwarded-host"] as string) || req.headers.host || `localhost:${PORT}`;
      const webUrl = `${protocol}://${host}`;

      const zip = new JSZip();

      // 1. capacitor.config.json
      const capConfig = {
        appId: "com.remote.gamepad",
        appName: "Pro Gamepad Controller",
        webDir: "dist",
        bundledWebRuntime: false,
        server: {
          url: webUrl,
          cleartext: true
        }
      };
      zip.file("capacitor.config.json", JSON.stringify(capConfig, null, 2));

      // 2. AndroidManifest.xml
      const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.remote.gamepad">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Pro Gamepad"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/AppTheme"
        android:usesCleartextTraffic="true">
        
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
            android:label="Pro Gamepad"
            android:theme="@style/AppTheme.NoActionBar"
            android:launchMode="singleTop"
            android:screenOrientation="sensorLandscape">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;
      zip.file("AndroidManifest.xml", manifestXml);

      // 3. MainActivity.java
      const mainActivityJava = `package com.remote.gamepad;

import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Force full-screen immersive landscape mode for the best console feeling
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        );
    }
}`;
      zip.file("MainActivity.java", mainActivityJava);

      // 4. README_ANDROID.txt
      const readmeAndroid = `=======================================================
📱 PRO REMOTE GAMEPAD - NATIVE LANDSCAPE ANDROID APP 📱
=======================================================

This zip file contains the custom source files needed to package this Gamepad as a native-feel full-screen, landscape Android application.

APP FEATURES:
-------------
- Fullscreen Landscape lock to feel exactly like a physical console.
- Persistent Wake-Lock: screen never goes dark while playing.
- Integrated low-latency tactile Haptic feedback on every tap.

HOW TO COMPILE OR INSTALL NATIVE APP:
-------------------------------------
Option A: Rapid web-to-app converters (Easiest)
1. Go to https://www.webintoapp.com/ or https://gonative.io/
2. Enter your custom Gamepad App URL: ${webUrl}
3. Choose 'Landscape' as the default Orientation.
4. Set Name to "Pro Gamepad" and download your compiled APK directly!

Option B: Native Build via Capacitor (Pro Developers)
1. Initialize capacitor in this web project:
   npm install @capacitor/core @capacitor/cli
   npx cap init "Pro Gamepad" "com.remote.gamepad" --web-dir=dist
2. Add the Android platform:
   npm install @capacitor/android
   npx cap add android
3. Copy the 'capacitor.config.json' and 'AndroidManifest.xml' from this ZIP into the android folders to enforce landscape lock and haptic permissions.
4. Run 'npx cap sync' and build directly in Android Studio.

Enjoy playing games with zero border distraction!`;
      zip.file("README_ANDROID.txt", readmeAndroid);

      const contentBuffer = await zip.generateAsync({ type: "nodebuffer" });
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", "attachment; filename=Android_Gamepad_App.zip");
      res.send(contentBuffer);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to generate Android package" });
    }
  });

  // Dynamic Standalone HTML Gamepad Controller Download
  app.get("/api/download/html", (req, res) => {
    try {
      const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
      const wsProtocol = isHttps ? "wss" : "ws";
      const host = req.headers.host || `localhost:${PORT}`;
      const wsUrl = `${wsProtocol}://${host}/ws`;

      const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>Pro Remote Gamepad Controller</title>
  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- Google Fonts -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;900&family=Space+Grotesk:wght@500;700&family=JetBrains+Mono:wght@700&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Inter', sans-serif;
      background-color: #080505;
      color: #ffffff;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      overflow: hidden;
    }
    .space-grotesk {
      font-family: 'Space Grotesk', sans-serif;
    }
    .mono {
      font-family: 'JetBrains Mono', monospace;
    }
    .joystick-container {
      background: rgba(0, 0, 0, 0.6);
      border: 4px solid #DC2626;
      box-shadow: inset 0 0 15px rgba(0, 0, 0, 0.8);
    }
    .joystick-knob {
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.6);
      transition: transform 0.05s ease-out;
    }
  </style>
</head>
<body class="w-screen h-screen flex flex-col justify-between items-center relative select-none">
  
  <!-- Pairing Overlay Screen (Visible when not connected) -->
  <div id="pairing-view" class="absolute inset-0 bg-[#080505] flex flex-col items-center justify-center p-6 z-50 transition-all duration-300">
    <div class="max-w-sm w-full bg-[#140C0B] border border-[#2D1B1B] p-8 rounded-3xl text-center shadow-2xl space-y-6">
      <div class="space-y-2">
        <div class="w-16 h-16 bg-[#DC2626]/10 border border-[#DC2626]/20 text-[#DC2626] rounded-2xl flex items-center justify-center mx-auto mb-2 text-2xl font-bold animate-pulse">
          🕹️
        </div>
        <h1 class="text-xl font-black tracking-widest text-white uppercase space-grotesk">Pro Gamepad Link</h1>
        <p class="text-xs text-white/50">Enter the 6-Digit Code shown on your PC Companion client to bind your controller instantly.</p>
      </div>

      <div class="space-y-4">
        <div>
          <label class="text-[10px] font-black uppercase tracking-wider text-[#DC2626] block text-left mb-1.5">Pairing Room Code</label>
          <input type="text" id="room-code-input" placeholder="000000" maxlength="6" class="w-full text-center text-3xl font-black bg-black border border-[#2D1B1B] focus:border-[#DC2626] text-white focus:outline-none py-3.5 rounded-2xl tracking-[0.2em] uppercase transition-all placeholder:text-white/10 placeholder:tracking-normal">
        </div>

        <button id="connect-btn" class="w-full py-4 bg-[#DC2626] hover:bg-red-700 active:scale-95 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-red-950/50 cursor-pointer">
          Link Controller
        </button>
      </div>

      <div id="status-message" class="text-[11px] text-white/30 font-medium">
        Ready to pair • Standalone Single HTML app
      </div>
    </div>
  </div>

  <!-- Main Gamepad Landscape View (Hidden until connected) -->
  <div id="gamepad-view" class="hidden w-full h-full relative overflow-hidden bg-[#080505] flex flex-col justify-between p-4 pb-safe-bottom">
    
    <!-- Top HUD Bar -->
    <div class="w-full flex items-center justify-between px-4 py-2 bg-[#120909]/60 border border-[#231212] rounded-2xl backdrop-blur-sm z-30">
      <div class="flex items-center gap-3">
        <span class="text-xs font-black uppercase tracking-widest text-[#DC2626] space-grotesk">PRO GAMEPAD</span>
        <div class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span id="display-room" class="text-[10px] text-white/60 font-black tracking-widest bg-black/40 border border-[#2D1B1B] px-2 py-0.5 rounded-md uppercase">CODE: ------</span>
        </div>
      </div>
      
      <!-- Exit Button -->
      <button id="exit-btn" class="px-4 py-1.5 bg-neutral-900 hover:bg-neutral-800 border border-[#2D1B1B] rounded-xl text-[10px] font-black uppercase tracking-widest text-white/80 active:scale-90 transition-all cursor-pointer">
        Disconnect
      </button>
    </div>

    <!-- Controls Container (Left and Right Split Layout) -->
    <div class="w-full flex-1 flex justify-between items-center relative">
      
      <!-- Left side Controls -->
      <div class="w-1/2 h-full relative">
        <!-- LB & LT Bumpers -->
        <div class="absolute top-4 left-4 flex gap-3 z-30">
          <button id="btn-lt" class="w-16 h-10 rounded-xl bg-neutral-900 hover:bg-neutral-800 border-2 border-[#DC2626]/40 flex items-center justify-center font-black text-xs text-white uppercase tracking-wider active:bg-red-600 active:scale-95 transition-all">
            LT
          </button>
          <button id="btn-lb" class="w-16 h-10 rounded-xl bg-neutral-900 hover:bg-neutral-800 border-2 border-purple-500/40 flex items-center justify-center font-black text-xs text-white uppercase tracking-wider active:bg-red-600 active:scale-95 transition-all">
            LB
          </button>
        </div>

        <!-- Left Joystick (L_STICK) -->
        <div id="left-joystick-container" class="absolute left-10 bottom-10 w-32 h-32 rounded-full joystick-container flex items-center justify-center z-20">
          <div class="absolute w-[80%] h-[80%] border border-white/5 rounded-full"></div>
          <!-- Knob -->
          <div class="joystick-knob absolute w-14 h-14 rounded-full bg-neutral-100 border-2 border-neutral-300 flex items-center justify-center pointer-events-none">
            <div class="w-5 h-5 bg-neutral-200 border border-neutral-300 rounded-full flex items-center justify-center">
              <div class="w-2 h-2 bg-[#DC2626] rounded-full"></div>
            </div>
          </div>
          <div class="absolute -bottom-5 text-[8px] font-black text-white/40 uppercase tracking-widest text-center w-24">Left Stick</div>
        </div>

        <!-- D-Pad (Classic cross layout) -->
        <div class="absolute left-48 bottom-10 w-28 h-28 bg-[#180E0D] border-2 border-[#3A2220] rounded-full flex items-center justify-center relative z-20">
          <!-- D-Pad UP -->
          <button id="btn-d-up" class="absolute top-1 left-9 w-10 h-10 flex items-center justify-center text-white/80 hover:text-white font-black text-sm active:scale-90 transition-transform">▲</button>
          <!-- D-Pad DOWN -->
          <button id="btn-d-down" class="absolute bottom-1 left-9 w-10 h-10 flex items-center justify-center text-white/80 hover:text-white font-black text-sm active:scale-90 transition-transform">▼</button>
          <!-- D-Pad LEFT -->
          <button id="btn-d-left" class="absolute left-1 top-9 w-10 h-10 flex items-center justify-center text-white/80 hover:text-white font-black text-sm active:scale-90 transition-transform">◀</button>
          <!-- D-Pad RIGHT -->
          <button id="btn-d-right" class="absolute right-1 top-9 w-10 h-10 flex items-center justify-center text-white/80 hover:text-white font-black text-sm active:scale-90 transition-transform">▶</button>
          <!-- Center Core -->
          <div class="w-6 h-6 rounded-full bg-black/40 border border-white/10 z-10"></div>
        </div>
      </div>

      <!-- Right side Controls -->
      <div class="w-1/2 h-full relative">
        <!-- RB & RT Bumpers -->
        <div class="absolute top-4 right-4 flex gap-3 z-30">
          <button id="btn-rb" class="w-16 h-10 rounded-xl bg-neutral-900 hover:bg-neutral-800 border-2 border-[#DC2626]/40 flex items-center justify-center font-black text-xs text-white uppercase tracking-wider active:bg-red-600 active:scale-95 transition-all">
            RB
          </button>
          <button id="btn-rt" class="w-16 h-10 rounded-xl bg-neutral-900 hover:bg-neutral-800 border-2 border-amber-500/40 flex items-center justify-center font-black text-xs text-white uppercase tracking-wider active:bg-red-600 active:scale-95 transition-all">
            RT
          </button>
        </div>

        <!-- Right Joystick (R_STICK) -->
        <div id="right-joystick-container" class="absolute right-44 bottom-10 w-32 h-32 rounded-full joystick-container flex items-center justify-center z-20">
          <div class="absolute w-[80%] h-[80%] border border-white/5 rounded-full"></div>
          <!-- Knob -->
          <div class="joystick-knob absolute w-14 h-14 rounded-full bg-neutral-100 border-2 border-neutral-300 flex items-center justify-center pointer-events-none">
            <div class="w-5 h-5 bg-neutral-200 border border-neutral-300 rounded-full flex items-center justify-center">
              <div class="w-2 h-2 bg-pink-500 rounded-full"></div>
            </div>
          </div>
          <div class="absolute -bottom-5 text-[8px] font-black text-white/40 uppercase tracking-widest text-center w-24">Right Stick</div>
        </div>

        <!-- Diamond Button Cluster (Y, X, B, A) -->
        <div class="absolute right-10 bottom-10 w-32 h-32 flex items-center justify-center z-20">
          <!-- Button Y (Top) -->
          <button id="btn-y" class="absolute top-0 w-12 h-12 rounded-full bg-[#1A1A24] border-2 border-blue-500/60 shadow-lg flex items-center justify-center font-black text-base text-blue-400 active:scale-90 transition-transform select-none">Y</button>
          <!-- Button X (Left) -->
          <button id="btn-x" class="absolute left-0 w-12 h-12 rounded-full bg-[#16201C] border-2 border-emerald-500/60 shadow-lg flex items-center justify-center font-black text-base text-emerald-400 active:scale-90 transition-transform select-none">X</button>
          <!-- Button B (Right) -->
          <button id="btn-b" class="absolute right-0 w-12 h-12 rounded-full bg-[#241716] border-2 border-red-500/60 shadow-lg flex items-center justify-center font-black text-base text-red-400 active:scale-90 transition-transform select-none">B</button>
          <!-- Button A (Bottom) -->
          <button id="btn-a" class="absolute bottom-0 w-12 h-12 rounded-full bg-[#241716] border-2 border-red-600 shadow-lg flex items-center justify-center font-black text-base text-white active:scale-90 transition-transform select-none">A</button>
        </div>
      </div>

    </div>

    <!-- Safe-area Rotate Message overlay for Portrait -->
    <div class="absolute inset-0 bg-[#0A0606] flex flex-col items-center justify-center p-6 text-center z-40 md:hidden portrait-message transition-opacity duration-300 pointer-events-none opacity-0">
      <div class="text-4xl mb-3">🔄</div>
      <h2 class="text-sm font-black uppercase tracking-widest text-white space-grotesk">Rotate for Gamepad</h2>
      <p class="text-[10px] text-white/40 mt-1 max-w-[200px]">Turn your smartphone sideways to Landscape orientation to play in full screen comfort.</p>
    </div>

  </div>

  <script>
    const WS_URL = "${wsUrl}";
    let ws = null;
    let roomCode = "";

    const pairingView = document.getElementById('pairing-view');
    const gamepadView = document.getElementById('gamepad-view');
    const roomInput = document.getElementById('room-code-input');
    const connectBtn = document.getElementById('connect-btn');
    const statusMsg = document.getElementById('status-message');
    const displayRoom = document.getElementById('display-room');
    const exitBtn = document.getElementById('exit-btn');

    function checkOrientation() {
      const portraitMsg = document.querySelector('.portrait-message');
      if (window.innerHeight > window.innerWidth) {
        portraitMsg.classList.remove('opacity-0', 'pointer-events-none');
        portraitMsg.classList.add('opacity-100');
      } else {
        portraitMsg.classList.add('opacity-0', 'pointer-events-none');
        portraitMsg.classList.remove('opacity-100');
      }
    }
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('load', checkOrientation);

    function sendInput(button, state) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "input", button, state }));
      }
      if (state && navigator.vibrate) {
        navigator.vibrate(35);
      }
    }

    function sendStickMove(stick, x, y) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "stick_move", stick, x, y }));
      }
    }

    connectBtn.addEventListener('click', () => {
      const code = roomInput.value.trim().toUpperCase();
      if (!code || code.length !== 6) {
        alert("Please enter a valid 6-Digit Room Code.");
        return;
      }

      roomCode = code;
      statusMsg.textContent = "Connecting to remote room " + code + "...";
      statusMsg.className = "text-[11px] text-amber-400 font-bold animate-pulse";

      if (ws) {
        ws.close();
      }

      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: "join", room: code, role: "gamepad" }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "joined") {
            displayRoom.textContent = "CODE: " + code;
            pairingView.classList.add('hidden');
            gamepadView.classList.remove('hidden');
            checkOrientation();
          } else if (msg.type === "peer_connected") {
            statusMsg.textContent = "Linked! Controller operational.";
            statusMsg.className = "text-[11px] text-emerald-400 font-bold";
          }
        } catch (e) {
          console.error(e);
        }
      };

      ws.onclose = () => {
        pairingView.classList.remove('hidden');
        gamepadView.classList.add('hidden');
        statusMsg.textContent = "Connection lost. Please re-connect.";
        statusMsg.className = "text-[11px] text-red-500 font-bold";
      };

      ws.onerror = (err) => {
        statusMsg.textContent = "Connection failed. Please verify server status.";
        statusMsg.className = "text-[11px] text-red-500 font-bold";
      };
    });

    exitBtn.addEventListener('click', () => {
      if (ws) {
        ws.close();
      }
    });

    function bindButton(elementId, buttonId) {
      const el = document.getElementById(elementId);
      if (!el) return;

      const press = (e) => {
        e.preventDefault();
        sendInput(buttonId, true);
        el.classList.add('bg-red-600', 'scale-95');
      };

      const release = (e) => {
        e.preventDefault();
        sendInput(buttonId, false);
        el.classList.remove('bg-red-600', 'scale-95');
      };

      el.addEventListener('mousedown', press);
      el.addEventListener('touchstart', press, { passive: false });
      
      el.addEventListener('mouseup', release);
      el.addEventListener('mouseleave', release);
      el.addEventListener('touchend', release, { passive: false });
    }

    bindButton('btn-lt', 'LT');
    bindButton('btn-lb', 'LB');
    bindButton('btn-rt', 'RT');
    bindButton('btn-rb', 'RB');

    bindButton('btn-d-up', 'D_UP');
    bindButton('btn-d-down', 'D_DOWN');
    bindButton('btn-d-left', 'D_LEFT');
    bindButton('btn-d-right', 'D_RIGHT');

    bindButton('btn-y', 'Y');
    bindButton('btn-x', 'X');
    bindButton('btn-b', 'B');
    bindButton('btn-a', 'A');

    function initJoystick(containerId, stickType) {
      const container = document.getElementById(containerId);
      const knob = container.querySelector('.joystick-knob');
      let isDragging = false;

      const handleStart = (e) => {
        isDragging = true;
        handleDrag(e);
      };

      const handleDrag = (e) => {
        if (!isDragging) return;
        const rect = container.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        let dx = clientX - centerX;
        let dy = clientY - centerY;
        const maxDistance = rect.width / 2;

        const distance = Math.hypot(dx, dy);
        if (distance > maxDistance) {
          dx = (dx / distance) * maxDistance;
          dy = (dy / distance) * maxDistance;
        }

        knob.style.transform = "translate(" + dx + "px, " + dy + "px)";

        const normX = dx / maxDistance;
        const normY = dy / maxDistance;
        sendStickMove(stickType, normX, normY);
      };

      const handleEnd = () => {
        if (!isDragging) return;
        isDragging = false;
        knob.style.transform = "translate(0px, 0px)";
        sendStickMove(stickType, 0, 0);
      };

      container.addEventListener('mousedown', handleStart);
      container.addEventListener('touchstart', handleStart, { passive: false });

      window.addEventListener('mousemove', (e) => { if (isDragging) handleDrag(e); });
      window.addEventListener('touchmove', (e) => { if (isDragging) handleDrag(e); }, { passive: false });

      window.addEventListener('mouseup', handleEnd);
      window.addEventListener('touchend', handleEnd);
    }

    initJoystick('left-joystick-container', 'L_STICK');
    initJoystick('right-joystick-container', 'R_STICK');

    // Auto-connect on load if room or code parameter exists in URL
    window.addEventListener('DOMContentLoaded', () => {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room') || params.get('code');
      if (roomParam && roomParam.length === 6) {
        roomInput.value = roomParam.toUpperCase();
        connectBtn.click();
      }
    });
  </script>
</body>
</html>`;

      res.setHeader("Content-Type", "text/html");
      res.setHeader("Content-Disposition", "attachment; filename=Pro_Gamepad_Controller.html");
      res.send(htmlContent);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to generate HTML standalone package" });
    }
  });

  // Dynamic Standalone HTML PC Receiver Dashboard Download
  app.get("/api/download/pc-html", (req, res) => {
    try {
      const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
      const wsProtocol = isHttps ? "wss" : "ws";
      const host = (req.headers["x-forwarded-host"] as string) || req.headers.host || `localhost:${PORT}`;
      const wsUrl = `${wsProtocol}://${host}/ws`;

      const pythonCodeEscaped = `import asyncio
import json
import websockets
import sys
import threading
import time
import tkinter as tk
from tkinter import ttk, messagebox, scrolledtext

SERVER_URL = "${wsUrl}"

try:
    import keyboard
    HAS_KEYBOARD = True
except ImportError:
    HAS_KEYBOARD = False

class GamepadReceiverApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Remote Gamepad Pro - PC Companion")
        self.root.geometry("740x550")
        self.root.configure(bg="#0E0909")
        self.root.resizable(False, False)

        self.loop = None
        self.websocket_thread = None
        self.is_connected = False
        self.room_code = ""

        self.colors = {
            "bg": "#0A0606",
            "card": "#160E0D",
            "accent": "#DC2626",
            "text": "#FFFFFF",
            "text_muted": "#A3A3A3",
            "success": "#10B981"
        }

        self.key_map = {
            "A": "space", "B": "escape", "X": "x", "Y": "y",
            "D_UP": "up", "D_DOWN": "down", "D_LEFT": "left", "D_RIGHT": "right",
            "LB": "q", "RB": "e"
        }

        self.setup_ui()

    def setup_ui(self):
        # Setup modern dark window with visual logger
        pass
` ;

      const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pro Gamepad PC Receiver & Dashboard</title>
  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- Google Fonts -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800;900&family=Space+Grotesk:wght@500;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Inter', sans-serif;
      background-color: #060303;
      color: #ffffff;
    }
    .space-grotesk {
      font-family: 'Space Grotesk', sans-serif;
    }
    .mono {
      font-family: 'JetBrains Mono', monospace;
    }
    /* Custom Scrollbar for terminal logs */
    .custom-scroll::-webkit-scrollbar {
      width: 6px;
    }
    .custom-scroll::-webkit-scrollbar-track {
      background: rgba(0, 0, 0, 0.2);
    }
    .custom-scroll::-webkit-scrollbar-thumb {
      background: #2D1B1B;
      border-radius: 4px;
    }
    .custom-scroll::-webkit-scrollbar-thumb:hover {
      background: #DC2626;
    }
  </style>
</head>
<body class="min-h-screen flex flex-col justify-between overflow-x-hidden selection:bg-red-600/30 selection:text-white">

  <!-- Header -->
  <header class="border-b border-[#2D1B1B] bg-[#0E0909]/80 backdrop-blur-md py-4 px-6 sticky top-0 z-40">
    <div class="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
      <div class="flex items-center gap-3">
        <div class="p-2 bg-red-600/10 border border-red-600/20 text-[#DC2626] rounded-xl text-xl font-black">
          🖥️
        </div>
        <div>
          <h1 class="text-md font-black uppercase tracking-widest text-white space-grotesk flex items-center gap-2">
            PRO GAMEPAD PC RECEIVER <span class="text-[9px] bg-red-600 text-white font-black px-1.5 py-0.5 rounded tracking-widest">HTML</span>
          </h1>
          <p class="text-[10px] text-white/40 font-medium">Standalone High-Speed Web Diagnostic Dashboard</p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <div id="connection-badge" class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1110] border border-[#2D1B1B]">
          <span class="w-2 h-2 rounded-full bg-neutral-600" id="badge-dot"></span>
          <span class="text-[9px] font-black uppercase tracking-widest text-white/60" id="badge-text">DISCONNECTED</span>
        </div>
      </div>
    </div>
  </header>

  <!-- Main Grid Content -->
  <main class="flex-1 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
    
    <!-- Left Column: Pairing & Visualizer (Grid span 7) -->
    <div class="lg:col-span-7 space-y-6">
      
      <!-- Room Code Input Card -->
      <div id="pairing-card" class="bg-[#140C0B] border border-[#2D1B1B] p-6 rounded-3xl shadow-xl space-y-5">
        <div class="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-[#2D1B1B] pb-3">
          <div>
            <h3 class="text-xs font-black uppercase tracking-widest text-[#DC2626] space-grotesk">Link Mobile Device</h3>
            <p class="text-[10px] text-white/40 mt-0.5">Select a pairing option below to connect your mobile gamepad.</p>
          </div>
          
          <!-- Pairing Mode Selector Tabs -->
          <div class="flex bg-black/40 p-1 rounded-xl border border-[#2D1B1B] self-start sm:self-auto shrink-0">
            <button id="tab-host-btn" class="px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg bg-red-600 text-white transition-all cursor-pointer">
              Option 1: Show Code & QR
            </button>
            <button id="tab-client-btn" class="px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg text-white/50 hover:text-white transition-all cursor-pointer">
              Option 2: Enter Code
            </button>
          </div>
        </div>

        <!-- Option 1: Host Mode (Generate Pairing Code & Scan QR) -->
        <div id="view-host" class="space-y-4">
          <p class="text-[11px] text-white/55 leading-relaxed">
            Click <strong class="text-white">Generate Code</strong> below to create a direct secure room. It displays a code and a scanable QR code for your mobile device.
          </p>
          
          <div class="flex flex-col sm:flex-row items-center gap-6 bg-black/50 p-4 rounded-2xl border border-[#2D1B1B]">
            <!-- Dynamic Code & Generate Button -->
            <div class="flex-1 text-center sm:text-left space-y-2 w-full sm:w-auto">
              <span class="text-[9px] font-black uppercase tracking-widest text-white/30 block">Mobile Pairing Code</span>
              <div id="generated-code-display" class="text-3xl font-black font-mono tracking-widest text-[#DC2626] uppercase">------</div>
              <button id="generate-code-btn" class="mt-2 w-full sm:w-auto px-4 py-2.5 bg-red-600 hover:bg-red-500 font-bold text-[9px] uppercase tracking-widest rounded-xl text-white transition-all cursor-pointer active:scale-95 hover:shadow-lg hover:shadow-red-950/40">
                Generate Code
              </button>
            </div>
            
            <!-- Dynamic QR Code Container -->
            <div class="w-28 h-28 bg-[#1C1110] border border-[#2D1B1B] p-2.5 rounded-2xl flex items-center justify-center relative shrink-0">
              <div id="qr-loading" class="absolute inset-0 flex items-center justify-center text-[9px] text-white/30 uppercase font-black tracking-widest text-center px-2">
                No Code
              </div>
              <img id="qr-image" class="w-full h-full object-contain rounded-lg hidden bg-white p-1" alt="Scanning QR">
            </div>
          </div>
          
          <div class="flex items-start gap-2 bg-red-600/5 border border-red-900/20 p-2.5 rounded-xl text-[10px] text-white/50 leading-relaxed">
            <span class="text-red-500 font-bold">💡 Tip:</span>
            <span>You can scan the QR code with your phone camera to open the game controller and pair instantly with zero typing!</span>
          </div>
        </div>

        <!-- Option 2: Client Mode (Type Mobile Code) -->
        <div id="view-client" class="space-y-4 hidden">
          <p class="text-[11px] text-white/55 leading-relaxed">
            Already have a pairing code generated on your mobile phone or elsewhere? Type the 6-digit Room Code to join:
          </p>
          
          <div class="flex gap-3">
            <input type="text" id="code-input" placeholder="000000" maxlength="6" class="flex-1 bg-black text-white text-xl font-bold uppercase tracking-[0.2em] px-4 py-3 rounded-2xl border border-[#2D1B1B] focus:border-[#DC2626] focus:outline-none transition-all text-center">
            <button id="connect-btn" class="px-6 bg-red-600 hover:bg-red-500 font-bold text-xs uppercase tracking-widest rounded-2xl text-white transition-all hover:shadow-lg hover:shadow-red-950/40 cursor-pointer active:scale-95">
              Link Dashboard
            </button>
          </div>
        </div>
      </div>

      <!-- Real-Time Input Visualizer -->
      <div class="bg-[#140C0B] border border-[#2D1B1B] p-6 rounded-3xl shadow-xl space-y-5">
        <div>
          <h3 class="text-xs font-black uppercase tracking-widest text-[#DC2626] space-grotesk">Live Controller Visualizer</h3>
          <p class="text-[11px] text-white/50 mt-1">Press buttons and move sticks on your mobile controller to see interactive real-time visual reactions.</p>
        </div>

        <!-- Visual Gamepad Frame -->
        <div class="w-full bg-[#0A0606] border border-[#1E1211] rounded-2xl aspect-[1.8/1] relative flex items-center justify-center p-6 overflow-hidden">
          
          <!-- Interactive Gamepad Overlay -->
          <div class="w-full max-w-[400px] h-full relative opacity-80 flex justify-between items-center">
            
            <!-- LEFT HAND CONTROLS -->
            <div class="flex flex-col justify-between h-full py-4 z-10 relative">
              <!-- LB & LT Bumpers -->
              <div class="flex gap-2">
                <div id="vis-LT" class="px-2.5 py-1 text-[8px] font-black border border-white/10 rounded bg-white/5 text-white/40 transition-all uppercase">LT</div>
                <div id="vis-LB" class="px-2.5 py-1 text-[8px] font-black border border-white/10 rounded bg-white/5 text-white/40 transition-all uppercase">LB</div>
              </div>

              <!-- Left Joystick (Live coordinate circle) -->
              <div class="w-20 h-20 rounded-full border border-white/10 flex items-center justify-center bg-black/40 relative">
                <!-- Center point -->
                <div class="absolute w-1.5 h-1.5 bg-neutral-700 rounded-full"></div>
                <!-- Dynamic Knob -->
                <div id="vis-L-STICK" class="absolute w-8 h-8 rounded-full bg-white/10 border-2 border-red-500/50 flex items-center justify-center shadow-lg transition-transform duration-75">
                  <span class="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                </div>
                <div class="absolute -bottom-4 text-[8px] font-black text-white/30 uppercase tracking-widest text-center w-full">L-Stick</div>
              </div>

              <!-- D-Pad Grid -->
              <div class="w-16 h-16 relative bg-white/5 rounded-full flex items-center justify-center border border-white/5">
                <div id="vis-D_UP" class="absolute top-1 text-[8px] text-white/30 font-black transition-all">▲</div>
                <div id="vis-D_DOWN" class="absolute bottom-1 text-[8px] text-white/30 font-black transition-all">▼</div>
                <div id="vis-D_LEFT" class="absolute left-1 text-[8px] text-white/30 font-black transition-all">◀</div>
                <div id="vis-D_RIGHT" class="absolute right-1 text-[8px] text-white/30 font-black transition-all">▶</div>
              </div>
            </div>

            <!-- RIGHT HAND CONTROLS -->
            <div class="flex flex-col justify-between h-full py-4 items-end z-10 relative">
              <!-- RB & RT Bumpers -->
              <div class="flex gap-2">
                <div id="vis-RB" class="px-2.5 py-1 text-[8px] font-black border border-white/10 rounded bg-white/5 text-white/40 transition-all uppercase">RB</div>
                <div id="vis-RT" class="px-2.5 py-1 text-[8px] font-black border border-white/10 rounded bg-white/5 text-white/40 transition-all uppercase">RT</div>
              </div>

              <!-- Right Joystick (Live coordinate circle) -->
              <div class="w-20 h-20 rounded-full border border-white/10 flex items-center justify-center bg-black/40 relative">
                <!-- Center point -->
                <div class="absolute w-1.5 h-1.5 bg-neutral-700 rounded-full"></div>
                <!-- Dynamic Knob -->
                <div id="vis-R-STICK" class="absolute w-8 h-8 rounded-full bg-white/10 border-2 border-purple-500/50 flex items-center justify-center shadow-lg transition-transform duration-75">
                  <span class="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                </div>
                <div class="absolute -bottom-4 text-[8px] font-black text-white/30 uppercase tracking-widest text-center w-full">R-Stick</div>
              </div>

              <!-- Diamond Buttons Cluster -->
              <div class="w-16 h-16 relative bg-white/5 rounded-full flex items-center justify-center border border-white/5">
                <div id="vis-Y" class="absolute top-1 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-blue-400 bg-blue-500/10 border border-blue-500/20 transition-all">Y</div>
                <div id="vis-X" class="absolute left-1 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 transition-all">X</div>
                <div id="vis-B" class="absolute right-1 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-red-400 bg-red-500/10 border border-red-500/20 transition-all">B</div>
                <div id="vis-A" class="absolute bottom-1 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-white bg-red-600/10 border border-red-600/30 transition-all">A</div>
              </div>
            </div>

            <!-- Ambient Controller body outline background decoration -->
            <div class="absolute inset-0 bg-[#160E0D]/30 border-2 border-white/5 rounded-[40px] pointer-events-none scale-105 z-0"></div>

          </div>
        </div>
      </div>

    </div>

    <!-- Right Column: Terminal Logs & Launcher Scripts (Grid span 5) -->
    <div class="lg:col-span-5 space-y-6">
      
      <!-- Real-time Event Console Log -->
      <div class="bg-[#140C0B] border border-[#2D1B1B] p-6 rounded-3xl shadow-xl flex flex-col h-[280px]">
        <div class="flex justify-between items-center mb-3">
          <h3 class="text-xs font-black uppercase tracking-widest text-[#DC2626] space-grotesk flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Diagnostic Live Console
          </h3>
          <button id="clear-logs-btn" class="text-[9px] uppercase font-black tracking-widest text-white/40 hover:text-white transition-all">Clear</button>
        </div>

        <div id="terminal-logs" class="flex-1 overflow-y-auto bg-black border border-[#2D1B1B] rounded-2xl p-4 font-mono text-[10px] text-emerald-400/80 space-y-1.5 custom-scroll select-text">
          <div class="text-white/30">// System listening for events...</div>
          <div class="text-white/30">// Link Room Code on top to capture streams.</div>
        </div>
      </div>

      <!-- Python Companion Key-Emulator Box -->
      <div class="bg-[#140C0B] border border-[#2D1B1B] p-6 rounded-3xl shadow-xl space-y-4">
        <div class="space-y-1">
          <h3 class="text-xs font-black uppercase tracking-widest text-emerald-400 space-grotesk">Global Game Key Emulation</h3>
          <p class="text-[11px] text-white/50 leading-relaxed">
            Browsers cannot simulate keys to external desktop games due to sandbox restrictions. Want to control <strong class="text-white">real games (GTA, FIFA, emulators)</strong>? Run our Python launcher script:
          </p>
        </div>

        <div class="space-y-3">
          <button id="copy-script-btn" class="w-full py-3 bg-[#1F1413] hover:bg-[#2C1D1B] border border-[#3A2220] hover:border-[#DC2626]/40 text-white font-bold text-[10px] uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95">
            📋 Copy Python Script Code
          </button>
          
          <div class="bg-black/40 border border-[#2D1B1B] p-3.5 rounded-xl text-[10px] space-y-2 text-white/70 leading-relaxed font-mono">
            <div><span class="text-red-500">1.</span> Save as <strong class="text-white">receiver.py</strong></div>
            <div><span class="text-red-500">2.</span> Install dependencies:</div>
            <div class="bg-black text-emerald-400 px-2 py-1 rounded select-all font-mono text-[9px] border border-white/5">pip install websockets keyboard</div>
            <div><span class="text-red-500">3.</span> Launch script inside Admin Terminal:</div>
            <div class="bg-black text-emerald-400 px-2 py-1 rounded select-all font-mono text-[9px] border border-white/5">python receiver.py</div>
          </div>
        </div>
      </div>

    </div>

  </main>

  <!-- Footer -->
  <footer class="border-t border-[#2D1B1B] bg-black py-4 px-6 text-center text-xs text-white/30">
    <div class="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
      <span class="space-grotesk uppercase font-black tracking-wider text-[10px] text-[#DC2626]">Gamepad Receiver Web SDK v2.0</span>
      <span>Standalone single-file template • Secured via Socket Server</span>
    </div>
  </footer>

  <!-- Scripts -->
  <script>
    const WS_URL = "${wsUrl}";
    let ws = null;
    let roomCode = "";

    const codeInput = document.getElementById('code-input');
    const connectBtn = document.getElementById('connect-btn');
    const logsContainer = document.getElementById('terminal-logs');
    const badgeDot = document.getElementById('badge-dot');
    const badgeText = document.getElementById('badge-text');
    const clearLogsBtn = document.getElementById('clear-logs-btn');
    const copyScriptBtn = document.getElementById('copy-script-btn');

    // Tab buttons & views
    const tabHostBtn = document.getElementById('tab-host-btn');
    const tabClientBtn = document.getElementById('tab-client-btn');
    const viewHost = document.getElementById('view-host');
    const viewClient = document.getElementById('view-client');
    const generateCodeBtn = document.getElementById('generate-code-btn');
    const generatedCodeDisplay = document.getElementById('generated-code-display');
    const qrImage = document.getElementById('qr-image');
    const qrLoading = document.getElementById('qr-loading');

    const SERVER_HTTP_URL = "${isHttps ? "https" : "http"}://${host}";

    // Tab switching handlers
    tabHostBtn.addEventListener('click', () => {
      tabHostBtn.className = "px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg bg-red-600 text-white transition-all cursor-pointer";
      tabClientBtn.className = "px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg text-white/50 hover:text-white transition-all cursor-pointer";
      viewHost.classList.remove('hidden');
      viewClient.classList.add('hidden');
    });

    tabClientBtn.addEventListener('click', () => {
      tabClientBtn.className = "px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg bg-red-600 text-white transition-all cursor-pointer";
      tabHostBtn.className = "px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg text-white/50 hover:text-white transition-all cursor-pointer";
      viewClient.classList.remove('hidden');
      viewHost.classList.add('hidden');
    });

    // Option 1: Auto code/QR generation handler
    generateCodeBtn.addEventListener('click', async () => {
      generateCodeBtn.disabled = true;
      generateCodeBtn.textContent = "GENERATING...";
      generatedCodeDisplay.textContent = "LOADING...";
      qrLoading.classList.remove('hidden');
      qrLoading.textContent = "CREATING...";
      qrImage.classList.add('hidden');

      try {
        const response = await fetch(SERVER_HTTP_URL + "/api/rooms/create", { method: "POST" });
        if (!response.ok) throw new Error("HTTP error " + response.status);
        const data = await response.json();
        const code = data.code;
        
        generatedCodeDisplay.textContent = code;
        
        // Point the QR code directly to the online gamepad controller url with the room parameter
        const controllerUrl = SERVER_HTTP_URL + "/?room=" + code;
        
        // Use a fast public QR code generator API (e.g. goqr.me API or qrserver)
        const qrApiUrl = "https://api.qrserver.com/v1/create-qr-code/?size=200x200&color=dc2626&bgcolor=ffffff&data=" + encodeURIComponent(controllerUrl);
        
        qrImage.src = qrApiUrl;
        qrImage.onload = () => {
          qrLoading.classList.add('hidden');
          qrImage.classList.remove('hidden');
        };
        
        generateCodeBtn.textContent = "RE-GENERATE";
        generateCodeBtn.disabled = false;
        
        // Initiate the websocket connection as receiver
        initiateWebSocketLink(code);
        
      } catch (err) {
        console.error(err);
        generatedCodeDisplay.textContent = "FAILED";
        qrLoading.textContent = "ERROR";
        generateCodeBtn.textContent = "RETRY";
        generateCodeBtn.disabled = false;
        logEvent("Failed to generate code from server. Make sure server is running and accessible.", "text-red-500 font-bold");
      }
    });

    // Visual indicators
    const buttonsToIndicators = {
      'A': document.getElementById('vis-A'),
      'B': document.getElementById('vis-B'),
      'X': document.getElementById('vis-X'),
      'Y': document.getElementById('vis-Y'),
      'LB': document.getElementById('vis-LB'),
      'LT': document.getElementById('vis-LT'),
      'RB': document.getElementById('vis-RB'),
      'RT': document.getElementById('vis-RT'),
      'D_UP': document.getElementById('vis-D_UP'),
      'D_DOWN': document.getElementById('vis-D_DOWN'),
      'D_LEFT': document.getElementById('vis-D_LEFT'),
      'D_RIGHT': document.getElementById('vis-D_RIGHT'),
    };

    const leftStickVis = document.getElementById('vis-L-STICK');
    const rightStickVis = document.getElementById('vis-R-STICK');

    function logEvent(text, color = 'text-emerald-400/80') {
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
      const div = document.createElement('div');
      div.className = color + ' leading-relaxed';
      div.textContent = "[" + timeStr + "] " + text;
      logsContainer.appendChild(div);
      logsContainer.scrollTop = logsContainer.scrollHeight;
    }

    clearLogsBtn.addEventListener('click', () => {
      logsContainer.innerHTML = '<div class="text-white/30">// System log cleared. Ready.</div>';
    });

    // Option 2: Enter Code manually
    connectBtn.addEventListener('click', () => {
      const code = codeInput.value.trim().toUpperCase();
      initiateWebSocketLink(code);
    });

    function initiateWebSocketLink(code) {
      if (!code || code.length !== 6) {
        alert("Please enter a valid 6-Digit Room Code.");
        return;
      }

      if (ws) {
        ws.close();
      }

      roomCode = code;
      logEvent("Initiating WebSocket link to " + WS_URL + "...", "text-amber-400");
      
      badgeDot.className = "w-2 h-2 rounded-full bg-amber-500 animate-pulse";
      badgeText.textContent = "CONNECTING...";

      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        logEvent("Socket connection successful. Handshaking Room Code: " + roomCode, "text-emerald-400");
        ws.send(JSON.stringify({ type: "join", room: roomCode, role: "receiver" }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          
          if (msg.type === "joined") {
            logEvent("Joined successfully as Receiver in Room Code: " + roomCode, "text-emerald-400 font-bold");
            badgeDot.className = "w-2 h-2 rounded-full bg-blue-500 animate-pulse";
            badgeText.textContent = "LINKED - WAITING PEER";
          } else if (msg.type === "peer_connected") {
            logEvent("📱 MOBILE CONTROLLER PAIRED! Controller active & listening.", "text-emerald-300 font-black");
            badgeDot.className = "w-2 h-2 rounded-full bg-emerald-500";
            badgeText.textContent = "PAIRED & ACTIVE 🟢";
          } else if (msg.type === "input") {
            const btn = msg.button;
            const state = msg.state;
            
            logEvent("🕹️ Button Input: [" + btn + "] -> " + (state ? "PRESSED" : "RELEASED"), state ? "text-red-400 font-semibold" : "text-white/50");
            
            const el = buttonsToIndicators[btn];
            if (el) {
              if (state) {
                el.classList.add('bg-red-600', 'text-white', 'border-red-500', 'scale-95');
                el.classList.remove('bg-white/5', 'text-white/30', 'text-blue-400', 'text-emerald-400', 'text-red-400');
              } else {
                el.classList.remove('bg-red-600', 'text-white', 'border-red-500', 'scale-95');
                el.classList.add('bg-white/5');
                // Re-add color classes if face button
                if (btn === 'Y') el.classList.add('text-blue-400');
                else if (btn === 'X') el.classList.add('text-emerald-400');
                else if (btn === 'B') el.classList.add('text-red-400');
                else el.classList.add('text-white/30');
              }
            }
          } else if (msg.type === "stick_move") {
            const stick = msg.stick;
            const x = msg.x || 0;
            const y = msg.y || 0;
            
            logEvent("🕹️ Stick Move: [" + stick + "] (x: " + x.toFixed(2) + ", y: " + y.toFixed(2) + ")", "text-purple-400/90");
            
            const maxOffset = 24; // pixels inside the bounding circle
            const dx = x * maxOffset;
            const dy = y * maxOffset;
            
            const stickEl = (stick === 'L_STICK') ? leftStickVis : rightStickVis;
            if (stickEl) {
              stickEl.style.transform = "translate(" + dx + "px, " + dy + "px)";
            }
          }
        } catch (e) {
          console.error(e);
        }
      };

      ws.onclose = () => {
        logEvent("Socket connection closed.", "text-red-400 font-bold");
        badgeDot.className = "w-2 h-2 rounded-full bg-neutral-600";
        badgeText.textContent = "DISCONNECTED";
        
        // Reset all visuals
        Object.values(buttonsToIndicators).forEach(el => {
          if (el) el.classList.remove('bg-red-600', 'text-white', 'border-red-500', 'scale-95');
        });
        if (leftStickVis) leftStickVis.style.transform = "translate(0px, 0px)";
        if (rightStickVis) rightStickVis.style.transform = "translate(0px, 0px)";
      };

      ws.onerror = (err) => {
        logEvent("Error: Socket connection failed.", "text-red-500 font-bold");
      };
    }

    // Copy script feature
    const scriptCode = \`import asyncio
import json
import websockets
import sys
import threading
import tkinter as tk
from tkinter import messagebox, scrolledtext

# Server url bound dynamically
SERVER_URL = "$\{WS_URL\}"

try:
    import keyboard
    HAS_KEYBOARD = True
except ImportError:
    HAS_KEYBOARD = False

class GamepadReceiverApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Remote Gamepad Pro - Companion")
        self.root.geometry("680x480")
        self.root.configure(bg="#0E0909")
        
        self.is_connected = False
        self.room_code = ""
        self.loop = None
        
        # Mappings: Controller Button -> PC Keyboard Keys
        self.key_map = {
            "A": "space", "B": "escape", "X": "x", "Y": "y",
            "D_UP": "up", "D_DOWN": "down", "D_LEFT": "left", "D_RIGHT": "right",
            "LB": "q", "RB": "e"
        }
        
        self.setup_ui()
        
    def setup_ui(self):
        # Header
        lbl = tk.Label(self.root, text="GAMEPAD REMOTE RECEIVER", font=("Arial", 14, "bold"), fg="#DC2626", bg="#0E0909")
        lbl.pack(pady=10)
        
        # Code Input Frame
        frame = tk.Frame(self.root, bg="#0E0909")
        frame.pack(pady=5)
        
        tk.Label(frame, text="Room Code:", fg="white", bg="#0E0909", font=("Arial", 10)).pack(side="left", padx=5)
        self.code_entry = tk.Entry(frame, font=("Arial", 12, "bold"), width=8, justify="center")
        self.code_entry.pack(side="left", padx=5)
        
        self.btn = tk.Button(frame, text="LINK", command=self.toggle_connect, bg="#DC2626", fg="white", font=("Arial", 9, "bold"))
        self.btn.pack(side="left", padx=5)
        
        # Log Console
        self.logs = scrolledtext.ScrolledText(self.root, bg="black", fg="#10B981", font=("Courier", 9), height=18)
        self.logs.pack(fill="both", expand=True, padx=15, pady=10)
        self.log("🖥️ PC Receiver Companion Started.")
        if not HAS_KEYBOARD:
            self.log("⚠️ WARNING: 'keyboard' module not found! Run: pip install keyboard")
            
    def log(self, text):
        self.logs.insert(tk.END, text + "\\\\n")
        self.logs.see(tk.END)
        
    def toggle_connect(self):
        if self.is_connected:
            self.is_connected = False
            self.btn.configure(text="LINK")
            if self.loop: self.loop.stop()
        else:
            self.room_code = self.code_entry.get().strip().upper()
            if len(self.room_code) != 6:
                messagebox.showerror("Error", "Enter 6-Digit Code.")
                return
            self.is_connected = True
            self.btn.configure(text="UNLINK")
            threading.Thread(target=self.run_ws, daemon=True).start()
            
    def run_ws(self):
        self.loop = asyncio.new_event_loop()
        asyncio.set_event_loop(self.loop)
        self.loop.run_until_complete(self.ws_handler())
        
    async def ws_handler(self):
        try:
            async with websockets.connect(SERVER_URL) as ws:
                await ws.send(json.dumps({"type": "join", "room": self.room_code, "role": "receiver"}))
                self.log(f"🔑 Room registered: {self.room_code}. Waiting for peer...")
                async for message in ws:
                    data = json.loads(message)
                    mtype = data.get("type")
                    if mtype == "joined":
                        self.log("🟢 Bound successfully. Awaiting phone.")
                    elif mtype == "peer_connected":
                        self.log("📱 MOBILE CONNECTED! Operational.")
                    elif mtype == "input":
                        btn = data.get("button")
                        state = data.get("state")
                        self.log(f"🕹️ Input: {btn} -> {'Pressed' if state else 'Released'}")
                        if HAS_KEYBOARD and btn in self.key_map:
                            k = self.key_map[btn]
                            if state: keyboard.press(k)
                            else: keyboard.release(k)
        except Exception as e:
            self.log(f"❌ Error: {e}")
            
if __name__ == '__main__':
    root = tk.Tk()
    app = GamepadReceiverApp(root)
    root.mainloop()\`;

    copyScriptBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(scriptCode).then(() => {
        const originalText = copyScriptBtn.innerHTML;
        copyScriptBtn.innerHTML = "✅ Script Copied to Clipboard!";
        copyScriptBtn.classList.replace('bg-[#1F1413]', 'bg-emerald-950/40');
        copyScriptBtn.classList.add('text-emerald-400', 'border-emerald-500/20');
        setTimeout(() => {
          copyScriptBtn.innerHTML = originalText;
          copyScriptBtn.classList.replace('bg-emerald-950/40', 'bg-[#1F1413]');
          copyScriptBtn.classList.remove('text-emerald-400', 'border-emerald-500/20');
        }, 3000);
      }).catch(err => {
        alert("Failed to copy code: " + err);
      });
    });
  </script>
</body>
</html>`;

      res.setHeader("Content-Type", "text/html");
      res.setHeader("Content-Disposition", "attachment; filename=Pro_Gamepad_Receiver.html");
      res.send(htmlContent);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to generate PC HTML receiver" });
    }
  });

  // Create room endpoint
  app.post("/api/rooms/create", (req, res) => {
    let code = "";
    const chars = "0123456789";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    // ensure unique code
    while (rooms.has(code)) {
      code = "";
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    }
    rooms.set(code, {});
    res.json({ code });
  });

  // Check room endpoint
  app.get("/api/rooms/check/:code", (req, res) => {
    const { code } = req.params;
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }
    res.json({
      code,
      hasGamepad: !!room.gamepad,
      hasReceiver: !!room.receiver,
    });
  });

  // Handle WebSocket upgrade
  server.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url || "", `http://${request.headers.host}`).pathname;
    if (pathname === "/ws") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  // Active WebSocket clients list
  const activeClients = new Map<WebSocket, Client>();

  wss.on("connection", (ws) => {
    console.log("WebSocket connection established");

    ws.on("message", (messageData) => {
      try {
        const message = JSON.parse(messageData.toString());

        if (message.type === "join") {
          const { room: roomCode, role } = message;
          if (!roomCode) return;

          let room = rooms.get(roomCode);
          if (!room) {
            room = {};
            rooms.set(roomCode, room);
          }

          // Register client
          if (role === "gamepad") {
            room.gamepad = ws;
          } else if (role === "receiver") {
            room.receiver = ws;
          }

          activeClients.set(ws, { ws, room: roomCode, role });
          console.log(`Client joined room ${roomCode} as ${role}`);

          // Notify other party if connected
          if (role === "gamepad" && room.receiver) {
            room.receiver.send(JSON.stringify({ type: "peer_connected", role: "gamepad" }));
            ws.send(JSON.stringify({ type: "peer_connected", role: "receiver" }));
          } else if (role === "receiver" && room.gamepad) {
            room.gamepad.send(JSON.stringify({ type: "peer_connected", role: "receiver" }));
            ws.send(JSON.stringify({ type: "peer_connected", role: "gamepad" }));
          }

          ws.send(JSON.stringify({ type: "joined", room: roomCode, role }));
        } else {
          // Forward message to peer in the same room
          const clientInfo = activeClients.get(ws);
          if (clientInfo) {
            const room = rooms.get(clientInfo.room);
            if (room) {
              const peer = clientInfo.role === "gamepad" ? room.receiver : room.gamepad;
              if (peer && peer.readyState === WebSocket.OPEN) {
                peer.send(messageData.toString());
              }
            }
          }
        }
      } catch (err) {
        console.error("Error processing WebSocket message:", err);
      }
    });

    ws.on("close", () => {
      const clientInfo = activeClients.get(ws);
      if (clientInfo) {
        const { room: roomCode, role } = clientInfo;
        console.log(`Client disconnected from room ${roomCode} (${role})`);
        activeClients.delete(ws);

        const room = rooms.get(roomCode);
        if (room) {
          if (role === "gamepad") {
            room.gamepad = undefined;
            if (room.receiver && room.receiver.readyState === WebSocket.OPEN) {
              room.receiver.send(JSON.stringify({ type: "peer_disconnected", role: "gamepad" }));
            }
          } else if (role === "receiver") {
            room.receiver = undefined;
            if (room.gamepad && room.gamepad.readyState === WebSocket.OPEN) {
              room.gamepad.send(JSON.stringify({ type: "peer_disconnected", role: "receiver" }));
            }
          }

          // Clean up empty rooms
          if (!room.gamepad && !room.receiver) {
            rooms.delete(roomCode);
          }
        }
      }
    });
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
