import React, { useState, useRef, useEffect } from "react";
import { GamepadLayout, LayoutElement, ElementType } from "../types";
import { ArrowLeft, Save, Plus, Trash2, Sliders, Type, Palette, Move } from "lucide-react";
import { motion } from "motion/react";

interface LayoutEditorProps {
  layout: GamepadLayout;
  onSave: (layout: GamepadLayout) => void;
  onClose: () => void;
}

const PRESET_COLORS = [
  "#dc2626", // Red
  "#3b82f6", // Blue
  "#10b981", // Green
  "#fbbf24", // Yellow
  "#a855f7", // Purple
  "#ec4899", // Pink
  "#1f2937", // Charcoal
];

const PRESET_LABELS_FOR_TYPE = {
  button: ["A", "B", "X", "Y", "LB", "RB", "START", "BACK", "HOME"],
  stick: ["Left stick", "Right stick"],
  dpad: ["D-Pad"],
  trigger: ["LT", "RT"],
  bumper: ["LB", "RB"],
};

export default function LayoutEditor({ layout, onSave, onClose }: LayoutEditorProps) {
  const [name, setName] = useState(layout.name);
  const [elements, setElements] = useState<LayoutElement[]>([...layout.elements]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  // Add Element Helper
  const addElement = (type: ElementType) => {
    const id = `${type}_${Date.now()}`;
    const defaultLabels = PRESET_LABELS_FOR_TYPE[type] || ["BTN"];
    const label = defaultLabels[0];

    const newElement: LayoutElement = {
      id,
      type,
      label,
      x: 50, // center
      y: 50,
      color: type === "stick" ? "#3b82f6" : type === "dpad" ? undefined : "#dc2626",
      size: 1.0,
    };

    setElements([...elements, newElement]);
    setSelectedElementId(id);
  };

  // Remove Selected Element
  const removeSelectedElement = () => {
    if (!selectedElementId) return;
    setElements(elements.filter((el) => el.id !== selectedElementId));
    setSelectedElementId(null);
  };

  // Handle Dragging
  const handleDragStart = (id: string, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    setActiveDragId(id);
    setSelectedElementId(id);
  };

  const handlePointerMove = (e: any) => {
    if (!activeDragId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    // Convert pixel to percentage (0 - 100)
    let px = ((clientX - rect.left) / rect.width) * 100;
    let py = ((clientY - rect.top) / rect.height) * 100;

    // Bound checking
    px = Math.max(5, Math.min(95, px));
    py = Math.max(8, Math.min(92, py));

    setElements(
      elements.map((el) => {
        if (el.id === activeDragId) {
          return { ...el, x: parseFloat(px.toFixed(1)), y: parseFloat(py.toFixed(1)) };
        }
        return el;
      })
    );
  };

  const handleDragEnd = () => {
    setActiveDragId(null);
  };

  useEffect(() => {
    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("mouseup", handleDragEnd);
    window.addEventListener("touchmove", handlePointerMove, { passive: false });
    window.addEventListener("touchend", handleDragEnd);

    return () => {
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mouseup", handleDragEnd);
      window.removeEventListener("touchmove", handlePointerMove);
      window.removeEventListener("touchend", handleDragEnd);
    };
  }, [activeDragId, elements]);

  // Handle saving
  const handleSave = () => {
    onSave({
      ...layout,
      name: name || "Custom Layout",
      elements,
      isCustom: true,
    });
  };

  const selectedElement = elements.find((el) => el.id === selectedElementId);

  return (
    <div className="fixed inset-0 bg-[#0E0909] text-white z-50 flex flex-col md:flex-row h-full overflow-hidden select-none">
      {/* Sidebar Tooling Panel - Left */}
      <div className="w-full md:w-80 bg-[#211615] border-b md:border-b-0 md:border-r border-[#3A2220] p-5 flex flex-col h-1/2 md:h-full justify-between shrink-0 overflow-y-auto">
        <div className="space-y-6 text-left">
          <div className="flex items-center gap-3">
            <button
              id="editor-close-button"
              onClick={onClose}
              className="p-1.5 hover:bg-white/5 rounded-xl cursor-pointer text-white/80"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="font-black text-white text-xs uppercase tracking-widest">Layout Editor</h2>
          </div>

          {/* Layout Title Info */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#DC2626] uppercase tracking-wider">Layout Name</label>
            <input
              id="layout-name-editor-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Custom Layout"
              className="w-full px-3 py-2 bg-[#130D0D] border border-[#3A2220] rounded-xl text-xs text-white focus:outline-none focus:border-[#DC2626]"
            />
          </div>

          {/* Add elements buttons */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#DC2626] uppercase tracking-wider block">Add Gamepad Elements</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="add-btn-element"
                onClick={() => addElement("button")}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-[#130D0D] hover:bg-white/5 text-xs font-bold rounded-xl border border-[#3A2220] transition-colors cursor-pointer text-white"
              >
                <Plus className="w-3.5 h-3.5 text-[#DC2626]" /> Button
              </button>
              <button
                id="add-stick-element"
                onClick={() => addElement("stick")}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-[#130D0D] hover:bg-white/5 text-xs font-bold rounded-xl border border-[#3A2220] transition-colors cursor-pointer text-white"
              >
                <Plus className="w-3.5 h-3.5 text-[#DC2626]" /> Joystick
              </button>
              <button
                id="add-dpad-element"
                onClick={() => addElement("dpad")}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-[#130D0D] hover:bg-white/5 text-xs font-bold rounded-xl border border-[#3A2220] transition-colors cursor-pointer text-white"
              >
                <Plus className="w-3.5 h-3.5 text-[#DC2626]" /> D-Pad
              </button>
              <button
                id="add-trigger-element"
                onClick={() => addElement("trigger")}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-[#130D0D] hover:bg-white/5 text-xs font-bold rounded-xl border border-[#3A2220] transition-colors cursor-pointer text-white"
              >
                <Plus className="w-3.5 h-3.5 text-[#DC2626]" /> Trigger
              </button>
            </div>
          </div>

          {/* Element Customization Context */}
          {selectedElement ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-[#130D0D] rounded-2xl border border-[#3A2220] space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-white/50 uppercase">Selected Element</span>
                <button
                  id="delete-selected-element-btn"
                  onClick={removeSelectedElement}
                  className="p-1 hover:bg-red-500/10 rounded-xl text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Label Selection */}
              {selectedElement.type !== "dpad" && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-white/50 uppercase flex items-center gap-1">
                    <Type className="w-3 h-3 text-[#DC2626]" /> Mapping label
                  </span>
                  <select
                    id="editor-element-label-select"
                    value={selectedElement.label}
                    onChange={(e) =>
                      setElements(
                        elements.map((el) => (el.id === selectedElement.id ? { ...el, label: e.target.value } : el))
                      )
                    }
                    className="w-full px-2.5 py-1.5 bg-[#211615] border border-[#3A2220] rounded-xl text-xs font-medium focus:outline-none focus:border-[#DC2626] text-white"
                  >
                    {(PRESET_LABELS_FOR_TYPE[selectedElement.type] || []).map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Colors Customization */}
              {selectedElement.type !== "dpad" && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-white/50 uppercase flex items-center gap-1">
                    <Palette className="w-3 h-3 text-[#DC2626]" /> Button color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_COLORS.map((col) => (
                      <button
                        key={col}
                        onClick={() =>
                          setElements(
                            elements.map((el) => (el.id === selectedElement.id ? { ...el, color: col } : el))
                          )
                        }
                        style={{ backgroundColor: col }}
                        className={`w-6 h-6 rounded-full border cursor-pointer transition-all ${
                          selectedElement.color === col ? "border-white scale-110" : "border-transparent"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Scale/Size Customization */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-white/50 uppercase flex items-center gap-1">
                  <Sliders className="w-3 h-3 text-[#DC2626]" /> Resize multiplier
                </span>
                <input
                  id="editor-size-slider"
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={selectedElement.size || 1.0}
                  onChange={(e) =>
                    setElements(
                      elements.map((el) =>
                        el.id === selectedElement.id ? { ...el, size: parseFloat(e.target.value) } : el
                      )
                    )
                  }
                  className="w-full accent-[#DC2626] h-1 bg-white/10 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-white/40 font-mono">
                  <span>0.5x</span>
                  <span>{(selectedElement.size || 1.0).toFixed(1)}x</span>
                  <span>2.0x</span>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="p-4 bg-[#130D0D] border border-[#3A2220] rounded-2xl text-center text-xs text-white/30">
              Select or drag an element in the canvas to customize its options
            </div>
          )}
        </div>

        {/* Save button footer */}
        <button
          id="editor-save-layout-button"
          onClick={handleSave}
          className="w-full py-3 bg-[#B91C1C] hover:bg-red-700 text-white font-black text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-red-950/20 mt-4 border border-[#B91C1C]/10 active:scale-98"
        >
          <Save className="w-4 h-4" /> Save Layout
        </button>
      </div>

      {/* Editor Placement Stage Canvas Area - Right */}
      <div className="flex-1 h-1/2 md:h-full relative bg-[#0E0909] overflow-hidden" ref={canvasRef}>
        {/* Helper overlay */}
        <div className="absolute top-4 left-4 bg-[#211615] px-3 py-1.5 rounded-xl border border-[#3A2220] text-[10px] text-white/60 pointer-events-none flex items-center gap-1.5 z-10">
          <Move className="w-3 h-3 text-[#DC2626]" /> Hold & drag buttons to arrange, click to select
        </div>

        {/* Ambient grids */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808006_1px,transparent_1px),linear-gradient(to_bottom,#80808006_1px,transparent_1px)] bg-[size:16px_16px]"></div>

        {elements.map((el) => {
          const isSelected = el.id === selectedElementId;
          const size = el.size ? el.size * (el.type === "stick" ? 76 : el.type === "dpad" ? 90 : el.type === "trigger" ? 48 : 48) : (el.type === "stick" ? 76 : el.type === "dpad" ? 90 : 48);

          return (
            <div
              key={el.id}
              onTouchStart={(e) => handleDragStart(el.id, e)}
              onMouseDown={(e) => handleDragStart(el.id, e)}
              style={{
                left: `${el.x}%`,
                top: `${el.y}%`,
                width: `${size}px`,
                height: el.type === "trigger" && layout.id === "racing_1" ? "112px" : `${size}px`,
                marginLeft: `-${size / 2}px`,
                marginTop: el.type === "trigger" && layout.id === "racing_1" ? "-56px" : `-${size / 2}px`,
                backgroundColor: el.type === "dpad" ? undefined : el.color || "#e11d48",
                borderColor: isSelected ? "#DC2626" : "rgba(255, 255, 255, 0.1)",
              }}
              className={`absolute rounded-full select-none cursor-move flex items-center justify-center font-bold text-white text-xs shadow-md border-2 ${
                isSelected ? "shadow-white/20 animate-pulseScale" : ""
              }`}
            >
              {el.type === "stick" ? (
                <div className="relative w-full h-full rounded-full flex items-center justify-center border border-white/5 bg-black/30">
                  <div className="w-6 h-6 rounded-full bg-[#B91C1C] border border-[#B91C1C]/20 shadow-[0_0_8px_rgba(220,38,38,0.4)]"></div>
                  <span className="absolute -bottom-5 text-[9px] text-white/50">{el.label}</span>
                </div>
              ) : el.type === "dpad" ? (
                <div className="relative w-full h-full rounded-full bg-[#130D0D] border-2 border-[#3A2220]">
                  <div className="absolute top-[35%] bottom-[35%] left-1 right-1 bg-neutral-900 rounded-sm" />
                  <div className="absolute left-[35%] right-[35%] top-1 bottom-1 bg-neutral-900 rounded-sm" />
                  <span className="absolute inset-0 flex items-center justify-center text-[9px] text-white/40 font-bold font-mono">D_PAD</span>
                </div>
              ) : el.type === "trigger" ? (
                <div className="flex items-center justify-center text-center">
                  {el.label}
                </div>
              ) : (
                el.label
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
