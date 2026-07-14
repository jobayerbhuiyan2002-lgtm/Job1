import React, { useState } from "react";
import { Star, ShieldCheck, Zap, Sliders, Smartphone, Check, Lock } from "lucide-react";
import { motion } from "motion/react";

interface UpgradeTabProps {
  isPro: boolean;
  onUpgradeSuccess: () => void;
}

export default function UpgradeTab({ isPro, onUpgradeSuccess }: UpgradeTabProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleMockPurchase = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      onUpgradeSuccess();
    }, 1500);
  };

  const features = [
    {
      icon: Zap,
      title: "Unlimited Playtime",
      desc: "Remove the 70 minutes limit. Play for hours non-stop.",
    },
    {
      icon: Sliders,
      title: "Gyroscope & Tilt Steering",
      desc: "Use your phone's real accelerometer to steer like a physical wheel.",
    },
    {
      icon: Smartphone,
      title: "Unlimited Custom Layouts",
      desc: "Build, customize, and save as many controller layouts as you want.",
    },
    {
      icon: ShieldCheck,
      title: "Zero Delay Connection",
      desc: "Priority WebSocket connection for near-zero milliseconds input lag.",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8 bg-[#0E0909] text-white flex flex-col items-center">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md text-center"
      >
        <div className="inline-flex p-3 bg-[#B91C1C]/15 rounded-xl border border-[#B91C1C]/25 mb-4 shadow-[0_0_12px_rgba(220,38,38,0.2)]">
          <Star className="w-8 h-8 text-[#DC2626] fill-[#DC2626] animate-pulse" />
        </div>
        <h2 className="text-xl font-black uppercase tracking-wider text-white mb-2">
          Upgrade to Premium
        </h2>
        <p className="text-xs text-white/40 mb-6">
          Unlock the full power of Remote Gamepad for unlimited gaming.
        </p>
      </motion.div>

      {/* Features Grid */}
      <div className="w-full max-w-md space-y-4 mb-8">
        {features.map((item, idx) => {
          const IconComp = item.icon;
          return (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              key={item.title}
              className="flex items-start gap-4 p-4 bg-[#211615] rounded-2xl border border-[#3A2220] hover:border-[#B91C1C]/30 transition-all shadow-md"
            >
              <div className="p-2.5 bg-[#B91C1C]/15 rounded-xl text-[#DC2626] border border-[#B91C1C]/10">
                <IconComp className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h4 className="font-bold text-white text-sm">{item.title}</h4>
                <p className="text-xs text-white/40 mt-0.5">{item.desc}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Subscription Card */}
      <div className="w-full max-w-md bg-gradient-to-b from-[#211615] to-[#130D0D] p-6 rounded-2xl border border-[#3A2220] text-center relative overflow-hidden shadow-2xl mb-8">
        {isPro && (
          <div className="absolute top-0 right-0 bg-[#B91C1C] text-white text-[10px] uppercase font-black tracking-widest px-3 py-1 rounded-bl-lg shadow-md">
            Active
          </div>
        )}

        <h3 className="text-xs font-black text-white mb-1 uppercase tracking-widest">Lifetime Master Pass</h3>
        <p className="text-[11px] text-white/40 mb-4">One-time payment, lifetime unlimited access</p>

        <div className="flex items-baseline justify-center gap-1 mb-6">
          <span className="text-4xl font-black text-white">$4.99</span>
          <span className="text-xs text-white/40 font-medium">/ forever</span>
        </div>

        {success ? (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-3 bg-green-900/20 border border-green-500/30 rounded-xl text-green-400 font-semibold flex items-center justify-center gap-2 text-xs"
          >
            <Check className="w-5 h-5" /> Successfully Upgraded to Pro!
          </motion.div>
        ) : isPro ? (
          <div className="p-3 bg-[#B91C1C]/10 border border-[#B91C1C]/25 rounded-xl text-[#DC2626] font-semibold flex items-center justify-center gap-2 text-xs">
            <Check className="w-5 h-5" /> You already have Pro Access!
          </div>
        ) : (
          <button
            id="upgrade-purchase-button"
            onClick={handleMockPurchase}
            disabled={loading}
            className="w-full bg-[#B91C1C] hover:bg-red-700 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest py-3 px-6 rounded-xl shadow-lg shadow-red-950/20 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer border border-[#B91C1C]/10"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <Lock className="w-4 h-4" /> Activate Pro Now
              </>
            )}
          </button>
        )}

        <p className="text-[10px] text-white/30 mt-4 leading-normal">
          Google Play Billing Demo. Tapping will simulate successful purchase instantly.
        </p>
      </div>
    </div>
  );
}
