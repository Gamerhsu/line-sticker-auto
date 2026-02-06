import React, { useState } from 'react';
import { Download, CheckCircle, Star, Image as ImageIcon, Trash2 } from 'lucide-react';
import { SlicedSticker, ExportConfig } from '../types';
import { generateLineZip } from '../services/zipService';

interface StickerPreviewProps {
  stickers: SlicedSticker[];
  setStickers: React.Dispatch<React.SetStateAction<SlicedSticker[]>>;
}

const StickerPreview: React.FC<StickerPreviewProps> = ({ stickers, setStickers }) => {
  const [mainId, setMainId] = useState<string | null>(null);
  const [tabId, setTabId] = useState<string | null>(null);
  const [exportConfig, setExportConfig] = useState({
     startNumber: 1,
     filenamePrefix: 'mystickers'
  });
  const [isExporting, setIsExporting] = useState(false);

  const toggleSelection = (id: string) => {
    setStickers(stickers.map(s => s.id === id ? { ...s, isSelected: !s.isSelected } : s));
  };

  const setRole = (id: string, role: 'main' | 'tab') => {
      if (role === 'main') setMainId(mainId === id ? null : id);
      if (role === 'tab') setTabId(tabId === id ? null : id);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
        const config: ExportConfig = {
            mainId,
            tabId,
            startNumber: exportConfig.startNumber,
            filenamePrefix: exportConfig.filenamePrefix
        };
        await generateLineZip(stickers, config);
    } catch (e) {
        console.error(e);
        alert('Export failed');
    } finally {
        setIsExporting(false);
    }
  };

  if (stickers.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-6 mb-10">
      <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-800">3. 篩選與打包 (Select & Export)</h2>
        </div>
        
        <div className="flex items-center gap-4 flex-wrap">
             <div className="flex items-center gap-2">
                <label className="text-sm text-slate-600 font-medium">Start #:</label>
                <input 
                    type="number" 
                    value={exportConfig.startNumber}
                    onChange={(e) => setExportConfig({...exportConfig, startNumber: parseInt(e.target.value)})}
                    className="w-16 p-2 text-sm border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                />
             </div>
             <div className="flex items-center gap-2">
                <label className="text-sm text-slate-600 font-medium">Prefix:</label>
                <input 
                    type="text" 
                    value={exportConfig.filenamePrefix}
                    onChange={(e) => setExportConfig({...exportConfig, filenamePrefix: e.target.value})}
                    className="w-32 p-2 text-sm border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                />
             </div>
             <button 
                onClick={handleExport}
                disabled={isExporting}
                className="px-6 py-2 bg-green-600 text-white rounded-lg font-bold shadow-sm hover:bg-green-700 transition flex items-center gap-2"
            >
                <Download className="w-4 h-4" />
                {isExporting ? 'Zipping...' : '下載 LINE 貼圖包'}
            </button>
        </div>
      </div>

      <div className="p-6">
        <p className="text-sm text-slate-500 mb-4">
            點擊圖片切換選中狀態。使用下方按鈕指定 Main (列表圖) 與 Tab (標籤圖)。
            LINE 規定 Main 需 240x240，Tab 需 96x74 (系統將自動調整)。
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {stickers.map((sticker) => (
                <div 
                    key={sticker.id} 
                    className={`relative rounded-lg border-2 transition-all duration-200 overflow-hidden group ${
                        !sticker.isSelected ? 'opacity-50 grayscale border-slate-200' : 'border-indigo-100 shadow-md bg-white'
                    }`}
                >
                    {/* Role Indicators */}
                    <div className="absolute top-1 left-1 z-10 flex flex-col gap-1">
                        {mainId === sticker.id && (
                            <span className="bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm">MAIN</span>
                        )}
                        {tabId === sticker.id && (
                            <span className="bg-blue-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm">TAB</span>
                        )}
                    </div>

                    {/* Image */}
                    <div 
                        className="aspect-[370/320] bg-[url('https://www.transparenttextures.com/patterns/white-diamond.png')] bg-white cursor-pointer"
                        onClick={() => toggleSelection(sticker.id)}
                    >
                        {sticker.processedUrl && (
                            <img src={sticker.processedUrl} className="w-full h-full object-contain" alt="Sticker" />
                        )}
                    </div>

                    {/* Action Bar (Sticky Bottom of card) */}
                    {sticker.isSelected && (
                         <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm p-1 flex justify-between border-t border-slate-100 opacity-0 group-hover:opacity-100 transition-opacity">
                             <button 
                                onClick={() => setRole(sticker.id, 'main')}
                                className={`p-1.5 rounded hover:bg-amber-100 ${mainId === sticker.id ? 'text-amber-600' : 'text-slate-400'}`}
                                title="Set as Main Image"
                            >
                                <Star className="w-4 h-4" />
                             </button>
                             <button 
                                onClick={() => setRole(sticker.id, 'tab')}
                                className={`p-1.5 rounded hover:bg-blue-100 ${tabId === sticker.id ? 'text-blue-600' : 'text-slate-400'}`}
                                title="Set as Tab Image"
                            >
                                <ImageIcon className="w-4 h-4" />
                             </button>
                             <button 
                                onClick={() => toggleSelection(sticker.id)}
                                className="p-1.5 rounded hover:bg-red-100 text-slate-400 hover:text-red-600"
                                title="Exclude"
                            >
                                <Trash2 className="w-4 h-4" />
                             </button>
                         </div>
                    )}
                </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default StickerPreview;