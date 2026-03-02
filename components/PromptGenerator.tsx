
import React, { useState, useEffect } from 'react';
import { Copy, Wand2, Terminal, ChevronRight, User, LayoutGrid, Paperclip, Plus, Trash2, RotateCcw, CheckSquare, Square, Type } from 'lucide-react';
import { LINE_SPECS } from '../constants';
import { PromptConfig, GridLayout, StyleConfig, ThemeConfig, FontConfig } from '../types';

interface PromptGeneratorProps {
  styles: StyleConfig[];
  themes: ThemeConfig[];
  fonts: FontConfig[];
  onGridConfigChange: (layout: GridLayout) => void;
  onAddStyle: (s: StyleConfig) => void;
  onAddTheme: (t: ThemeConfig) => void;
  onAddFont: (f: FontConfig) => void;
  onDeleteCustom: (type: 'style' | 'theme' | 'font', id: string) => void;
  onResetDefaults: () => void;
}

type PromptMode = 'sticker' | 'character';

const PromptGenerator: React.FC<PromptGeneratorProps> = ({ 
    styles, 
    themes, 
    fonts,
    onGridConfigChange,
    onAddStyle,
    onAddTheme,
    onAddFont,
    onDeleteCustom,
    onResetDefaults
}) => {
  const [mode, setMode] = useState<PromptMode>('sticker');
  const [hasReference, setHasReference] = useState(false);
  
  // Controls for "Add Custom" forms
  const [showAddStyle, setShowAddStyle] = useState(false);
  const [showAddTheme, setShowAddTheme] = useState(false);
  const [showAddFont, setShowAddFont] = useState(false);
  
  // New Entry States
  const [newStyle, setNewStyle] = useState({ label: '', prompt: '' });
  const [newTheme, setNewTheme] = useState({ label: '', text: '' });
  const [newFont, setNewFont] = useState({ label: '', prompt: '' });

  const [config, setConfig] = useState<PromptConfig>({
    themeId: themes[0]?.id || 'daily',
    styleId: styles[0]?.id || 'cute_q',
    fontId: fonts[0]?.id || 'cute_rounded',
    layout: { rows: 4, cols: 3 },
    customText: themes[0]?.defaultText || '',
    usePadding: false,
  });

  const [generatedPrompt, setGeneratedPrompt] = useState('');

  // Re-generate prompt whenever config changes
  useEffect(() => {
    if (mode === 'sticker') {
      generateStickerPrompt();
    } else {
      generateCharacterPrompt();
    }
    onGridConfigChange(config.layout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, mode, hasReference, styles, themes, fonts]);

  // Handle Selection Changes
  const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newThemeId = e.target.value;
    const themeObj = themes.find(t => t.id === newThemeId);
    setConfig(prev => ({
        ...prev,
        themeId: newThemeId,
        customText: themeObj?.defaultText || ''
    }));
  };

  // --- Add Custom Logic ---
  const submitNewStyle = () => {
      if (!newStyle.label || !newStyle.prompt) return alert('請填寫完整風格資訊');
      const id = `custom_style_${Date.now()}`;
      onAddStyle({
          id,
          label: `${newStyle.label} (Custom)`,
          promptDesc: newStyle.prompt,
          isCustom: true
      });
      setConfig(prev => ({ ...prev, styleId: id })); // Auto select
      setNewStyle({ label: '', prompt: '' });
      setShowAddStyle(false);
  };

  const submitNewTheme = () => {
      if (!newTheme.label || !newTheme.text) return alert('請填寫完整主題資訊');
      const id = `custom_theme_${Date.now()}`;
      onAddTheme({
          id,
          label: `${newTheme.label} (Custom)`,
          defaultText: newTheme.text,
          isCustom: true
      });
      setConfig(prev => ({ ...prev, themeId: id, customText: newTheme.text })); // Auto select
      setNewTheme({ label: '', text: '' });
      setShowAddTheme(false);
  };

  const submitNewFont = () => {
      if (!newFont.label || !newFont.prompt) return alert('請填寫完整字型資訊');
      const id = `custom_font_${Date.now()}`;
      onAddFont({
          id,
          label: `${newFont.label} (Custom)`,
          promptDesc: newFont.prompt,
          isCustom: true
      });
      setConfig(prev => ({ ...prev, fontId: id })); // Auto select
      setNewFont({ label: '', prompt: '' });
      setShowAddFont(false);
  };

  // --- Prompt Generation Logic ---

  const generateCharacterPrompt = () => {
    const styleObj = styles.find(s => s.id === config.styleId);
    const styleLabel = styleObj?.label || 'Vector Style';
    const styleDesc = styleObj?.promptDesc || '';

    const prompt = `✅ 角色設定圖 (Character Design Sheet)｜Prompt 建議
請參考上傳圖片(若有)的角色特徵，結合以下風格設定，生成一張標準的角色設定稿（Character Sheet）。

[畫風與視覺設定]
畫風設定：【${styleLabel}】
視覺特徵指令 (AI Style Prompt)：${styleDesc}
畫面構圖：【Character Reference Sheet】包含：正面 (Front View)、側面 (Side View)、背面 (Back View) 以及 3 種不同表情特寫 (3 Expression Close-ups)。
背景設定：Hex color #808080 (Neutral Gray), Clean background, No shadows.

[用途說明]
此圖片將作為後續生成 LINE 貼圖時的「角色一致性參考」。
請確保角色特徵（髮型、服裝、配色）清晰明確，線條乾淨，適合去背。`;

    setGeneratedPrompt(prompt);
  };

  const generateStickerPrompt = () => {
    const styleObj = styles.find(s => s.id === config.styleId);
    const themeObj = themes.find(t => t.id === config.themeId);
    const fontObj = fonts.find(f => f.id === config.fontId);
    
    const rows = config.layout.rows;
    const cols = config.layout.cols;
    const total = rows * cols;

    const totalWidth = cols * LINE_SPECS.sticker.width;
    const totalHeight = rows * LINE_SPECS.sticker.height;
    
    const styleLabel = styleObj?.label || 'Vector Style';
    const styleDesc = styleObj?.promptDesc || ''; 

    const fontLabel = fontObj?.label || 'Default Font';
    const fontDesc = fontObj?.promptDesc || 'Cute font';
    
    const textContent = config.customText.trim() || "你好、謝謝、晚安";
    
    let characterInstruction = "";
    
    if (hasReference) {
        // GEMINI SPECIFIC: Instructions for Image Reference
        characterInstruction = `[角色一致性設定 - 重要]
⚠️ 請參考我同時上傳的「角色設定圖 (Character Design Sheet)」。
1. **嚴格依照上傳得角色設定稿的繪圖風格** (Strictly follow the art style of the uploaded character design sheet)。
2. 保持角色外觀特徵（髮型、服裝、五官、配色）與參考圖完全一致。
3. 將該角色套用到下述的 ${total} 種不同動作與表情中。`;
    } else {
        characterInstruction = `[角色與風格設定]
角色一致性：請根據參考圖片(若有)或以下風格指令創作角色。
畫風設定：【${styleLabel}】
視覺特徵指令 (AI Style Prompt)：${styleDesc}`;
    }

    // Dynamic Outline Logic based on Padding (REVERSED based on user feedback)
    let textOutlineInstruction = "";
    let paddingInstruction = "";

    if (config.usePadding) {
        // Padding ON: White Margin exists.
        // Rule: Text MUST HAVE thick white outline to merge with the white margin.
        paddingInstruction = `每張貼圖四周預留明顯的留白 (White Padding/Margin)，確保角色主體與邊框有 20px 以上的距離，絕對不可切到邊緣。`;
        textOutlineInstruction = `文字邊框 (Text Outline)：✅ 文字必須加上粗白色邊框 (Thick White Sticker Outline/Stroke)，使其與貼圖周圍的留白邊緣融合。`;
    } else {
        // Padding OFF: Full Bleed/Cutout.
        // Rule: Text DOES NOT need thick white outline (or keep it minimal/high contrast).
        paddingInstruction = ``;
        textOutlineInstruction = `文字邊框 (Text Outline)：🚫 保持文字本身顏色或使用深色細框 (Thin Dark Stroke)，不要添加粗白色邊框 (No thick white outline)，以免影響畫面。`;
    }

    // Logic to avoid Green background for Stock themes which use Red/Green heavily
    const isStockTheme = config.themeId === 'stock' || (themeObj?.label || '').includes('股票') || (themeObj?.label || '').includes('投資');
    const bgColorInstruction = isStockTheme ? "純洋紅色 #FF00FF (Magenta)" : "純綠色 #00FF00";

    const prompt = `✅ ${total} 格角色貼圖集 (Sticker Grid)｜${hasReference ? '搭配角色設定圖 (With Ref)' : '全新創作 (New Creation)'}
請生成一張包含 ${total} 個不同動作的角色貼圖集。

${characterInstruction}

[畫面佈局與尺寸規格]
整體為 ${rows} (列/Rows) × ${cols} (行/Cols) 佈局，共 ${total} 張貼圖。總尺寸：${totalWidth} × ${totalHeight} px。
每張小圖約 ${LINE_SPECS.sticker.width} × ${LINE_SPECS.sticker.height} px（自動等比縮放填滿排列）。
${paddingInstruction}
鏡頭多樣化：全身 + 半身混合，必須包含正面、側面、俯角等不同視角。

[文字設計]
語言：【台灣繁體中文】
文字內容：【${textContent}】
⚠️ 補足指令：若上述指定的文字數量不足 ${total} 個，請 AI 根據「${themeObj?.label || '日常'}」主題，自行發想並補足剩餘的相關實用用語，確保 ${total} 格貼圖每一格都有獨立且不同的文字。
字型風格：【${fontLabel}】
文字視覺指令：${fontDesc}
${textOutlineInstruction}
排版：文字大小約佔單張貼圖 1/3，文字可適度壓在衣服邊角等非重要區域，不能遮臉，不要用emoji。

[表情與動作設計]
表情必須明顯、誇張、情緒豐富：【${themeObj?.label || '日常'}相關表情】
角色動作需與文字情境一致。
${total} 格皆須為 不同動作與不同表情。

[輸出格式]
一張大圖，內含 ${rows} × ${cols} 的 ${total} 張貼圖。背景必須為 ${bgColorInstruction}。
${config.usePadding ? '注意：每格貼圖周圍保留白色邊距，文字需有白邊。' : '注意：文字不要加粗白邊。'}
`;

    setGeneratedPrompt(prompt);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedPrompt);
  };

  return (
    <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 overflow-hidden mt-2 relative">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-400 via-transparent to-transparent opacity-50"></div>
      
      <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="p-2 bg-slate-800 rounded-md border border-slate-700">
                <Wand2 className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
                <h2 className="text-lg font-bold text-slate-200 tracking-wide uppercase leading-none">
                    01_指令生成器 (Prompt Gen)
                </h2>
                <span className="text-[10px] text-slate-500 font-mono">
                    MODE: {mode === 'character' ? 'CHARACTER_DESIGN' : 'STICKER_GRID'}
                </span>
            </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
             <button 
                onClick={onResetDefaults}
                className="p-2 rounded-md bg-slate-950 border border-slate-800 text-slate-500 hover:text-red-400 hover:border-red-500/50 transition"
                title="重置所有設定 (Reset)"
             >
                 <RotateCcw className="w-4 h-4" />
             </button>
             
             <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 flex-1 md:flex-none">
                <button
                    onClick={() => setMode('character')}
                    className={`flex-1 md:flex-none px-4 py-2 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                        mode === 'character' 
                        ? 'bg-yellow-400 text-black shadow-[0_0_10px_rgba(251,191,36,0.4)]' 
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                >
                    <User className="w-4 h-4" /> 角色設定
                </button>
                <button
                    onClick={() => setMode('sticker')}
                    className={`flex-1 md:flex-none px-4 py-2 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                        mode === 'sticker' 
                        ? 'bg-yellow-400 text-black shadow-[0_0_10px_rgba(251,191,36,0.4)]' 
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                >
                    <LayoutGrid className="w-4 h-4" /> 貼圖集
                </button>
            </div>
        </div>
      </div>
      
      <div className="p-6 grid gap-8 md:grid-cols-2">
        <div className="space-y-6">
          
          {/* 1. Style Section */}
          <div className="relative">
             <div className="absolute -left-3 top-0 bottom-0 w-1 bg-yellow-400 rounded-full"></div>
             <div className="flex justify-between items-center mb-2">
                 <label className="text-xs font-bold text-yellow-400 uppercase tracking-wider font-mono">
                    1. 繪圖風格 (Art Style)
                 </label>
                 <button 
                    onClick={() => setShowAddStyle(!showAddStyle)}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                 >
                    <Plus className="w-3 h-3" /> 自訂風格
                 </button>
             </div>
             
             {showAddStyle ? (
                 <div className="bg-slate-950 p-3 rounded border border-indigo-500/50 mb-3 space-y-2 animate-fade-in">
                     <input 
                        className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-white" 
                        placeholder="風格名稱 (Label)"
                        value={newStyle.label} onChange={e => setNewStyle({...newStyle, label: e.target.value})}
                     />
                     <textarea 
                        className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-white h-20" 
                        placeholder="Gemini Prompt 描述..."
                        value={newStyle.prompt} onChange={e => setNewStyle({...newStyle, prompt: e.target.value})}
                     />
                     <div className="flex gap-2">
                         <button onClick={submitNewStyle} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-1.5 rounded">確認新增</button>
                         <button onClick={() => setShowAddStyle(false)} className="px-3 bg-slate-800 hover:bg-slate-700 text-white text-xs py-1.5 rounded">取消</button>
                     </div>
                 </div>
             ) : (
                <div className="relative group">
                    <select 
                        className="w-full rounded bg-slate-950 border border-slate-700 text-slate-200 p-3 pr-10 focus:border-yellow-400 outline-none transition appearance-none"
                        value={config.styleId}
                        onChange={(e) => setConfig({ ...config, styleId: e.target.value })}
                    >
                        {styles.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                    <div className="absolute right-3 top-3.5 pointer-events-none text-slate-500">
                        <ChevronRight className="w-4 h-4 rotate-90" />
                    </div>
                    {/* Delete Custom Button */}
                    {styles.find(s => s.id === config.styleId)?.isCustom && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); if(confirm('刪除此風格？')) onDeleteCustom('style', config.styleId); }}
                            className="absolute right-8 top-3 text-red-500 hover:text-red-400 p-0.5"
                            title="刪除此自定義風格"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
             )}
          </div>

          <div className="border-t border-slate-800 my-4"></div>

          <div className={`space-y-6 transition-opacity duration-300 ${mode === 'character' ? 'opacity-30 pointer-events-none grayscale' : 'opacity-100'}`}>
            <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider font-mono flex items-center justify-between">
                <span>2. 貼圖參數設定 (Grid Config)</span>
                
                <button 
                    onClick={() => setHasReference(!hasReference)}
                    className={`flex items-center gap-2 px-2 py-1 rounded border transition-all text-[10px] ${
                        hasReference 
                        ? 'bg-blue-500/20 border-blue-500 text-blue-400' 
                        : 'bg-slate-950 border-slate-700 text-slate-500 hover:text-slate-300'
                    }`}
                >
                    <Paperclip className="w-3 h-3" />
                    {hasReference ? '參考圖 (Ref) ON' : '參考圖 (Ref) OFF'}
                </button>
            </label>

            {/* Theme Selection */}
            <div className="group">
                <div className="flex justify-between items-center mb-1">
                    <label className="block text-[10px] font-bold text-slate-400">主題情境 (Theme)</label>
                    <button 
                        onClick={() => setShowAddTheme(!showAddTheme)}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                    >
                        <Plus className="w-3 h-3" /> 自訂主題
                    </button>
                </div>

                {showAddTheme ? (
                     <div className="bg-slate-950 p-3 rounded border border-indigo-500/50 mb-3 space-y-2 animate-fade-in">
                        <input 
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-white" 
                            placeholder="主題名稱 (例如: 幣圈專用)"
                            value={newTheme.label} onChange={e => setNewTheme({...newTheme, label: e.target.value})}
                        />
                        <textarea 
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-white h-20" 
                            placeholder="預設文字內容 (以頓號分隔)..."
                            value={newTheme.text} onChange={e => setNewTheme({...newTheme, text: e.target.value})}
                        />
                        <div className="flex gap-2">
                            <button onClick={submitNewTheme} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-1.5 rounded">確認新增</button>
                            <button onClick={() => setShowAddTheme(false)} className="px-3 bg-slate-800 hover:bg-slate-700 text-white text-xs py-1.5 rounded">取消</button>
                        </div>
                    </div>
                ) : (
                    <div className="relative">
                        <select 
                            className="w-full rounded bg-slate-950 border border-slate-700 text-slate-200 p-3 outline-none appearance-none"
                            value={config.themeId}
                            onChange={handleThemeChange}
                            disabled={mode === 'character'}
                        >
                            {themes.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                        </select>
                        <div className="absolute right-3 top-3.5 pointer-events-none text-slate-500">
                            <ChevronRight className="w-4 h-4 rotate-90" />
                        </div>
                         {themes.find(t => t.id === config.themeId)?.isCustom && (
                            <button 
                                onClick={(e) => { e.stopPropagation(); if(confirm('刪除此主題？')) onDeleteCustom('theme', config.themeId); }}
                                className="absolute right-8 top-3 text-red-500 hover:text-red-400 p-0.5"
                                title="刪除此自定義主題"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                )}
            </div>
            
            {/* Font Selection (New Section) */}
            <div className="group">
                <div className="flex justify-between items-center mb-1">
                    <label className="block text-[10px] font-bold text-slate-400 flex items-center gap-1">
                        <Type className="w-3 h-3" /> 文字風格 (Font Style)
                    </label>
                    <button 
                        onClick={() => setShowAddFont(!showAddFont)}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                    >
                        <Plus className="w-3 h-3" /> 自訂字型
                    </button>
                </div>

                {showAddFont ? (
                     <div className="bg-slate-950 p-3 rounded border border-indigo-500/50 mb-3 space-y-2 animate-fade-in">
                        <input 
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-white" 
                            placeholder="字型名稱 (例如: 毛筆字)"
                            value={newFont.label} onChange={e => setNewFont({...newFont, label: e.target.value})}
                        />
                        <textarea 
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-white h-20" 
                            placeholder="Prompt: Font style, colors, outlines..."
                            value={newFont.prompt} onChange={e => setNewFont({...newFont, prompt: e.target.value})}
                        />
                        <div className="flex gap-2">
                            <button onClick={submitNewFont} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-1.5 rounded">確認新增</button>
                            <button onClick={() => setShowAddFont(false)} className="px-3 bg-slate-800 hover:bg-slate-700 text-white text-xs py-1.5 rounded">取消</button>
                        </div>
                    </div>
                ) : (
                    <div className="relative">
                        <select 
                            className="w-full rounded bg-slate-950 border border-slate-700 text-slate-200 p-3 outline-none appearance-none"
                            value={config.fontId}
                            onChange={(e) => setConfig({ ...config, fontId: e.target.value })}
                            disabled={mode === 'character'}
                        >
                            {fonts.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                        </select>
                        <div className="absolute right-3 top-3.5 pointer-events-none text-slate-500">
                            <ChevronRight className="w-4 h-4 rotate-90" />
                        </div>
                         {fonts.find(f => f.id === config.fontId)?.isCustom && (
                            <button 
                                onClick={(e) => { e.stopPropagation(); if(confirm('刪除此字型？')) onDeleteCustom('font', config.fontId); }}
                                className="absolute right-8 top-3 text-red-500 hover:text-red-400 p-0.5"
                                title="刪除此自定義字型"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Layout Settings */}
            <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">網格佈局 (Layout)</label>
                <div className="flex gap-3">
                    <div className="flex-1">
                        <span className="text-[10px] text-slate-500 block mb-1">ROWS (列)</span>
                        <input 
                            type="number" min="1" max="10"
                            className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-center text-yellow-400 font-mono font-bold focus:border-yellow-400 outline-none"
                            value={config.layout.rows}
                            onChange={(e) => setConfig({ ...config, layout: { ...config.layout, rows: Number(e.target.value) } })}
                            disabled={mode === 'character'}
                        />
                    </div>
                    <div className="flex items-center justify-center pt-5 text-slate-600">X</div>
                    <div className="flex-1">
                         <span className="text-[10px] text-slate-500 block mb-1">COLS (行)</span>
                         <input 
                            type="number" min="1" max="10"
                            className="w-full bg-slate-950 border border-slate-700 p-2 rounded text-center text-yellow-400 font-mono font-bold focus:border-yellow-400 outline-none"
                            value={config.layout.cols}
                            onChange={(e) => setConfig({ ...config, layout: { ...config.layout, cols: Number(e.target.value) } })}
                            disabled={mode === 'character'}
                        />
                    </div>
                </div>
                
                {/* Padding Toggle */}
                <div 
                    className="flex items-center gap-2 mt-3 cursor-pointer group select-none"
                    onClick={() => setConfig(prev => ({ ...prev, usePadding: !prev.usePadding }))}
                >
                    {config.usePadding ? (
                        <CheckSquare className="w-4 h-4 text-yellow-400" />
                    ) : (
                        <Square className="w-4 h-4 text-slate-600 group-hover:text-slate-400" />
                    )}
                    <span className={`text-xs ${config.usePadding ? 'text-yellow-400' : 'text-slate-500 group-hover:text-slate-400'}`}>
                        預留裁切邊距 (Padding)
                    </span>
                </div>
            </div>

            <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">貼圖文字內容 (Text)</label>
                <textarea 
                    className="w-full rounded bg-slate-950 border border-slate-700 text-slate-300 p-3 outline-none h-20 text-sm leading-relaxed scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-950 resize-none focus:border-yellow-400"
                    value={config.customText}
                    onChange={(e) => setConfig({ ...config, customText: e.target.value })}
                    disabled={mode === 'character'}
                />
            </div>
          </div>
        </div>

        <div className="flex flex-col h-full">
          <label className="block text-xs font-bold text-yellow-400/80 mb-2 uppercase tracking-wider font-mono flex items-center justify-between">
            <span className="flex items-center gap-2">
                <Terminal className="w-4 h-4" /> 
                {mode === 'character' ? '輸出指令: 角色設定' : '輸出指令: 貼圖集'}
            </span>
            {mode === 'sticker' && hasReference && (
                <span className="text-[9px] bg-blue-500 text-white px-2 py-0.5 rounded font-mono animate-pulse">
                    MODE: WITH_REFERENCE
                </span>
            )}
          </label>
          <div className="flex-1 bg-black rounded-lg border border-slate-800 p-5 text-green-500 font-mono text-xs relative group overflow-hidden shadow-inner min-h-[400px]">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-20 pointer-events-none"></div>
            
            <div className="absolute top-0 right-0 p-2 opacity-50">
                 {mode === 'character' ? <User className="w-10 h-10 text-slate-800" /> : <LayoutGrid className="w-10 h-10 text-slate-800" />}
            </div>

            <pre className="whitespace-pre-wrap break-words relative z-10">{generatedPrompt}</pre>
            
            <button 
              onClick={copyToClipboard}
              className="absolute top-4 right-4 p-2 bg-yellow-400 text-black font-bold rounded shadow-[0_0_15px_rgba(251,191,36,0.6)] opacity-0 group-hover:opacity-100 transition-all hover:bg-yellow-300 hover:scale-105 z-20 flex items-center gap-2 text-xs"
            >
              <Copy className="w-3 h-3" /> 複製指令 (COPY)
            </button>
          </div>
          
          <div className="text-[10px] text-slate-500 mt-2 font-mono text-right flex flex-col items-end gap-1">
             {mode === 'sticker' && hasReference && (
                 <span className="text-blue-400">{'>>'} 提示：請將此指令複製給 Gemini，並同時上傳角色設定圖</span>
             )}
             <span>// STATUS: READY</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PromptGenerator;
