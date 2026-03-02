
import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, Settings2, Scissors, Download, 
  Grid3X3, Layers, Star, RefreshCw, CheckCircle,
  Wand2, Move, Image as ImageIcon
} from 'lucide-react';
import { SlicedSticker, ProcessingSettings, SliceSettings, GridLayout, ExportConfig, CropRect } from '../types';
import { loadImage, sliceImageGrid, processStickerImage } from '../services/imageProcessing';
import { generateLineZip } from '../services/zipService';

interface ImageWorkspaceProps {
  initialGridConfig: GridLayout;
  stickers: SlicedSticker[];
  setStickers: React.Dispatch<React.SetStateAction<SlicedSticker[]>>;
}

type ViewMode = 'calibration' | 'preview';

// Define interaction types: Move the whole box, or Resize a specific corner
type InteractionType = 'move' | 'resize-nw' | 'resize-ne' | 'resize-sw' | 'resize-se';

interface DragState {
    index: number;
    type: InteractionType;
    startX: number;
    startY: number;
    initialRect: CropRect; // Snapshot of the rect when drag started
}

const ImageWorkspace: React.FC<ImageWorkspaceProps> = ({ initialGridConfig, stickers, setStickers }) => {
  // --- Local State ---
  const [viewMode, setViewMode] = useState<ViewMode>('calibration');
  const [isProcessing, setIsProcessing] = useState(false);
  const [originalImageObj, setOriginalImageObj] = useState<HTMLImageElement | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  
  // Drag & Drop State
  const [isDragging, setIsDragging] = useState(false);
  
  // Crop Logic State
  const [gridConfig, setGridConfig] = useState<GridLayout>(initialGridConfig);
  const [rects, setRects] = useState<CropRect[]>([]);
  const [sliceSettings, setSliceSettings] = useState<SliceSettings>({ inset: 0 }); 
  
  // Interactive Dragging State
  const [dragState, setDragState] = useState<DragState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Processing Settings
  const [processSettings, setProcessSettings] = useState<ProcessingSettings>({
    targetColor: '#00FF00',
    tolerance: 30,
    smoothness: 10,
    zoom: 1.0,
    removeSpill: true,
  });
  
  // Export State
  const [mainId, setMainId] = useState<string | null>(null);
  const [tabId, setTabId] = useState<string | null>(null);
  const [exportConfig, setExportConfig] = useState({ startNumber: 1, filenamePrefix: 'stickers' });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- Initialization & Updates ---

  useEffect(() => {
    // Only update internal grid config if the numbers actually changed
    if (initialGridConfig.rows !== gridConfig.rows || initialGridConfig.cols !== gridConfig.cols) {
       setGridConfig(initialGridConfig);
       if (originalImageObj) calculateDefaultRects(originalImageObj, initialGridConfig);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialGridConfig]);

  const calculateDefaultRects = (img: HTMLImageElement, config: GridLayout) => {
    const { width, height } = img;
    const { rows, cols } = config;
    const cellW = width / cols;
    const cellH = height / rows;
    
    const newRects: CropRect[] = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            newRects.push({
                id: `rect-${r}-${c}`,
                index: r * cols + c,
                x: c * cellW,
                y: r * cellH,
                width: cellW,
                height: cellH
            });
        }
    }
    setRects(newRects);
    runPipeline(img, newRects);
  };

  useEffect(() => {
    if (!originalImageObj || rects.length === 0) return;
    
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      runPipeline(originalImageObj, rects);
    }, 600);

    return () => { if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [processSettings, sliceSettings]); 

  // --- Handlers ---

  const processUploadedFile = async (file: File) => {
      // Basic validation
      if (!file.type.startsWith('image/')) {
          alert('請上傳圖片檔案 (PNG, JPG)');
          return;
      }

      setIsProcessing(true);
      try {
        const img = await loadImage(file);
        setOriginalImageObj(img);
        setOriginalImageUrl(img.src);
        setViewMode('calibration');
        calculateDefaultRects(img, gridConfig);
      } catch (err) {
        console.error(err);
        alert('無法讀取圖片');
      } finally {
        setIsProcessing(false);
      }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processUploadedFile(e.target.files[0]);
    }
  };

  // Drag and Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          await processUploadedFile(e.dataTransfer.files[0]);
      }
  };

  const runPipeline = async (imgOverride: HTMLImageElement, rectsOverride: CropRect[]) => {
    const img = imgOverride;
    if (!img) return;

    setIsProcessing(true);
    try {
        const effectiveRects = rectsOverride.map(r => ({
            ...r,
            x: r.x + sliceSettings.inset,
            y: r.y + sliceSettings.inset,
            width: r.width - (sliceSettings.inset * 2),
            height: r.height - (sliceSettings.inset * 2)
        }));

        const rawStickers = await sliceImageGrid(img, effectiveRects);
        
        const processed = await Promise.all(rawStickers.map(async (s) => {
            const existing = stickers.find(old => old.index === s.index);
            const isSelected = existing ? existing.isSelected : true;
            const processedUrl = await processStickerImage(s, processSettings);
            return { ...s, processedUrl, isSelected };
        }));

        setStickers(processed);
    } catch (e) {
        console.error("Pipeline Error", e);
    } finally {
        setIsProcessing(false);
    }
  };

  const handleExport = async () => {
     try {
         const config: ExportConfig = {
             mainId, tabId,
             startNumber: exportConfig.startNumber,
             filenamePrefix: exportConfig.filenamePrefix
         };
         await generateLineZip(stickers, config);
     } catch(e) {
         alert('Export failed');
     }
  };

  // --- Interactive Logic (Move & Resize) ---
  
  const getScale = () => {
      if (!originalImageObj || !containerRef.current) return 1;
      return originalImageObj.naturalWidth / containerRef.current.clientWidth;
  };

  const handleMouseDown = (e: React.MouseEvent, index: number, type: InteractionType) => {
      e.stopPropagation();
      e.preventDefault();
      
      setDragState({
          index,
          type,
          startX: e.clientX,
          startY: e.clientY,
          initialRect: { ...rects[index] } // Capture snapshot
      });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (!dragState) return;
      
      const scale = getScale(); 
      const deltaX = (e.clientX - dragState.startX) * scale;
      const deltaY = (e.clientY - dragState.startY) * scale;

      const updatedRects = [...rects];
      const targetRect = updatedRects[dragState.index];
      const initial = dragState.initialRect;

      // Logic branch based on interaction type
      if (dragState.type === 'move') {
          targetRect.x = initial.x + deltaX;
          targetRect.y = initial.y + deltaY;
      } else {
          // Resizing Logic
          // Min size constraint
          const minSize = 20 * scale; 

          if (dragState.type === 'resize-se') {
              // Bottom-Right
              targetRect.width = Math.max(minSize, initial.width + deltaX);
              targetRect.height = Math.max(minSize, initial.height + deltaY);
          } 
          else if (dragState.type === 'resize-sw') {
              // Bottom-Left (Move X, Change Width)
              const newWidth = Math.max(minSize, initial.width - deltaX);
              targetRect.x = initial.x + (initial.width - newWidth); // Adjust X to anchor right side
              targetRect.width = newWidth;
              targetRect.height = Math.max(minSize, initial.height + deltaY);
          }
          else if (dragState.type === 'resize-ne') {
              // Top-Right (Move Y, Change Height)
              const newHeight = Math.max(minSize, initial.height - deltaY);
              targetRect.y = initial.y + (initial.height - newHeight); // Adjust Y to anchor bottom side
              targetRect.width = Math.max(minSize, initial.width + deltaX);
              targetRect.height = newHeight;
          }
          else if (dragState.type === 'resize-nw') {
              // Top-Left (Move X & Y, Change W & H)
              const newWidth = Math.max(minSize, initial.width - deltaX);
              const newHeight = Math.max(minSize, initial.height - deltaY);
              
              targetRect.x = initial.x + (initial.width - newWidth);
              targetRect.y = initial.y + (initial.height - newHeight);
              targetRect.width = newWidth;
              targetRect.height = newHeight;
          }
      }

      setRects(updatedRects);
  };

  const handleMouseUp = () => {
      if (dragState && originalImageObj) {
          // Commit changes -> Re-run pipeline
          runPipeline(originalImageObj, rects);
      }
      setDragState(null);
  };

  const handleResetGrid = () => {
      if(originalImageObj) calculateDefaultRects(originalImageObj, gridConfig);
  };

  // --- Renders ---

  const renderCalibrationOverlay = () => {
    if (!originalImageObj) return null;
    
    const w = originalImageObj.naturalWidth;
    const h = originalImageObj.naturalHeight;

    return (
        <div 
            className="absolute inset-0 z-10"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
        >
            {rects.map((rect, i) => {
                const isDragging = dragState?.index === i;
                
                // Convert to % for CSS positioning
                const left = (rect.x / w) * 100;
                const top = (rect.y / h) * 100;
                const width = (rect.width / w) * 100;
                const height = (rect.height / h) * 100;

                return (
                    <div
                        key={rect.id}
                        onMouseDown={(e) => handleMouseDown(e, i, 'move')}
                        className={`absolute group hover:z-20 ${isDragging ? 'z-30' : 'z-10'}`}
                        style={{
                            left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`,
                            cursor: 'move'
                        }}
                    >
                         {/* Border Box */}
                        <div className={`w-full h-full border-2 transition-colors relative shadow-sm ${isDragging ? 'border-yellow-400 bg-yellow-400/10' : 'border-red-500/60 hover:border-yellow-400'}`}>
                            
                            {/* Inset Visual Guide */}
                            <div 
                                className="absolute inset-0 border border-dashed border-white/50 pointer-events-none"
                                style={{ margin: `${(sliceSettings.inset / w) * 100}% ${(sliceSettings.inset / h) * 100}%` }}
                            />
                            
                            {/* ID Badge */}
                            <div className="absolute top-0 left-0 bg-black/70 text-white text-[9px] px-1 font-mono pointer-events-none">
                                #{String(exportConfig.startNumber + rect.index).padStart(2, '0')}
                            </div>

                            {/* Center Move Icon */}
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                                <Move className="w-6 h-6 text-white drop-shadow-md" />
                            </div>

                            {/* --- Resize Handles (Corners) --- */}
                            {/* Only show on hover or when dragging this specific rect */}
                            <div className={`opacity-0 group-hover:opacity-100 ${isDragging ? 'opacity-100' : ''} transition-opacity`}>
                                {/* Top Left */}
                                <div 
                                    className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border border-slate-600 rounded-full cursor-nw-resize z-40 hover:scale-125 transition-transform"
                                    onMouseDown={(e) => handleMouseDown(e, i, 'resize-nw')}
                                />
                                {/* Top Right */}
                                <div 
                                    className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border border-slate-600 rounded-full cursor-ne-resize z-40 hover:scale-125 transition-transform"
                                    onMouseDown={(e) => handleMouseDown(e, i, 'resize-ne')}
                                />
                                {/* Bottom Left */}
                                <div 
                                    className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border border-slate-600 rounded-full cursor-sw-resize z-40 hover:scale-125 transition-transform"
                                    onMouseDown={(e) => handleMouseDown(e, i, 'resize-sw')}
                                />
                                {/* Bottom Right */}
                                <div 
                                    className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border border-slate-600 rounded-full cursor-se-resize z-40 hover:scale-125 transition-transform"
                                    onMouseDown={(e) => handleMouseDown(e, i, 'resize-se')}
                                />
                            </div>

                        </div>
                    </div>
                );
            })}
        </div>
    );
  };

  if (!originalImageUrl) {
      return (
          <div 
             className={`flex flex-col items-center justify-center min-h-[500px] border-2 border-dashed rounded-xl transition cursor-pointer group relative overflow-hidden ${
                 isDragging 
                 ? 'border-yellow-400 bg-yellow-400/10 scale-[1.02]' 
                 : 'border-slate-700 bg-slate-900/50 hover:bg-slate-900 hover:border-yellow-500/50'
             }`}
             onClick={() => fileInputRef.current?.click()}
             onDragOver={handleDragOver}
             onDragLeave={handleDragLeave}
             onDrop={handleDrop}
          >
              <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none"></div>

              <div className={`p-6 bg-slate-800 rounded-full shadow-[0_0_20px_rgba(0,0,0,0.5)] mb-6 transition duration-300 border border-slate-700 ${isDragging ? 'scale-110 border-yellow-400 text-yellow-400' : 'group-hover:scale-110 group-hover:border-yellow-400'}`}>
                  <Upload className={`w-10 h-10 ${isDragging ? 'text-yellow-400' : 'text-slate-400 group-hover:text-yellow-400'}`} />
              </div>
              <h3 className="text-2xl font-bold text-slate-200 tracking-wider font-mono">
                  {isDragging ? 'DROP IMAGE HERE' : 'UPLOAD GRID IMAGE'}
              </h3>
              <p className="text-slate-500 mt-2 font-mono text-sm">支援格式: PNG / JPG</p>
          </div>
      );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:h-[calc(100vh-140px)] min-h-[600px]">
        {/* === Sidebar (Controls) === */}
        <div className="lg:w-80 w-full flex-shrink-0 flex flex-col gap-4 lg:overflow-y-auto pr-2 custom-scrollbar pb-10 lg:min-h-0">
            
            {/* 1. View Control */}
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg flex-shrink-0">
                <h3 className="text-xs font-bold text-yellow-400 uppercase mb-3 flex items-center gap-2 font-mono tracking-wider">
                    <Layers className="w-4 h-4" /> 檢視模式 (View)
                </h3>
                <div className="flex bg-slate-950 p-1 rounded border border-slate-800">
                    <button 
                        onClick={() => setViewMode('calibration')}
                        className={`flex-1 py-2 px-3 text-xs font-bold rounded transition-all flex items-center justify-center gap-2 ${viewMode === 'calibration' ? 'bg-yellow-400 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.5)]' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <Grid3X3 className="w-3 h-3" /> 校正 (Cut)
                    </button>
                    <button 
                        onClick={() => setViewMode('preview')}
                        className={`flex-1 py-2 px-3 text-xs font-bold rounded transition-all flex items-center justify-center gap-2 ${viewMode === 'preview' ? 'bg-yellow-400 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.5)]' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <CheckCircle className="w-3 h-3" /> 預覽 (View)
                    </button>
                </div>
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full mt-3 py-2 text-xs font-mono text-slate-500 hover:text-yellow-400 border border-dashed border-slate-700 rounded hover:border-yellow-400/50 transition flex items-center justify-center gap-2"
                >
                    <RefreshCw className="w-3 h-3" /> 重新上傳圖片
                </button>
                <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
            </div>

            {/* 2. Grid & Slice Settings */}
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg flex-shrink-0">
                 <h3 className="text-xs font-bold text-yellow-400 uppercase mb-3 flex items-center gap-2 font-mono tracking-wider">
                    <Scissors className="w-4 h-4" /> 裁切設定 (Slice)
                </h3>
                <div className="space-y-4">
                    <div className="bg-slate-950 p-3 rounded border border-slate-800">
                        <p className="text-[10px] text-slate-400 mb-2 font-mono leading-relaxed">
                            <strong className="text-white">自由裁切模式 (Free Transform)：</strong><br/>
                            1. 拖曳 <span className="text-yellow-400">紅框中央</span> 可移動位置。<br/>
                            2. 拖曳 <span className="text-white">白色角落</span> 可調整大小 (Resize)。
                        </p>
                        <button 
                            onClick={handleResetGrid}
                            className="w-full py-1.5 text-[10px] bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-400 border border-slate-700 rounded font-mono transition"
                        >
                            重置網格 (RESET GRID)
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div>
                             <label className="text-[10px] text-slate-500 font-bold uppercase mb-1 block">列數 (Rows)</label>
                             <input type="number" className="w-full bg-slate-950 border border-slate-700 text-slate-300 rounded p-1.5 text-xs focus:border-yellow-400 outline-none font-mono" value={gridConfig.rows} onChange={(e) => setGridConfig({...gridConfig, rows: Number(e.target.value)})} />
                        </div>
                        <div>
                             <label className="text-[10px] text-slate-500 font-bold uppercase mb-1 block">行數 (Cols)</label>
                             <input type="number" className="w-full bg-slate-950 border border-slate-700 text-slate-300 rounded p-1.5 text-xs focus:border-yellow-400 outline-none font-mono" value={gridConfig.cols} onChange={(e) => setGridConfig({...gridConfig, cols: Number(e.target.value)})} />
                        </div>
                    </div>
                    <div>
                        <div className="flex justify-between text-[10px] mb-1 font-mono">
                            <span className="text-slate-400">內縮範圍 (INSET)</span>
                            <span className="text-yellow-400">{sliceSettings.inset}px</span>
                        </div>
                        <input type="range" min="0" max="50" className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-yellow-400" 
                            value={sliceSettings.inset} onChange={(e) => setSliceSettings({...sliceSettings, inset: Number(e.target.value)})} 
                        />
                    </div>
                </div>
            </div>

            {/* 3. Smart BG Removal */}
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg relative overflow-hidden flex-shrink-0">
                <div className="absolute top-0 right-0 w-20 h-20 bg-yellow-400/5 blur-[50px] pointer-events-none"></div>
                <h3 className="text-xs font-bold text-yellow-400 uppercase mb-3 flex items-center gap-2 font-mono tracking-wider">
                    <Settings2 className="w-4 h-4" /> 影像處理 (Processing)
                </h3>
                <div className="space-y-4">
                     <div className="flex items-center justify-between">
                         <span className="text-[10px] font-bold text-slate-400 uppercase">去背顏色 (Key Color)</span>
                         <div className="flex items-center gap-2 bg-slate-950 rounded px-2 py-1 border border-slate-800">
                             <span className="text-[10px] font-mono text-slate-400">{processSettings.targetColor}</span>
                             <input type="color" className="w-4 h-4 rounded-sm cursor-pointer border-0 p-0" 
                                value={processSettings.targetColor} onChange={(e) => setProcessSettings({...processSettings, targetColor: e.target.value})}
                             />
                         </div>
                     </div>
                     <div>
                        <div className="flex justify-between text-[10px] mb-1 font-mono">
                            <span className="text-slate-400">容許度 (TOLERANCE)</span>
                            <span className="text-yellow-400">{processSettings.tolerance}%</span>
                        </div>
                        <input type="range" min="1" max="60" className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-yellow-400" 
                            value={processSettings.tolerance} onChange={(e) => setProcessSettings({...processSettings, tolerance: Number(e.target.value)})} 
                        />
                    </div>
                    <div>
                        <div className="flex justify-between text-[10px] mb-1 font-mono">
                            <span className="text-slate-400">邊緣柔化 (SMOOTHNESS)</span>
                            <span className="text-yellow-400">{processSettings.smoothness}%</span>
                        </div>
                        <input 
                            type="range" min="0" max="30" 
                            value={processSettings.smoothness}
                            onChange={(e) => setProcessSettings({...processSettings, smoothness: Number(e.target.value)})}
                            className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-yellow-400" 
                        />
                    </div>
                    <div>
                        <div className="flex justify-between text-[10px] mb-1 font-mono">
                            <span className="text-slate-400">畫面裁切 (ZOOM)</span>
                            <span className="text-yellow-400">{processSettings.zoom}x</span>
                        </div>
                        <input type="range" min="1" max="1.3" step="0.01" className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-yellow-400" 
                            value={processSettings.zoom} onChange={(e) => setProcessSettings({...processSettings, zoom: Number(e.target.value)})} 
                        />
                    </div>
                    
                    {/* Despill Toggle */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                        <label className="text-[10px] font-bold text-slate-300 uppercase flex items-center gap-1">
                           <Wand2 className="w-3 h-3 text-yellow-400" /> 去除綠邊 (Despill)
                        </label>
                        <button 
                            onClick={() => setProcessSettings({...processSettings, removeSpill: !processSettings.removeSpill})}
                            className={`w-9 h-5 rounded-full relative transition-colors border ${
                                processSettings.removeSpill 
                                ? 'bg-yellow-400/20 border-yellow-400' 
                                : 'bg-slate-950 border-slate-700'
                            }`}
                        >
                            <span className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full transition-all duration-300 ${
                                processSettings.removeSpill 
                                ? 'bg-yellow-400 translate-x-4 shadow-[0_0_8px_#fbbf24]' 
                                : 'bg-slate-500 translate-x-0'
                            }`} />
                        </button>
                    </div>
                </div>
            </div>

            {/* 4. Export Actions */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-lg flex-shrink-0">
                <h3 className="text-xs font-bold text-yellow-400 uppercase mb-3 flex items-center gap-2 font-mono tracking-wider">
                    <Download className="w-4 h-4" /> 匯出貼圖包 (Export)
                </h3>
                <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                         <span className="text-slate-500">MAIN 列表圖 ID:</span>
                         <span className="text-yellow-400 bg-slate-950 border border-slate-800 px-1 rounded">{mainId || '未設定'}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono">
                         <span className="text-slate-500">TAB 標籤圖 ID:</span>
                         <span className="text-blue-400 bg-slate-950 border border-slate-800 px-1 rounded">{tabId || '未設定'}</span>
                    </div>
                    <div className="flex gap-2">
                        <input type="number" className="w-14 bg-slate-950 border border-slate-700 rounded text-xs px-2 text-center text-slate-300 focus:border-yellow-400 outline-none font-mono" 
                             value={exportConfig.startNumber} onChange={(e) => setExportConfig({...exportConfig, startNumber: Number(e.target.value)})}
                             title="起始編號"
                        />
                        <input type="text" className="flex-1 bg-slate-950 border border-slate-700 rounded text-xs px-2 text-slate-300 focus:border-yellow-400 outline-none font-mono" 
                             value={exportConfig.filenamePrefix} onChange={(e) => setExportConfig({...exportConfig, filenamePrefix: e.target.value})}
                             placeholder="檔名前綴 (prefix)"
                        />
                    </div>
                </div>
                <button 
                    onClick={handleExport}
                    className="w-full py-3 bg-yellow-400 text-black rounded font-bold text-xs tracking-wider transition hover:bg-yellow-300 shadow-[0_0_15px_rgba(251,191,36,0.5)] flex items-center justify-center gap-2"
                >
                    <Download className="w-4 h-4" /> 下載 .ZIP 檔案
                </button>
            </div>
        </div>

        {/* === Main Content (Canvas) === */}
        <div className="flex-1 bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex flex-col relative shadow-2xl">
            {/* Status Bar */}
            <div className="h-10 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                <span className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-slate-700"></div>
                    {originalImageObj?.width || 0} x {originalImageObj?.height || 0} PX
                </span>
                <span className={`flex items-center gap-2 ${isProcessing ? 'text-yellow-400 animate-pulse' : ''}`}>
                    {isProcessing ? '>> 處理中 (PROCESSING)...' : '>> 系統就緒 (SYSTEM READY)'}
                </span>
            </div>

            {/* View Area */}
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] relative">
                
                {viewMode === 'calibration' ? (
                    // Calibration View (Interactive)
                    <div className="relative shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-slate-800 bg-slate-900 w-full h-full flex items-center justify-center">
                         {/* We need a wrapper to establish the coordinate system for the overlay */}
                         <div ref={containerRef} className="relative inline-block">
                             <img src={originalImageUrl!} alt="Original" className="max-w-full max-h-[70vh] block opacity-90 select-none pointer-events-none" />
                             {renderCalibrationOverlay()}
                         </div>
                    </div>
                ) : (
                    // Preview Grid View
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 w-full h-full content-start">
                        {stickers.map((sticker) => (
                            <div 
                                key={sticker.id} 
                                className={`relative aspect-[370/320] bg-slate-900 rounded border-2 transition-all duration-300 group overflow-hidden ${
                                    sticker.isSelected 
                                    ? 'border-yellow-400/50 shadow-[0_0_15px_rgba(251,191,36,0.1)]' 
                                    : 'border-slate-800 opacity-50 grayscale'
                                }`}
                            >
                                {/* Selection Toggle */}
                                <div 
                                    className="absolute inset-0 cursor-pointer z-10" 
                                    onClick={() => setStickers(prev => prev.map(s => s.id === sticker.id ? {...s, isSelected: !s.isSelected} : s))}
                                />
                                
                                {/* Image */}
                                <div className="w-full h-full p-2 flex items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]">
                                    {sticker.processedUrl ? (
                                        <img src={sticker.processedUrl} className="max-w-full max-h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]" />
                                    ) : (
                                        <span className="text-slate-600 text-xs font-mono animate-pulse">...</span>
                                    )}
                                </div>

                                {/* Index Badge */}
                                <div className="absolute top-1 left-1 bg-black/60 text-slate-400 text-[9px] px-1.5 py-0.5 rounded backdrop-blur-sm z-20 font-mono border border-slate-700">
                                    #{String(exportConfig.startNumber + sticker.index).padStart(2, '0')}
                                </div>

                                {/* Main/Tab Badges */}
                                <div className="absolute top-1 right-1 flex flex-col gap-1 z-20">
                                    {mainId === sticker.id && <span className="bg-yellow-400 text-black text-[9px] font-bold px-1.5 rounded shadow-[0_0_10px_rgba(251,191,36,0.5)]">MAIN</span>}
                                    {tabId === sticker.id && <span className="bg-blue-500 text-white text-[9px] font-bold px-1.5 rounded shadow-[0_0_10px_rgba(59,130,246,0.5)]">TAB</span>}
                                </div>

                                {/* Hover Controls */}
                                {sticker.isSelected && (
                                    <div className="absolute bottom-0 inset-x-0 bg-slate-900/90 backdrop-blur border-t border-slate-700 p-1 flex justify-center gap-3 opacity-0 group-hover:opacity-100 transition z-30">
                                        <button onClick={(e) => { e.stopPropagation(); setMainId(mainId === sticker.id ? null : sticker.id); }} 
                                            className={`p-1 rounded hover:bg-yellow-400/20 ${mainId === sticker.id ? 'text-yellow-400' : 'text-slate-500 hover:text-yellow-400'}`} title="設為列表圖 (Main)">
                                            <Star className="w-4 h-4" />
                                        </button>
                                        <button onClick={(e) => { e.stopPropagation(); setTabId(tabId === sticker.id ? null : sticker.id); }}
                                            className={`p-1 rounded hover:bg-blue-500/20 ${tabId === sticker.id ? 'text-blue-400' : 'text-slate-500 hover:text-blue-400'}`} title="設為標籤圖 (Tab)">
                                            <ImageIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default ImageWorkspace;
