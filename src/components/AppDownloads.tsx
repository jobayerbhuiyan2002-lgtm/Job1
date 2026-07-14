import React, { useState, useEffect } from "react";
import { Download, Smartphone, Laptop, FolderArchive, CheckCircle, Shield, Play, ChevronDown, ChevronUp, Info, ExternalLink, Cpu, Layers } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import JSZip from "jszip";

export default function AppDownloads() {
  const [androidLoading, setAndroidLoading] = useState(false);
  const [pcLoading, setPcLoading] = useState(false);
  const [htmlLoading, setHtmlLoading] = useState(false);
  const [htmlPcLoading, setHtmlPcLoading] = useState(false);
  const [androidDone, setAndroidDone] = useState(false);
  const [pcDone, setPcDone] = useState(false);
  const [htmlDone, setHtmlDone] = useState(false);
  const [htmlPcDone, setHtmlPcDone] = useState(false);

  // Expandable installation guide states
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);
  const [showPCGuide, setShowPCGuide] = useState(false);
  const [showHTMLGuide, setShowHTMLGuide] = useState(false);
  const [showHtmlPcGuide, setShowHtmlPcGuide] = useState(false);

  // PWA (Progressive Web App) Auto-installation State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Also check if already running in standalone PWA mode
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstallable(false);
    }

    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  const triggerPWAInstall = async () => {
    if (!deferredPrompt) {
      // Show elegant alert/instructions for browsers that don't support beforeinstallprompt natively
      alert(
        "💡 INSTANT MOBILE INSTALLATION:\n\n" +
        "1. Open this website in Google Chrome or Safari on your phone.\n" +
        "2. Tap the browser Menu icon (three dots on Chrome, or Share icon on Safari).\n" +
        "3. Click on 'Add to Home Screen' or 'Install App'.\n\n" +
        "This instantly installs the gamepad with a high-contrast launcher icon, running in full-screen landscape without browser search bars!"
      );
      return;
    }
    deferredPrompt.prompt();
    try {
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
        setIsInstallable(false);
      }
    } catch (err) {
      console.error("Installation choice failed: ", err);
    }
  };

  // Download PC App Package ZIP dynamically from server API
  const downloadPCAppZip = async () => {
    setPcLoading(true);
    setPcDone(false);

    try {
      window.location.href = "/api/download/pc";
      setPcDone(true);
      setTimeout(() => setPcDone(false), 3000);
    } catch (err) {
      console.error("PC client download failed:", err);
    } finally {
      setPcLoading(false);
    }
  };

  // Download Android WebView/Capacitor App Package ZIP from server API
  const downloadAndroidAppZip = async () => {
    setAndroidLoading(true);
    setAndroidDone(false);

    try {
      window.location.href = "/api/download/android";
      setAndroidDone(true);
      setTimeout(() => setAndroidDone(false), 3000);
    } catch (err) {
      console.error("Android setup download failed:", err);
    } finally {
      setAndroidLoading(false);
    }
  };

  // Download Standalone Single HTML Controller File
  const downloadHTMLController = async () => {
    setHtmlLoading(true);
    setHtmlDone(false);

    try {
      window.location.href = "/api/download/html";
      setHtmlDone(true);
      setTimeout(() => setHtmlDone(false), 3000);
    } catch (err) {
      console.error("HTML controller download failed:", err);
    } finally {
      setHtmlLoading(false);
    }
  };

  // Download Standalone Single HTML PC Receiver File
  const downloadHTMLPC = async () => {
    setHtmlPcLoading(true);
    setHtmlPcDone(false);

    try {
      window.location.href = "/api/download/pc-html";
      setHtmlPcDone(true);
      setTimeout(() => setHtmlPcDone(false), 3000);
    } catch (err) {
      console.error("HTML PC Receiver download failed:", err);
    } finally {
      setHtmlPcLoading(false);
    }
  };

  return (
    <div className="space-y-6 bg-[#160E0D] border border-[#3A2220] p-6 rounded-3xl text-left shadow-2xl" id="native-app-downloads-section">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#3A2220] pb-5">
        <div>
          <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/40 border border-emerald-900/30 px-2.5 py-1 rounded-full">
            Premium Pack Enabled
          </span>
          <h3 className="text-sm font-black uppercase tracking-widest text-white mt-2 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#DC2626]" /> Download & Install App Clients
          </h3>
          <p className="text-[11px] text-white/50 mt-1">
            Install the custom console controller natively on Android, and run the companion keyboard mapper on your PC.
          </p>
        </div>

        {/* Live PWA Installation Prompt if applicable */}
        <button
          onClick={triggerPWAInstall}
          className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center gap-2 active:scale-95 shadow-[0_0_12px_rgba(16,185,129,0.25)] self-start md:self-auto"
        >
          <Smartphone className="w-4 h-4 animate-bounce" />
          {isInstallable ? "Install App Now" : "Direct Install Guide"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Android App Package Card */}
        <div className="bg-[#1C1110] p-5 rounded-2xl border border-[#3A2220] flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-[#DC2626]/10 rounded-xl text-[#DC2626] border border-[#B91C1C]/15">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-white text-xs uppercase tracking-wider block">Android Mobile App</span>
                <span className="text-[9px] text-[#DC2626] font-bold uppercase tracking-wider">Fullscreen Landscape</span>
              </div>
            </div>
            <p className="text-[11px] text-white/40 leading-relaxed">
              Complete app manifest & code files. Configured for landscape locking, constant stay-awake screen, and instant key vibration.
            </p>
          </div>

          <div className="space-y-3">
            <button
              id="download-android-app-btn"
              onClick={downloadAndroidAppZip}
              disabled={androidLoading}
              className="w-full py-3 bg-[#B91C1C] hover:bg-red-700 disabled:opacity-50 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-md"
            >
              {androidLoading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : androidDone ? (
                <>
                  <CheckCircle className="w-4 h-4 text-emerald-400" /> App Package Downloaded!
                </>
              ) : (
                <>
                  <FolderArchive className="w-4 h-4" /> Download Android Setup (.zip)
                </>
              )}
            </button>

            <button
              onClick={() => setShowAndroidGuide(!showAndroidGuide)}
              className="w-full py-2 bg-transparent hover:bg-white/5 border border-[#3A2220] text-white/60 hover:text-white text-[9px] uppercase font-black tracking-widest rounded-xl transition-all flex items-center justify-center gap-1"
            >
              <span>{showAndroidGuide ? "Hide Setup Steps" : "Show Setup Steps"}</span>
              {showAndroidGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Single-File HTML Gamepad Controller Card */}
        <div className="bg-[#1C1110] p-5 rounded-2xl border border-[#3A2220] flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-white text-xs uppercase tracking-wider block">Single-File HTML Gamepad</span>
                <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">No Install required</span>
              </div>
            </div>
            <p className="text-[11px] text-white/40 leading-relaxed">
              Downloads a single static <strong className="text-white">.html</strong> file with layout & styles. Simply open it on your phone browser to pair with your PC receiver!
            </p>
          </div>

          <div className="space-y-3">
            <button
              id="download-html-controller-btn"
              onClick={downloadHTMLController}
              disabled={htmlLoading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-md"
            >
              {htmlLoading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : htmlDone ? (
                <>
                  <CheckCircle className="w-4 h-4 text-emerald-200" /> Standalone File Downloaded!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Download HTML Gamepad
                </>
              )}
            </button>

            <button
              onClick={() => setShowHTMLGuide(!showHTMLGuide)}
              className="w-full py-2 bg-transparent hover:bg-white/5 border border-[#3A2220] text-white/60 hover:text-white text-[9px] uppercase font-black tracking-widest rounded-xl transition-all flex items-center justify-center gap-1"
            >
              <span>{showHTMLGuide ? "Hide Quick Guide" : "Show Quick Guide"}</span>
              {showHTMLGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Single-File HTML PC Receiver Card */}
        <div className="bg-[#1C1110] p-5 rounded-2xl border border-[#3A2220] flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                <Laptop className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-white text-xs uppercase tracking-wider block">Single-File HTML PC Dashboard</span>
                <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">Zero Install Receiver</span>
              </div>
            </div>
            <p className="text-[11px] text-white/40 leading-relaxed">
              Standalone <strong className="text-white">.html</strong> diagnostic dashboard. Displays inputs in real-time on PC and embeds copyable Python scripts!
            </p>
          </div>

          <div className="space-y-3">
            <button
              id="download-html-pc-btn"
              onClick={downloadHTMLPC}
              disabled={htmlPcLoading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-md"
            >
              {htmlPcLoading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : htmlPcDone ? (
                <>
                  <CheckCircle className="w-4 h-4 text-emerald-200" /> HTML Dashboard Downloaded!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Download HTML Receiver
                </>
              )}
            </button>

            <button
              onClick={() => setShowHtmlPcGuide(!showHtmlPcGuide)}
              className="w-full py-2 bg-transparent hover:bg-white/5 border border-[#3A2220] text-white/60 hover:text-white text-[9px] uppercase font-black tracking-widest rounded-xl transition-all flex items-center justify-center gap-1"
            >
              <span>{showHtmlPcGuide ? "Hide Quick Guide" : "Show Quick Guide"}</span>
              {showHtmlPcGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* PC Companion Receiver Card */}
        <div className="bg-[#1C1110] p-5 rounded-2xl border border-[#3A2220] flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-[#DC2626]/10 rounded-xl text-[#DC2626] border border-[#B91C1C]/15">
                <Laptop className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-white text-xs uppercase tracking-wider block">PC Companion Desktop App</span>
                <span className="text-[9px] text-[#DC2626] font-bold uppercase tracking-wider">Windows / Mac / Linux</span>
              </div>
            </div>
            <p className="text-[11px] text-white/40 leading-relaxed">
              One-click executable bash/bat mappers. Automatically binds the smartphone buttons (A, B, X, D-pad) to actual keyboard keys!
            </p>
          </div>

          <div className="space-y-3">
            <button
              id="download-pc-app-btn"
              onClick={downloadPCAppZip}
              disabled={pcLoading}
              className="w-full py-3 bg-[#B91C1C] hover:bg-red-700 disabled:opacity-50 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-md"
            >
              {pcLoading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : pcDone ? (
                <>
                  <CheckCircle className="w-4 h-4 text-emerald-400" /> PC Client Downloaded!
                </>
              ) : (
                <>
                  <FolderArchive className="w-4 h-4" /> Download PC Client (.zip)
                </>
              )}
            </button>

            <button
              onClick={() => setShowPCGuide(!showPCGuide)}
              className="w-full py-2 bg-transparent hover:bg-white/5 border border-[#3A2220] text-white/60 hover:text-white text-[9px] uppercase font-black tracking-widest rounded-xl transition-all flex items-center justify-center gap-1"
            >
              <span>{showPCGuide ? "Hide Setup Steps" : "Show Setup Steps"}</span>
              {showPCGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Guides */}
      <AnimatePresence>
        {showAndroidGuide && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-[#1C1110] border border-[#3A2220] rounded-2xl p-5 space-y-4 text-xs text-white/80 leading-relaxed">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider text-[#DC2626] flex items-center gap-2">
                <Smartphone className="w-4 h-4" /> How to install on your Phone
              </h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-[#DC2626] font-mono text-sm">01</span>
                  <div>
                    <span className="font-bold text-white block">Method A: Instant Browser PWA Install (Highly Recommended)</span>
                    <p className="text-[11px] text-white/50 mt-1">
                      Open this URL directly in Chrome (Android) or Safari (iPhone/iPad). Click the browser menu button and choose <strong className="text-[#DC2626]">Add to Home Screen</strong>. It installs the controller cleanly on your home screen instantly!
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-[#DC2626] font-mono text-sm">02</span>
                  <div>
                    <span className="font-bold text-white block">Method B: Instant APK Generator (Direct APK Install)</span>
                    <p className="text-[11px] text-white/50 mt-1">
                      Go to <a href="https://www.webintoapp.com" target="_blank" rel="noopener noreferrer" className="text-red-400 hover:underline inline-flex items-center gap-0.5">webintoapp.com <ExternalLink className="w-2.5 h-2.5" /></a>. Enter this web URL, choose <strong className="text-white">Landscape orientation</strong>, set the App Name to "Pro Gamepad", and click build to download your direct installable Android <strong className="text-[#DC2626]">.apk</strong> file.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-[#DC2626] font-mono text-sm">03</span>
                  <div>
                    <span className="font-bold text-white block">Method C: Developer Build (Capacitor)</span>
                    <p className="text-[11px] text-white/50 mt-1">
                      Extract the downloaded <strong className="text-white">Android_Gamepad_App.zip</strong>. Run <code className="bg-[#2E1614] text-[#FFA8A8] px-1.5 py-0.5 rounded font-mono">npx cap init</code> and import the provided <strong className="text-white">AndroidManifest.xml</strong> and <strong className="text-white">capacitor.config.json</strong> to compile as a native app in Android Studio.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {showHTMLGuide && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-[#1C1110] border border-[#3A2220] rounded-2xl p-5 space-y-4 text-xs text-white/80 leading-relaxed">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <Layers className="w-4 h-4" /> How to use the Standalone HTML Gamepad
              </h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-emerald-400 font-mono text-sm">01</span>
                  <div>
                    <span className="font-bold text-white block">Save the .html file</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Click <strong className="text-white">Download HTML Gamepad</strong> to download the <code className="bg-[#102A1E] text-emerald-300 px-1.5 py-0.5 rounded font-mono">Pro_Gamepad_Controller.html</code> file directly.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-emerald-400 font-mono text-sm">02</span>
                  <div>
                    <span className="font-bold text-white block">Open on your Phone</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Send this single file to your mobile phone (via Email, WhatsApp, Cable, or Bluetooth) and tap it to open in Chrome or Safari. Since it is standard static HTML, it loads instantly without any app installation!
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-emerald-400 font-mono text-sm">03</span>
                  <div>
                    <span className="font-bold text-white block">Connect & Play</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Type the 6-Digit Room Code shown on your PC screen, click <strong className="text-emerald-400">Link Controller</strong>, and tilt your screen sideways. It links with your PC receiver over high-speed remote WebSockets instantly!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {showHtmlPcGuide && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-[#1C1110] border border-[#3A2220] rounded-2xl p-5 space-y-4 text-xs text-white/80 leading-relaxed">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <Laptop className="w-4 h-4" /> How to use the Standalone HTML PC Receiver
              </h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-emerald-400 font-mono text-sm">01</span>
                  <div>
                    <span className="font-bold text-white block">Download the HTML file</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Click <strong className="text-white">Download HTML Receiver</strong> to save the <code className="bg-[#102A1E] text-emerald-300 px-1.5 py-0.5 rounded font-mono">Pro_Gamepad_Receiver.html</code> file on your PC.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-emerald-400 font-mono text-sm">02</span>
                  <div>
                    <span className="font-bold text-white block">Launch in browser</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Double-click the <code className="bg-[#102A1E] text-emerald-300 px-1.5 py-0.5 rounded font-mono">.html</code> file to open it. It runs instantly on Google Chrome, Edge, Safari, or Firefox without any installation!
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-emerald-400 font-mono text-sm">03</span>
                  <div>
                    <span className="font-bold text-white block">Link & View Inputs</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Enter the 6-Digit Room Code shown on your mobile screen and click <strong className="text-emerald-400">Link Dashboard</strong>. Button presses and joystick movements will reflect in real-time instantly!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {showPCGuide && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-[#1C1110] border border-[#3A2220] rounded-2xl p-5 space-y-4 text-xs text-white/80 leading-relaxed">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider text-[#DC2626] flex items-center gap-2">
                <Laptop className="w-4 h-4" /> How to install & run on PC
              </h4>
              <div className="space-y-3">
                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-[#DC2626] font-mono text-sm">01</span>
                  <div>
                    <span className="font-bold text-white block">Extract files</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Extract the <strong className="text-white">PC_Gamepad_Receiver.zip</strong> folder to any place on your PC (e.g., Desktop or Documents folder).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-[#DC2626] font-mono text-sm">02</span>
                  <div>
                    <span className="font-bold text-white block">Install & run the Companion app</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Double-click <strong className="text-white">run_windows.bat</strong> (Windows) or execute <strong className="text-white">run_mac_linux.sh</strong> in your terminal (Mac/Linux). It automatically checks for Python, downloads the keyboard mapper dependencies, and starts up immediately.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-black/30 p-3 rounded-xl border border-white/5">
                  <span className="font-bold text-[#DC2626] font-mono text-sm">03</span>
                  <div>
                    <span className="font-bold text-white block">Enter your Code</span>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Type the 6-Digit Room Code shown on your PC screen into the receiver console window. Your PC is now linked and ready to receive inputs from your phone!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2.5 text-[10px] text-white/35 font-semibold bg-black/25 p-3 rounded-xl border border-white/5 leading-snug">
        <Shield className="w-4 h-4 text-[#DC2626] shrink-0 animate-pulse" />
        <span>Packages contain premium configuration templates, verified batch runners, and lightweight open-source mappers with zero adware.</span>
      </div>
    </div>
  );
}
