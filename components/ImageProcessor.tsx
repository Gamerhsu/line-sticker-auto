
import React, { useState, useRef, useEffect } from 'react';
import { Upload, Settings2, Scissors, Loader2, Grid3X3, Wand2 } from 'lucide-react';
import { SlicedSticker, ProcessingSettings, GridLayout, SliceSettings, CropRect } from '../types';
import { loadImage, sliceImageGrid, processStickerImage } from '../services/imageProcessing';

interface ImageProcessorProps {
  gridSize: GridLayout;
  onProcessingComplete: (stickers: SlicedSticker[]) => void;
  stickers: SlicedSticker[];
}

const ImageProcessor: React.FC<ImageProcessorProps> = ({ gridSize, onProcessingComplete, stickers }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [originalImageObj, setOriginalImageObj] = useState<HTMLImageElement | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  
  // Settings
  const [processSettings, setProcessSettings] = useState<ProcessingSettings>({
    targetColor: '#00FF00',
    tolerance: 30,
    smoothness: 10,
    zoom: 1.0,
    removeSpill: true,
  });

  const [sliceSettings, setSliceSettings] = useState<SliceSettings>({
    inset: 0,
  });
  const [offsets, setOffsets] = useState({ x: 0, y: 0 });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-reprocess when settings change (Debounced)
  useEffect(() => {
    if (!originalImageObj) return;

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = setTimeout(() => {
      runFullPipeline();
    }, 600); // 600ms debounce

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [processSettings, sliceSettings, offsets]); // Re-run when either slice or process settings change

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsProcessing(true);
      
      try {
        const img = await loadImage(file);
        setOriginalImageObj(img);
        setOriginalImageUrl(img.src);
        await runFullPipeline(img);
        
      } catch (error) {
        console.error("Error loading image:", error);
        alert("Failed to load image.");
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const runFullPipeline = async (imgOverride?: HTMLImageElement) => {
    const img = imgOverride || originalImageObj;
    if (!img) return;

    setIsProcessing(true);
    try {
        // Use dynamic props
        const rows = gridSize.rows;
        const cols = gridSize.cols;
        
        // Generate Rects
        const rects: CropRect[] = [];
        const cellW = img.width / cols;
        const cellH = img.height / rows;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                rects.push({
                    id: `sticker-${r}-${c}`,
                    index: r * cols + c,
                    x: (c * cellW) + offsets.x + sliceSettings.inset,
                    y: (r * cellH) + offsets.y + sliceSettings.inset,
                    width: cellW - (sliceSettings.inset * 2),
                    height: cellH - (sliceSettings.inset * 2),
                });
            }
        }

        // 1. Slice
        const rawStickers = await sliceImageGrid(img, rects);
        
        // 2. Process (Remove BG)
        const processed = await Promise.all(rawStickers.map(async (s) => {
           const processedUrl = await processStickerImage(s, processSettings);
           return { ...s, processedUrl };
        }));

        onProcessingComplete(processed);
    } catch (e) {
        console.error(e);
    } finally {
        setIsProcessing(false);
    }
  };

  // Render Grid Overlay Helper
  const renderGridOverlay = () => {
    if (!originalImageObj) return null;
    
    // We display the image at 100% of container width usually. 
    // To make the grid lines match visual percentage:
    const rows = gridSize.rows;
    const cols = gridSize.cols;
    const cellPctW = 100 / cols;
    const cellPctH = 100 / rows;

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
             <div 
                className="relative w-full h-full"
                style={{
                    transform: `translate(${offsets.x}px, ${offsets.y}px)`
                }}
             >
                {Array.from({ length: rows * cols }).map((_, i) => {
                    const r = Math.floor(i / cols);
                    const c = i % cols;
                    return (
                        <div
                            key={i}
                            className="absolute border-2 border-red-500/70"
                            style={{
                                left: `${c * cellPctW}%`,
                                top: `${r * cellPctH}%`,
                                width: `${cellPctW}%`,
                                height: `${cellPctH}%`,
                                // Apply Inset visual
                                boxSizing: 'border-box',
                                clipPath: `inset(${sliceSettings.inset}px)` 
                            }}
                        >
                             <div 
                                className="w-full h-full border border-dashed border-white/50"
                                style={{ margin: `${sliceSettings.inset}px` }} // Visual representation of inset
                             />
                        </div>
                    );
                })}
             </div>
        </div>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-6">
       <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Scissors className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-800">2. 智能去背與切圖 (Smart Slicing)</h2>
        </div>
        {originalImageUrl && (
             <button 
                onClick={() => {
                    setOriginalImageObj(null);
                    setOriginalImageUrl(null);
                    onProcessingComplete([]);
                }}
                className="text-sm text-red-500 hover:text-red-700 font-medium"
             >
                Reset Image
             </button>
        )}
      </div>

      <div className="p-6">
        {!originalImageUrl ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 rounded-2xl h-64 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition group"
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/png, image/jpeg"
              onChange={handleFileChange}
            />
            <div className="p-4 rounded-full bg-slate-100 group-hover:bg-indigo-200 transition mb-4">
              <Upload className="w-8 h-8 text-slate-500 group-hover:text-indigo-600" />
            </div>
            <p className="text-slate-600 font-medium">點擊上傳 AI 生成的網格原圖</p>
            <p className="text-sm text-slate-400 mt-2">支援 PNG, JPG</p>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            
            {/* Top Section: Grid Calibration */}
            <div className="grid md:grid-cols-3 gap-6">
                {/* Image View with Grid Overlay */}
                <div className="md:col-span-2 bg-slate-100 rounded-lg border border-slate-200 p-2 flex items-center justify-center relative overflow-hidden min-h-[300px]">
                    <div className="relative inline-block max-w-full max-h-[500px]">
                        <img 
                            src={originalImageUrl} 
                            alt="Original" 
                            className="max-w-full max-h-[500px] object-contain block" 
                        />
                        {/* Overlay */}
                        {renderGridOverlay()}
                    </div>
                </div>

                {/* Slice Controls */}
                <div className="space-y-6">
                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-100">
                        <Grid3X3 className="w-4 h-4 text-indigo-600" />
                        <h3 className="font-semibold text-slate-800">網格校正 (Grid Alignment)</h3>
                    </div>
                    
                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-xs font-bold text-slate-500">內縮範圍 (Inset/Gap)</label>
                            <span className="text-xs text-indigo-600 font-mono">{sliceSettings.inset}px</span>
                        </div>
                        <input 
                            type="range" min="0" max="50"
                            value={sliceSettings.inset}
                            onChange={(e) => setSliceSettings({...sliceSettings, inset: parseInt(e.target.value)})}
                            className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                        <p className="text-xs text-slate-400 mt-1">若紅色框框切到鄰居，請調大此數值</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <div className="flex justify-between mb-1">
                                <label className="text-xs font-bold text-slate-500">水平位移 (X)</label>
                                <span className="text-xs text-slate-600">{offsets.x}</span>
                            </div>
                            <input 
                                type="range" min="-50" max="50"
                                value={offsets.x}
                                onChange={(e) => setOffsets({...offsets, x: parseInt(e.target.value)})}
                                className="w-full accent-slate-500 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                        <div>
                            <div className="flex justify-between mb-1">
                                <label className="text-xs font-bold text-slate-500">垂直位移 (Y)</label>
                                <span className="text-xs text-slate-600">{offsets.y}</span>
                            </div>
                            <input 
                                type="range" min="-50" max="50"
                                value={offsets.y}
                                onChange={(e) => setOffsets({...offsets, y: parseInt(e.target.value)})}
                                className="w-full accent-slate-500 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                    </div>

                     <div className="flex items-center gap-2 text-xs text-indigo-600 bg-indigo-50 p-2 rounded mt-2">
                         <Grid3X3 className="w-3 h-3" />
                         <span>請調整紅框，使其完美包覆每個貼圖角色</span>
                     </div>
                </div>
            </div>

            {/* Bottom Section: Background Removal & Preview */}
            <div className="border-t border-slate-200 my-2"></div>

            <div className="grid md:grid-cols-3 gap-8">
                {/* BG Removal Controls */}
                <div className="space-y-6 md:col-span-1 border-r border-slate-100 pr-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Settings2 className="w-4 h-4 text-slate-500" />
                        <h3 className="font-semibold text-slate-800">去背參數 (BG Removal)</h3>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">背景顏色 (Target)</label>
                        <div className="flex items-center gap-3">
                            <input 
                                type="color" 
                                value={processSettings.targetColor}
                                onChange={(e) => setProcessSettings({...processSettings, targetColor: e.target.value})}
                                className="h-10 w-10 rounded cursor-pointer border-0 p-0 shadow-sm"
                            />
                            <span className="text-sm text-slate-600 font-mono">{processSettings.targetColor}</span>
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="block text-xs font-bold text-slate-500 uppercase">容許度 (Tolerance)</label>
                            <span className="text-xs text-indigo-600 font-bold">{processSettings.tolerance}%</span>
                        </div>
                        <input 
                            type="range" min="1" max="50" 
                            value={processSettings.tolerance}
                            onChange={(e) => setProcessSettings({...processSettings, tolerance: parseInt(e.target.value)})}
                            className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="block text-xs font-bold text-slate-500 uppercase">邊緣柔化 (Smooth)</label>
                            <span className="text-xs text-indigo-600 font-bold">{processSettings.smoothness}%</span>
                        </div>
                        <input 
                            type="range" min="0" max="30" 
                            value={processSettings.smoothness}
                            onChange={(e) => setProcessSettings({...processSettings, smoothness: parseInt(e.target.value)})}
                            className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="block text-xs font-bold text-slate-500 uppercase">邊緣裁切 (Zoom)</label>
                            <span className="text-xs text-indigo-600 font-bold">{processSettings.zoom}x</span>
                        </div>
                        <input 
                            type="range" min="1" max="1.5" step="0.01"
                            value={processSettings.zoom}
                            onChange={(e) => setProcessSettings({...processSettings, zoom: parseFloat(e.target.value)})}
                            className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 mt-2">
                        <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                           <Wand2 className="w-3 h-3" /> 去除綠邊 (Despill)
                        </label>
                        <div 
                            onClick={() => setProcessSettings({...processSettings, removeSpill: !processSettings.removeSpill})}
                            className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer ${processSettings.removeSpill ? 'bg-indigo-600' : 'bg-slate-300'}`}
                        >
                            <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${processSettings.removeSpill ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                    </div>
                </div>

                {/* Final Preview Area */}
                <div className="md:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                             <h3 className="font-semibold text-slate-800">單圖預覽 (Sticker Preview)</h3>
                             {isProcessing && <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />}
                        </div>
                        <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">
                            {stickers.length} Stickers
                        </span>
                    </div>
                    
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 max-h-[400px] overflow-y-auto p-2 bg-slate-100 rounded-lg border border-slate-200">
                        {stickers.map((sticker) => (
                            <div key={sticker.id} className="aspect-square bg-[url('https://www.transparenttextures.com/patterns/white-diamond.png')] bg-white rounded-md border border-slate-200 overflow-hidden relative group">
                                {sticker.processedUrl ? (
                                    <img src={sticker.processedUrl} alt="Sticker" className="w-full h-full object-contain p-1" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-slate-200 text-xs">...</div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageProcessor;
