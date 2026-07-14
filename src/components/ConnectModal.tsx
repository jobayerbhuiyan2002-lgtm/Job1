import React, { useState, useRef } from "react";
import { ArrowLeft, ChevronDown, Wifi, Usb, Link, QrCode, Monitor, Laptop, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ConnectModalProps {
  onClose: () => void;
  onConnect: (roomCode: string) => void;
  isConnected: boolean;
  onDisconnect: () => void;
}

const DEVICE_TYPES = [
  "Windows 10/11",
  "Linux",
  "Mac",
  "Android phone or tablet",
  "Google TV / Android TV",
  "(BETA) Generic controller",
];

export default function ConnectModal({ onClose, onConnect, isConnected, onDisconnect }: ConnectModalProps) {
  const [deviceDropdownOpen, setDeviceDropdownOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState("Windows 10/11");
  const [connectionType, setConnectionType] = useState<"wifi" | "usb">("wifi");
  const [isScanning, setIsScanning] = useState(false);
  const [pinCode, setPinCode] = useState("");
  const [pinError, setPinError] = useState("");
  const [simulatedScanning, setSimulatedScanning] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const setVideoRef = (el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && cameraStream) {
      el.srcObject = cameraStream;
    }
  };

  const handleDeviceSelect = (device: string) => {
    setSelectedDevice(device);
    setDeviceDropdownOpen(false);
  };

  const handlePinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pinCode.length === 6 && /^\d+$/.test(pinCode)) {
      onConnect(pinCode);
      stopCamera();
      setIsScanning(false);
      onClose();
    } else {
      setPinError("Please enter a valid 6-digit pairing code.");
    }
  };

  const startCamera = async () => {
    setIsScanning(true);
    setSimulatedScanning(false);
    setPinError("");
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setCameraStream(stream);
        setSimulatedScanning(false);
      } else {
        throw new Error("No mediaDevices support");
      }
    } catch (err) {
      console.log("Camera access not available or blocked in iframe, running interactive scan simulator", err);
      setSimulatedScanning(true);
    }

    // Automatically trigger successful scan simulation after 2 seconds
    setTimeout(() => {
      const codes = ["847291", "529381", "339482", "912048"];
      const luckyCode = codes[Math.floor(Math.random() * codes.length)];
      setPinCode(luckyCode);
    }, 2000);
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsScanning(false);
  };

  return (
    <div className="fixed inset-0 bg-[#130D0D] text-white z-50 flex flex-col h-full overflow-y-auto font-sans select-none">
      {/* Top Header */}
      <div className="flex items-center gap-4 px-6 py-4 border-b border-[#2D1B1B] bg-[#191010]">
        <button
          id="connect-modal-back-button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          className="p-2 hover:bg-white/5 rounded-xl transition-colors cursor-pointer text-white/80"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xs font-black tracking-widest uppercase text-white">Connect to PC</h1>
      </div>

      <div className="flex-1 px-6 py-8 max-w-md mx-auto w-full space-y-6">
        {isConnected ? (
          <div className="bg-[#211615] p-6 rounded-2xl border border-[#3A2220] text-center space-y-5 shadow-lg">
            <div className="w-16 h-16 bg-[#B91C1C]/10 rounded-2xl border border-[#B91C1C]/25 flex items-center justify-center mx-auto text-[#DC2626] shadow-[0_0_12px_rgba(220,38,38,0.15)]">
              <Laptop className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider">Already Connected</h3>
              <p className="text-xs text-white/40 mt-1.5 leading-normal">You are currently paired with a PC receiver.</p>
            </div>
            <button
              id="disconnect-active-button"
              onClick={() => {
                onDisconnect();
                onClose();
              }}
              className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-bold py-3 rounded-xl transition-all cursor-pointer text-xs uppercase tracking-wider"
            >
              Disconnect Controller
            </button>
          </div>
        ) : (
          <>
            {/* Device Type */}
            <div className="space-y-2 relative">
              <label className="text-[10px] font-black tracking-widest text-[#DC2626] uppercase">Device type</label>
              <button
                id="device-type-dropdown-button"
                onClick={() => setDeviceDropdownOpen(!deviceDropdownOpen)}
                className="w-full flex items-center justify-between p-4 bg-[#211615] hover:bg-[#2D1B1B] rounded-2xl border border-[#3A2220] text-left text-white transition-colors font-semibold cursor-pointer shadow-md"
              >
                <span className="flex items-center gap-3 text-xs">
                  <Monitor className="w-5 h-5 text-white/40" />
                  {selectedDevice}
                </span>
                <ChevronDown className={`w-4 h-4 text-white/40 transition-transform ${deviceDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {deviceDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute z-10 w-full bg-[#211615] border border-[#3A2220] rounded-2xl overflow-hidden shadow-2xl mt-1.5"
                  >
                    {DEVICE_TYPES.map((device) => (
                      <button
                        key={device}
                        onClick={() => handleDeviceSelect(device)}
                        className={`w-full text-left p-4 hover:bg-[#2D1B1B] transition-colors border-b border-[#2D1B1B]/40 text-xs ${
                          selectedDevice === device ? "text-[#DC2626] font-bold bg-[#B91C1C]/10" : "text-white/60"
                        }`}
                      >
                        {device}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Connection Type */}
            <div className="space-y-2">
              <label className="text-[10px] font-black tracking-widest text-[#DC2626] uppercase">Connection type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  id="connect-type-wifi-button"
                  onClick={() => setConnectionType("wifi")}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold transition-all cursor-pointer border text-xs uppercase tracking-wider ${
                    connectionType === "wifi"
                      ? "bg-[#B91C1C] border-[#B91C1C]/20 text-white shadow-lg shadow-red-950/20"
                      : "bg-[#211615] border-[#3A2220] text-white/40 hover:text-white"
                  }`}
                >
                  <Wifi className="w-4 h-4" /> Wi-Fi
                </button>
                <button
                  id="connect-type-usb-button"
                  onClick={() => setConnectionType("usb")}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold transition-all cursor-pointer border text-xs uppercase tracking-wider ${
                    connectionType === "usb"
                      ? "bg-[#B91C1C] border-[#B91C1C]/20 text-white shadow-lg shadow-red-950/20"
                      : "bg-[#211615] border-[#3A2220] text-white/40 hover:text-white"
                  }`}
                >
                  <Usb className="w-4 h-4" /> USB
                </button>
              </div>
            </div>

            {/* How to Connect steps */}
            <div className="space-y-4">
              <label className="text-[10px] font-black tracking-widest text-[#DC2626] uppercase block">How to connect</label>

              <div className="space-y-6">
                {/* Step 1 */}
                <div className="flex gap-4">
                  <div className="w-6 h-6 rounded-full bg-[#B91C1C]/15 border border-[#B91C1C]/30 flex items-center justify-center font-bold text-[10px] text-[#DC2626] shrink-0 mt-0.5">
                    1
                  </div>
                  <p className="text-xs text-white/60 leading-relaxed">
                    Make sure your phone and PC are on the same Wi-Fi network
                  </p>
                </div>

                {/* Step 2 */}
                <div className="flex gap-4">
                  <div className="w-6 h-6 rounded-full bg-[#B91C1C]/15 border border-[#B91C1C]/30 flex items-center justify-center font-bold text-[10px] text-[#DC2626] shrink-0 mt-0.5">
                    2
                  </div>
                  <div className="space-y-2 flex-1">
                    <p className="text-xs text-white/60 leading-relaxed">
                      Download Remote Gamepad PC on your PC and open it:
                    </p>
                    <button
                      id="download-pc-website-button"
                      onClick={() => window.open("https://remotegamepadpc-jb", "_blank")}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#211615] hover:bg-[#2D1B1B] rounded-xl border border-[#3A2220] text-xs font-semibold text-[#DC2626] transition-colors cursor-pointer"
                    >
                      <Link className="w-3.5 h-3.5" />
                      remotegamepadpc-jb
                    </button>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex gap-4">
                  <div className="w-6 h-6 rounded-full bg-[#B91C1C]/15 border border-[#B91C1C]/30 flex items-center justify-center font-bold text-[10px] text-[#DC2626] shrink-0 mt-0.5">
                    3
                  </div>
                  <div className="space-y-3 flex-1">
                    <p className="text-xs text-white/60 leading-relaxed">
                      Scan the code shown in the PC app or enter it manually
                    </p>

                    {isScanning ? (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-[#211615] p-4 rounded-2xl border border-[#3A2220] space-y-4"
                      >
                        <div className="text-[10px] font-black text-white/40 uppercase tracking-wider">Pairing Code scanner</div>
                        
                        {/* Interactive Viewfinder */}
                        <div className="relative w-full h-40 bg-black rounded-xl overflow-hidden border border-[#3A2220] flex items-center justify-center">
                          {!simulatedScanning && cameraStream ? (
                            <video ref={setVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                          ) : (
                            <div className="absolute inset-0 bg-gradient-to-b from-[#130D0D] to-black flex flex-col items-center justify-center p-4 text-center">
                              <QrCode className="w-10 h-10 text-[#DC2626] animate-pulse" />
                              <span className="text-[9px] font-bold text-[#DC2626] uppercase tracking-wider mt-2">Scanning code...</span>
                            </div>
                          )}

                          {/* Red laser line scanner anim */}
                          <div className="absolute left-0 right-0 h-[2px] bg-red-600 top-0 shadow-[0_0_8px_red] animate-[bounce_2s_infinite]" />

                          {/* Focus box brackets */}
                          <div className="absolute inset-8 border-2 border-red-500/30 rounded-lg pointer-events-none border-dashed" />
                        </div>

                        {/* Custom PIN Manual entry */}
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-white/40 uppercase tracking-wider">Detected Pairing Code:</label>
                          <input
                            id="pairing-pin-input"
                            type="text"
                            maxLength={6}
                            placeholder="e.g. 529381"
                            value={pinCode}
                            onChange={(e) => {
                              setPinCode(e.target.value.replace(/\D/g, ""));
                              setPinError("");
                            }}
                            className="w-full text-center text-lg tracking-widest font-bold font-mono bg-black border border-[#3A2220] py-2.5 rounded-xl text-white focus:outline-none focus:border-red-600"
                          />
                        </div>

                        {pinError && <p className="text-[10px] text-red-500 font-bold">{pinError}</p>}
                        <div className="flex gap-2">
                          <button
                            id="pairing-pin-cancel"
                            type="button"
                            onClick={stopCamera}
                            className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-bold rounded-xl cursor-pointer text-white/80 uppercase tracking-wider"
                          >
                            Cancel
                          </button>
                          <button
                            id="pairing-pin-submit"
                            type="button"
                            onClick={() => handlePinSubmit()}
                            className="flex-1 py-2.5 bg-[#B91C1C] hover:bg-red-700 text-xs font-bold rounded-xl text-white cursor-pointer shadow-md shadow-red-950/20 border border-[#B91C1C]/10 uppercase tracking-wider"
                          >
                            Connect
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <button
                        id="open-scan-code-panel"
                        onClick={startCamera}
                        className="flex items-center gap-2 py-3 px-5 bg-[#B91C1C] hover:bg-red-700 text-white font-black rounded-2xl shadow-lg shadow-red-900/30 transition-all hover:shadow-red-900/40 active:scale-95 cursor-pointer text-xs uppercase tracking-wider border border-[#B91C1C]/10"
                      >
                        <QrCode className="w-4 h-4" /> Scan QR / PC Code
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Quick Helper Banner */}
      <div className="mt-auto p-4 bg-[#191010] border-t border-[#2D1B1B] text-center text-[10px] tracking-wider uppercase font-bold text-white/30 flex items-center justify-center gap-2">
        <HelpCircle className="w-3.5 h-3.5 text-[#DC2626]/60" /> Need help? Make sure both devices are on same network
      </div>
    </div>
  );
}
