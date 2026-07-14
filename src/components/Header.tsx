import React from "react";
import { Gamepad2, Wifi, WifiOff, Laptop, Settings } from "lucide-react";

interface HeaderProps {
  isConnected: boolean;
  roomCode: string | null;
  onOpenConnect: () => void;
  onOpenReceiver: () => void;
  onDisconnect: () => void;
}

export default function Header({ isConnected, roomCode, onOpenConnect, onOpenReceiver, onDisconnect }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-6 py-4 bg-[#191010] border-b border-[#2D1B1B] shadow-lg">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-[#B91C1C]/10 rounded-xl border border-[#B91C1C]/20 text-[#DC2626]">
          <Gamepad2 className="w-5 h-5 animate-pulseScale" />
        </div>
        <div>
          <h1 className="text-sm font-black tracking-widest text-white uppercase">
            Remote Gamepad
          </h1>
          {/* Connection status matches Sleek Interface */}
          <div className="flex items-center gap-2 mt-0.5">
            <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse" : "bg-neutral-600"}`}></span>
            <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">
              {isConnected ? `CONNECTED: ROOM ${roomCode}` : "Not Connected"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* PC Receiver trigger */}
        <button
          id="toggle-pc-receiver-btn"
          onClick={onOpenReceiver}
          className="flex items-center gap-2 px-3.5 py-2 bg-[#2D1B1B] hover:bg-[#3D2C2A] border border-[#4A2D2A] text-xs font-semibold text-white/80 rounded-xl transition-all cursor-pointer shadow-md"
        >
          <Laptop className="w-3.5 h-3.5 text-[#DC2626]" />
          <span>PC Receiver</span>
        </button>

        {/* Connect Button matches Sleek Interface style */}
        {isConnected ? (
          <button
            id="header-disconnect-btn"
            onClick={onDisconnect}
            className="flex items-center gap-1.5 px-5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-red-400 rounded-full transition-all cursor-pointer shadow-md"
          >
            <WifiOff className="w-3.5 h-3.5" /> Disconnect
          </button>
        ) : (
          <button
            id="header-connect-btn"
            onClick={onOpenConnect}
            className="flex items-center gap-1.5 px-5 py-2 bg-[#B91C1C] hover:bg-red-700 text-white text-xs font-black rounded-full shadow-lg shadow-red-900/40 transition-all active:scale-95 cursor-pointer border border-[#B91C1C]/10 uppercase tracking-wider"
          >
            <Wifi className="w-3.5 h-3.5" /> Connect
          </button>
        )}
      </div>
    </header>
  );
}
