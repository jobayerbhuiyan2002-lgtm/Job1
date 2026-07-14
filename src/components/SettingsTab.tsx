import React from "react";
import { ClientSettings } from "../types";
import { Sliders, Volume2, ShieldAlert } from "lucide-react";

interface SettingsTabProps {
  settings: ClientSettings;
  onChange: (settings: ClientSettings) => void;
}

export default function SettingsTab({ settings, onChange }: SettingsTabProps) {
  const updateSetting = (key: keyof ClientSettings, value: any) => {
    onChange({
      ...settings,
      [key]: value,
    });
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 bg-[#0E0909] text-white">
      <h2 className="text-xs font-black tracking-widest uppercase mb-6 text-white border-b border-[#3A2220] pb-3">Settings</h2>

      {/* Haptic Feedback Section */}
      <div className="mb-8" id="settings-haptics-section">
        <h3 className="text-[10px] font-bold tracking-widest uppercase text-[#DC2626] mb-4 flex items-center gap-2">
          <Volume2 className="w-4 h-4" /> Haptic feedback
        </h3>

        {/* Game Haptics */}
        <div className="flex items-center justify-between p-4 bg-[#211615] rounded-2xl border border-[#3A2220] mb-3 hover:bg-white/5 transition-all shadow-md">
          <div className="text-left">
            <div className="font-bold text-white text-sm">Game</div>
            <div className="text-[11px] text-white/40 mt-0.5">Haptic feedback for in-game actions</div>
          </div>
          <input
            id="haptic-game-toggle"
            type="checkbox"
            checked={settings.hapticGame}
            onChange={(e) => updateSetting("hapticGame", e.target.checked)}
            className="w-5 h-5 accent-[#DC2626] rounded bg-black/40 border-[#3A2220] cursor-pointer"
          />
        </div>

        {/* Buttons Haptics */}
        <div className="flex items-center justify-between p-4 bg-[#211615] rounded-2xl border border-[#3A2220] hover:bg-white/5 transition-all shadow-md">
          <div className="text-left">
            <div className="font-bold text-white text-sm">Buttons</div>
            <div className="text-[11px] text-white/40 mt-0.5">Haptic buzz on button press</div>
          </div>
          <input
            id="haptic-buttons-toggle"
            type="checkbox"
            checked={settings.hapticButtons}
            onChange={(e) => updateSetting("hapticButtons", e.target.checked)}
            className="w-5 h-5 accent-[#DC2626] rounded bg-black/40 border-[#3A2220] cursor-pointer"
          />
        </div>
      </div>

      {/* Steering and Rotation Section */}
      <div className="mb-8" id="settings-steering-section">
        <h3 className="text-[10px] font-bold tracking-widest uppercase text-[#DC2626] mb-4 flex items-center gap-2">
          <Sliders className="w-4 h-4" /> Left/right device rotation
        </h3>

        {/* Steering Sensitivity Slider */}
        <div className="p-4 bg-[#211615] rounded-2xl border border-[#3A2220] mb-4 shadow-md text-left">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-white text-sm">Steering sensitivity</span>
            <span className="font-mono text-[#DC2626] font-bold">{settings.steeringSensitivity}°</span>
          </div>
          <input
            id="steering-sensitivity-slider"
            type="range"
            min="10"
            max="180"
            value={settings.steeringSensitivity}
            onChange={(e) => updateSetting("steeringSensitivity", parseInt(e.target.value))}
            className="w-full accent-[#DC2626] cursor-pointer h-1.5 bg-[#130D0D] rounded-lg"
          />
          <div className="flex justify-between text-[10px] text-white/30 mt-1.5">
            <span>10°</span>
            <span>Default: 60°</span>
            <span>180°</span>
          </div>
        </div>

        {/* Steering Range Slider */}
        <div className="p-4 bg-[#211615] rounded-2xl border border-[#3A2220] mb-4 shadow-md text-left">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-white text-sm">Steering range</span>
            <span className="font-mono text-[#DC2626] font-bold">{settings.steeringRange}%</span>
          </div>
          <input
            id="steering-range-slider"
            type="range"
            min="0"
            max="100"
            value={settings.steeringRange}
            onChange={(e) => updateSetting("steeringRange", parseInt(e.target.value))}
            className="w-full accent-[#DC2626] cursor-pointer h-1.5 bg-[#130D0D] rounded-lg"
          />
          <div className="flex justify-between text-[10px] text-white/30 mt-1.5">
            <span>0%</span>
            <span>Default: 10%; Recommended: 0-25%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Explanatory text */}
        <div className="space-y-3 p-4 bg-[#130D0D] rounded-2xl border border-[#3A2220] text-xs text-white/40 leading-relaxed shadow-inner text-left">
          <p>Adjusts how far the steering turns relative to your input.</p>
          <p>
            Higher values create a larger virtual dead zone to match games that expect one, helping
            prevent sudden over-sensitive steering.
          </p>
          <p className="flex gap-2 text-yellow-400/80 font-semibold text-[11px]">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              If your game contains an option to set the dead zone for left controller joystick, set
              both the value in-game and here to 0%.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
