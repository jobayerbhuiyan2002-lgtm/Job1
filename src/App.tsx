import React, { useState, useEffect, useRef } from "react";
import { defaultLayouts } from "./defaultLayouts";
import { GamepadLayout, ClientSettings, ConnectionState } from "./types";
import Header from "./components/Header";
import GamepadArea from "./components/GamepadArea";
import LayoutEditor from "./components/LayoutEditor";
import SettingsTab from "./components/SettingsTab";
import UpgradeTab from "./components/UpgradeTab";
import ConnectModal from "./components/ConnectModal";
import PCReceiver from "./components/PCReceiver";
import AppDownloads from "./components/AppDownloads";
import { Home, Star, Settings as SettingsIcon, MoreVertical, Plus, Copy, Share2, Trash2, Edit, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Pre-seed Custom layouts (Jb1, Jb2) from screenshot to look identical on first load!
const SEED_CUSTOM_LAYOUTS: GamepadLayout[] = [
  {
    id: "custom_jb2",
    name: "Jb2",
    isCustom: true,
    elements: [
      { id: "DPAD", type: "dpad", label: "D-Pad", x: 12, y: 15, size: 1.1 },
      { id: "LT", type: "trigger", label: "LT", x: 26, y: 15, color: "#b91c1c", size: 1.2 },
      { id: "LB", type: "bumper", label: "LB", x: 32, y: 45, color: "#c084fc", size: 1.4 },
      // Sticks
      { id: "L_STICK", type: "stick", label: "Left stick", x: 15, y: 75, color: "#dc2626" },
      { id: "R_STICK", type: "stick", label: "Right stick", x: 62, y: 75, color: "#ec4899" },
      // Tiny helper stick representations in middle
      { id: "L_STICK_MINI", type: "button", label: "Left stick", x: 44, y: 55, color: "#ef4444", size: 0.75 },
      { id: "R_STICK_MINI", type: "button", label: "Right stick", x: 55, y: 55, color: "#3b82f6", size: 0.75 },
      // Right side buttons
      { id: "RT", type: "trigger", label: "RT", x: 78, y: 15, color: "#f59e0b", size: 1.4 },
      { id: "RB", type: "bumper", label: "RB", x: 65, y: 40, color: "#b91c1c", size: 1.4 },
      { id: "Y", type: "button", label: "Y", x: 92, y: 58, color: "#0000ff" },
      { id: "X", type: "button", label: "X", x: 80, y: 58, color: "#10b981" },
      { id: "B", type: "button", label: "B", x: 86, y: 38, color: "#dc2626" },
      { id: "A", type: "button", label: "A", x: 86, y: 82, color: "#dc2626" },
    ],
  },
  {
    id: "custom_jb1",
    name: "Jb1",
    isCustom: true,
    elements: [
      { id: "DPAD", type: "dpad", label: "D-Pad", x: 12, y: 15 },
      { id: "LT", type: "trigger", label: "LT", x: 25, y: 15, color: "#991b1b" },
      { id: "LB", type: "bumper", label: "LB", x: 30, y: 45, color: "#a855f7" },
      // Sticks
      { id: "L_STICK", type: "stick", label: "Left stick", x: 18, y: 72, color: "#ef4444" },
      { id: "R_STICK", type: "stick", label: "Right stick", x: 62, y: 72, color: "#ec4899" },
      // Buttons
      { id: "RT", type: "trigger", label: "RT", x: 80, y: 15, color: "#fbbf24" },
      { id: "RB", type: "bumper", label: "RB", x: 68, y: 40, color: "#991b1b" },
      { id: "Y", type: "button", label: "Y", x: 92, y: 55, color: "#3b82f6" },
      { id: "X", type: "button", label: "X", x: 80, y: 55, color: "#10b981" },
      { id: "B", type: "button", label: "B", x: 86, y: 35, color: "#dc2626" },
      { id: "A", type: "button", label: "A", x: 86, y: 75, color: "#dc2626" },
    ],
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<"home" | "upgrade" | "settings">("home");
  const [customLayouts, setCustomLayouts] = useState<GamepadLayout[]>([]);
  const [activeLayout, setActiveLayout] = useState<GamepadLayout | null>(null);
  const [editingLayout, setEditingLayout] = useState<GamepadLayout | null>(null);

  // Modals / Overlays
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [receiverModeOpen, setReceiverModeOpen] = useState(false);
  const [selectedLayoutMenuId, setSelectedLayoutMenuId] = useState<string | null>(null);
  const [showShareNotification, setShowShareNotification] = useState(false);

  // Premium State
  const [isPro, setIsPro] = useState(true);

  // Settings State
  const [settings, setSettings] = useState<ClientSettings>({
    hapticGame: true,
    hapticButtons: true,
    steeringSensitivity: 80, // matched to screenshot 6 (80 degrees)
    steeringRange: 10,       // matched to screenshot 6 (10%)
  });

  // Real Connection States (using true WebSockets)
  const [connection, setConnection] = useState<ConnectionState>({
    isConnected: false,
    roomCode: null,
    role: null,
    peerConnected: false,
    error: null,
  });

  const wsRef = useRef<WebSocket | null>(null);

  // Load Custom layouts on mount
  useEffect(() => {
    const saved = localStorage.getItem("remote_gamepad_custom_layouts");
    let loadedLayouts = SEED_CUSTOM_LAYOUTS;
    
    if (saved) {
      loadedLayouts = JSON.parse(saved);
      setCustomLayouts(loadedLayouts);
    } else {
      setCustomLayouts(SEED_CUSTOM_LAYOUTS);
      localStorage.setItem("remote_gamepad_custom_layouts", JSON.stringify(SEED_CUSTOM_LAYOUTS));
    }

    setIsPro(true);
    localStorage.setItem("remote_gamepad_is_pro", "true");

    // Auto connect if room parameter exists in URL
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room") || params.get("code");
    if (roomParam && roomParam.length === 6) {
      const code = roomParam.toUpperCase();
      handleConnect(code);
      // Auto-open the first layout immediately so they can play instantly
      const active = loadedLayouts[0] || SEED_CUSTOM_LAYOUTS[0];
      setActiveLayout(active);
    }
  }, []);

  const saveCustomLayouts = (newLayouts: GamepadLayout[]) => {
    setCustomLayouts(newLayouts);
    localStorage.setItem("remote_gamepad_custom_layouts", JSON.stringify(newLayouts));
  };

  const handleUpgradeToPro = () => {
    setIsPro(true);
    localStorage.setItem("remote_gamepad_is_pro", "true");
  };

  // WebSocket connection handler
  const handleConnect = (code: string) => {
    if (wsRef.current) wsRef.current.close();

    const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${wsProto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "join", room: code, role: "gamepad" }));
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "joined") {
          setConnection({
            isConnected: true,
            roomCode: code,
            role: "gamepad",
            peerConnected: false,
            error: null,
          });
        } else if (msg.type === "peer_connected") {
          setConnection((prev) => ({ ...prev, peerConnected: true }));
          // Send active layout schema so receiver knows what to display
          if (activeLayout) {
            ws.send(JSON.stringify({ type: "layout_info", name: activeLayout.name }));
          }
        } else if (msg.type === "peer_disconnected") {
          setConnection((prev) => ({ ...prev, peerConnected: false }));
        }
      } catch (err) {
        console.error("WS Receive Error:", err);
      }
    };

    ws.onclose = () => {
      setConnection({
        isConnected: false,
        roomCode: null,
        role: null,
        peerConnected: false,
        error: "Connection closed.",
      });
    };

    ws.onerror = () => {
      setConnection((prev) => ({ ...prev, error: "WebSocket failed to connect." }));
    };
  };

  const handleDisconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    setConnection({
      isConnected: false,
      roomCode: null,
      role: null,
      peerConnected: false,
      error: null,
    });
  };

  // When active layout changes, sync with connected receiver
  useEffect(() => {
    if (connection.isConnected && wsRef.current && wsRef.current.readyState === WebSocket.OPEN && activeLayout) {
      wsRef.current.send(JSON.stringify({ type: "layout_info", name: activeLayout.name }));
    }
  }, [activeLayout, connection.isConnected]);

  // Layout action handlers (Screenshot 3)
  const handleEditLayout = (layout: GamepadLayout) => {
    setEditingLayout(layout);
    setSelectedLayoutMenuId(null);
  };

  const handleDuplicateLayout = (layout: GamepadLayout) => {
    const duplicated: GamepadLayout = {
      ...layout,
      id: `custom_${Date.now()}`,
      name: `${layout.name} (Copy)`,
      isCustom: true,
    };
    saveCustomLayouts([duplicated, ...customLayouts]);
    setSelectedLayoutMenuId(null);
  };

  const handleShareLayout = (layout: GamepadLayout) => {
    // Generate mock share url
    const shareUrl = `${window.location.origin}?layout=${btoa(JSON.stringify(layout))}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setShowShareNotification(true);
      setTimeout(() => setShowShareNotification(false), 3000);
    });
    setSelectedLayoutMenuId(null);
  };

  const handleDeleteLayout = (id: string) => {
    saveCustomLayouts(customLayouts.filter((l) => l.id !== id));
    setSelectedLayoutMenuId(null);
  };

  const handleCreateNewCustomLayout = () => {
    const fresh: GamepadLayout = {
      id: `custom_${Date.now()}`,
      name: `Custom ${customLayouts.length + 1}`,
      isCustom: true,
      elements: [
        { id: "A", type: "button", label: "A", x: 80, y: 70 },
        { id: "B", type: "button", label: "B", x: 88, y: 50 },
        { id: "L_STICK", type: "stick", label: "Left stick", x: 20, y: 70 },
      ],
    };
    setEditingLayout(fresh);
  };

  const handleSaveEditorLayout = (updated: GamepadLayout) => {
    const exists = customLayouts.some((l) => l.id === updated.id);
    if (exists) {
      saveCustomLayouts(customLayouts.map((l) => (l.id === updated.id ? updated : l)));
    } else {
      saveCustomLayouts([updated, ...customLayouts]);
    }
    setEditingLayout(null);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#130D0D] text-white overflow-hidden font-sans select-none">
      {/* App Header */}
      <Header
        isConnected={connection.isConnected}
        roomCode={connection.roomCode}
        onOpenConnect={() => setConnectModalOpen(true)}
        onOpenReceiver={() => setReceiverModeOpen(true)}
        onDisconnect={handleDisconnect}
      />

      {/* Main Tabs Route Content */}
      <main className="flex-1 overflow-hidden relative flex flex-col">
        {activeTab === "home" && (
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
            {/* Standard Prebuilt Layouts Category */}
            <div className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-widest text-[#DC2626]">
                Layouts
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {defaultLayouts.map((layout) => (
                  <div
                    key={layout.id}
                    className="bg-[#211615] rounded-2xl border border-[#3A2220] hover:border-red-600/30 transition-all shadow-lg group relative overflow-hidden flex flex-col cursor-pointer"
                    onClick={() => setActiveLayout(layout)}
                  >
                    {/* Tiny representation drawing on layout card */}
                    <div className="h-28 bg-[#0E0909] w-full border-b border-[#3A2220] relative flex items-center justify-center overflow-hidden">
                      {/* Left Stick drawing */}
                      <div className="absolute left-6 bottom-4 w-9 h-9 rounded-full border border-[#DC2626]/20 bg-[#1A1010] flex items-center justify-center shadow-inner shadow-black/50">
                        <div className="w-4 h-4 rounded-full bg-gradient-to-br from-[#DC2626] to-[#7F1D1D] border border-white/5"></div>
                      </div>
                      {/* D-pad drawing */}
                      <div className="absolute left-18 top-6 w-8 h-8 flex items-center justify-center font-mono text-[8px] text-[#DC2626]/50">
                        ▲ ◀ ▶ ▼
                      </div>
                      {/* XYAB drawing */}
                      <div className="absolute right-6 bottom-4 w-9 h-9 bg-white/5 border border-white/5 rounded-full flex items-center justify-center relative">
                        <div className="w-2.5 h-2.5 rounded-full bg-[#DC2626] absolute bottom-0.5 shadow-[0_0_6px_rgba(220,38,38,0.5)]" />
                        <div className="w-2.5 h-2.5 rounded-full bg-[#DC2626] absolute top-0.5 shadow-[0_0_6px_rgba(220,38,38,0.5)]" />
                      </div>
                      {/* Large red vertical triggers for Racing 1 */}
                      {layout.id === "racing_1" && (
                        <div className="absolute right-18 top-4 flex gap-1.5 bg-white/5 p-1.5 rounded-lg border border-white/10">
                          <div className="w-2.5 h-10 bg-[#DC2626] rounded-sm shadow-[0_0_8px_rgba(220,38,38,0.4)]"></div>
                          <div className="w-2.5 h-10 bg-[#DC2626] rounded-sm shadow-[0_0_8px_rgba(220,38,38,0.4)]"></div>
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex items-center justify-between bg-[#211615]">
                      <span className="font-bold text-white text-sm group-hover:text-red-400 transition-colors">
                        {layout.name}
                      </span>
                      <span className="text-emerald-400 text-xs flex items-center gap-1 bg-emerald-950/20 px-2.5 py-0.5 rounded-full border border-emerald-900/20 font-semibold uppercase tracking-wider text-[9px]">
                        Unlocked
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Layouts Category */}
            <div className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-widest text-[#DC2626]">
                Custom layouts
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {customLayouts.map((layout) => (
                  <div
                    key={layout.id}
                    className="bg-[#211615] rounded-2xl border border-[#3A2220] hover:border-red-600/30 transition-all shadow-lg group relative overflow-hidden flex flex-col"
                  >
                    {/* Visual schematic */}
                    <div
                      className="h-28 bg-[#0E0909] w-full border-b border-[#3A2220] relative flex items-center justify-center overflow-hidden cursor-pointer"
                      onClick={() => setActiveLayout(layout)}
                    >
                      <div className="absolute left-6 top-6 w-7 h-7 rounded-full bg-red-500/10 border border-red-500/20" />
                      <div className="absolute right-6 top-6 w-7 h-7 rounded-full bg-red-500/10 border border-red-500/20" />
                      <div className="absolute left-1/2 bottom-4 w-9 h-9 rounded-full border border-[#DC2626]/20 bg-[#1A1010] flex items-center justify-center">
                        <div className="w-4 h-4 rounded-full bg-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.5)]"></div>
                      </div>
                    </div>

                    <div className="p-4 flex items-center justify-between relative bg-[#211615]">
                      <span
                        className="font-bold text-white text-sm hover:text-red-400 cursor-pointer transition-colors"
                        onClick={() => setActiveLayout(layout)}
                      >
                        {layout.name}
                      </span>

                      {/* Dropdown triggers matches screenshot 3 */}
                      <button
                        id={`custom-menu-trigger-${layout.id}`}
                        onClick={() =>
                          setSelectedLayoutMenuId(selectedLayoutMenuId === layout.id ? null : layout.id)
                        }
                        className="p-1 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors cursor-pointer"
                      >
                        <MoreVertical className="w-5 h-5" />
                      </button>

                      {/* Floating contextual options menu (Screenshot 3) */}
                      <AnimatePresence>
                        {selectedLayoutMenuId === layout.id && (
                          <>
                            {/* Backdrop tap closure */}
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setSelectedLayoutMenuId(null)}
                            />
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              className="absolute right-4 bottom-12 z-20 w-44 bg-[#211615] border border-[#3A2220] rounded-xl overflow-hidden shadow-2xl py-1.5 text-left"
                            >
                              <button
                                id="action-edit-btn"
                                onClick={() => handleEditLayout(layout)}
                                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 text-xs font-semibold text-white/80 transition-colors cursor-pointer"
                              >
                                <Edit className="w-4 h-4 text-white/40" /> Edit
                              </button>
                              <button
                                id="action-duplicate-btn"
                                onClick={() => handleDuplicateLayout(layout)}
                                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 text-xs font-semibold text-white/80 transition-colors cursor-pointer"
                              >
                                <Copy className="w-4 h-4 text-white/40" /> Duplicate
                              </button>
                              <button
                                id="action-share-btn"
                                onClick={() => handleShareLayout(layout)}
                                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 text-xs font-semibold text-white/80 transition-colors cursor-pointer"
                              >
                                <Share2 className="w-4 h-4 text-white/40" /> Share
                              </button>
                              <div className="h-[1px] bg-white/5 my-1" />
                              <button
                                id="action-delete-btn"
                                onClick={() => handleDeleteLayout(layout.id)}
                                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 text-xs font-semibold text-red-400 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4 text-red-400" /> Delete
                              </button>
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                ))}

                {/* + New Custom Layout trigger card */}
                <div
                  id="create-new-custom-layout-card"
                  onClick={handleCreateNewCustomLayout}
                  className="bg-[#1A1010] hover:bg-[#211615] rounded-2xl border border-dashed border-[#4A2D2A] hover:border-red-600/30 transition-all p-6 flex flex-col items-center justify-center min-h-[164px] cursor-pointer text-center space-y-3 group"
                >
                  <div className="p-3 bg-white/5 group-hover:bg-red-500/10 rounded-full border border-white/10 group-hover:border-red-500/25 text-white/60 group-hover:text-red-400 transition-all">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-white/40 group-hover:text-red-400 transition-colors uppercase tracking-wider">
                    New custom layout
                  </span>
                </div>
              </div>
            </div>

            {/* Native App Downloads for Android and PC client */}
            <div className="mt-8 pt-8 border-t border-[#2D1B1B]">
              <AppDownloads />
            </div>
          </div>
        )}

        {activeTab === "upgrade" && (
          <UpgradeTab isPro={isPro} onUpgradeSuccess={handleUpgradeToPro} />
        )}

        {activeTab === "settings" && (
          <SettingsTab settings={settings} onChange={setSettings} />
        )}
      </main>

      {/* Share / Copy Clipboard Notification toast */}
      <AnimatePresence>
        {showShareNotification && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-red-950/90 border border-red-500/40 text-red-400 px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-2xl text-xs font-bold"
          >
            <Check className="w-4 h-4" /> Layout share link copied to clipboard!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Bottom Tab Navigation - Matches screenshot 1 style */}
      <nav className="bg-[#120909] border-t border-[#2D1B1B] px-6 py-3 flex justify-around items-center shrink-0 shadow-lg">
        {[
          { id: "home", label: "Home", icon: Home },
          { id: "settings", label: "Settings", icon: SettingsIcon },
        ].map((tab) => {
          const IconComp = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id as any)}
              className="flex flex-col items-center gap-1 py-1 px-4 cursor-pointer relative group transition-all"
            >
              <div
                className={`flex items-center justify-center rounded-full transition-all ${
                  isActive
                    ? "bg-[#B91C1C] text-white px-6 py-1.5 shadow-md shadow-red-950/50"
                    : "text-[#888383] group-hover:text-white"
                }`}
              >
                <IconComp className="w-5 h-5" />
              </div>
              <span
                className={`text-[9px] font-bold tracking-widest uppercase transition-colors ${
                  isActive ? "text-[#B91C1C]" : "text-[#888383] group-hover:text-white/40"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Connection Step Popup Panel */}
      <AnimatePresence>
        {connectModalOpen && (
          <ConnectModal
            onClose={() => setConnectModalOpen(false)}
            onConnect={handleConnect}
            isConnected={connection.isConnected}
            onDisconnect={handleDisconnect}
          />
        )}
      </AnimatePresence>

      {/* PC Receiver full overlay */}
      <AnimatePresence>
        {receiverModeOpen && (
          <PCReceiver
            onBack={() => setReceiverModeOpen(false)}
            serverUrl={`${window.location.origin}/ws`}
          />
        )}
      </AnimatePresence>

      {/* Active fullscreen/overlay controller viewport */}
      <AnimatePresence>
        {activeLayout && (
          <GamepadArea
            layout={activeLayout}
            settings={settings}
            onExit={() => setActiveLayout(null)}
            roomCode={connection.roomCode}
            ws={wsRef.current}
            isPro={isPro}
          />
        )}
      </AnimatePresence>

      {/* Interactive custom layout editor panel */}
      <AnimatePresence>
        {editingLayout && (
          <LayoutEditor
            layout={editingLayout}
            onSave={handleSaveEditorLayout}
            onClose={() => setEditingLayout(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
