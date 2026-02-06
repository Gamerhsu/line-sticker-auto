
import { useState, useEffect } from 'react';
import PromptGenerator from './components/PromptGenerator';
import ImageWorkspace from './components/ImageWorkspace';
import { SlicedSticker, GridLayout, StyleConfig, ThemeConfig, FontConfig } from './types';
import { DEFAULT_STYLES, DEFAULT_THEMES, DEFAULT_FONTS } from './constants';
import { HelpCircle, Wand2, Layout, Gamepad2 } from 'lucide-react';

type Tab = 'prompt' | 'workspace';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('prompt');
  
  // --- Persistent State for Styles, Themes & Fonts ---
  const [styles, setStyles] = useState<StyleConfig[]>(() => {
    const saved = localStorage.getItem('ls_auto_styles');
    return saved ? JSON.parse(saved) : DEFAULT_STYLES;
  });

  const [themes, setThemes] = useState<ThemeConfig[]>(() => {
    const saved = localStorage.getItem('ls_auto_themes');
    return saved ? JSON.parse(saved) : DEFAULT_THEMES;
  });

  const [fonts, setFonts] = useState<FontConfig[]>(() => {
    const saved = localStorage.getItem('ls_auto_fonts');
    return saved ? JSON.parse(saved) : DEFAULT_FONTS;
  });

  // Save to LocalStorage whenever they change
  useEffect(() => {
    localStorage.setItem('ls_auto_styles', JSON.stringify(styles));
  }, [styles]);

  useEffect(() => {
    localStorage.setItem('ls_auto_themes', JSON.stringify(themes));
  }, [themes]);

  useEffect(() => {
    localStorage.setItem('ls_auto_fonts', JSON.stringify(fonts));
  }, [fonts]);

  // --- Shared Application State ---
  const [gridLayout, setGridLayout] = useState<GridLayout>({ rows: 4, cols: 3 });
  const [stickers, setStickers] = useState<SlicedSticker[]>([]);

  // Handlers for adding custom content
  const handleAddStyle = (newStyle: StyleConfig) => {
    setStyles(prev => [...prev, newStyle]);
  };

  const handleAddTheme = (newTheme: ThemeConfig) => {
    setThemes(prev => [...prev, newTheme]);
  };

  const handleAddFont = (newFont: FontConfig) => {
    setFonts(prev => [...prev, newFont]);
  };

  const handleDeleteCustom = (type: 'style' | 'theme' | 'font', id: string) => {
    if (type === 'style') {
        setStyles(prev => prev.filter(s => s.id !== id));
    } else if (type === 'theme') {
        setThemes(prev => prev.filter(t => t.id !== id));
    } else {
        setFonts(prev => prev.filter(f => f.id !== id));
    }
  };

  // Reset to defaults
  const handleResetDefaults = () => {
      if(confirm('確定要重置所有設定嗎？自定義的風格、主題與字型將會消失。')) {
          setStyles(DEFAULT_STYLES);
          setThemes(DEFAULT_THEMES);
          setFonts(DEFAULT_FONTS);
          localStorage.removeItem('ls_auto_styles');
          localStorage.removeItem('ls_auto_themes');
          localStorage.removeItem('ls_auto_fonts');
      }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 pb-20 font-sans bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed">
      {/* Header */}
      <header className="bg-slate-900/90 backdrop-blur-xl border-b border-yellow-500/10 sticky top-0 z-50 shadow-[0_4px_30px_-10px_rgba(0,0,0,0.8)]">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          
          {/* Brand Section */}
          <div className="flex items-center gap-6">
             {/* Logo Container with Glow */}
             <div className="relative group cursor-pointer transition-transform hover:scale-105 duration-300">
                <div className="absolute -inset-4 bg-yellow-400/10 rounded-full blur-xl opacity-50 group-hover:opacity-100 transition duration-500"></div>
                <div className="relative z-10 filter drop-shadow-[0_0_10px_rgba(251,191,36,0.4)]">
                    <img 
                        src="https://i.meee.com.tw/wkmpdDv.png" 
                        alt="Logo" 
                        className="h-14 w-auto object-contain"
                    />
                </div>
             </div>

             {/* Divider */}
             <div className="h-8 w-px bg-slate-800 hidden sm:block"></div>

             {/* Title Text */}
             <div className="hidden sm:flex flex-col justify-center">
                <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold text-white tracking-tighter leading-none italic">
                      LINE STICKER <span className="text-yellow-400 font-mono">AUTO.v2.1</span>
                    </h1>
                </div>
                <div className="flex items-center gap-2 mt-1">
                    <span className="bg-gradient-to-r from-yellow-500/20 to-transparent border border-yellow-500/30 text-yellow-400 text-[10px] px-2 py-0.5 rounded-full font-mono flex items-center gap-1">
                        <Gamepad2 className="w-3 h-3" /> GAMER EDITION
                    </span>
                    <span className="text-[10px] text-slate-600 font-mono tracking-widest uppercase">
                        AI Automation Suite
                    </span>
                </div>
             </div>
          </div>
          
          {/* Tab Navigation (Right-Center) */}
          <div className="flex items-center gap-4">
              <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 shadow-inner">
                <button 
                    onClick={() => setActiveTab('prompt')}
                    className={`px-4 sm:px-6 py-2 rounded-md text-xs sm:text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                        activeTab === 'prompt' 
                        ? 'bg-yellow-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.4)]' 
                        : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900'
                    }`}
                >
                    <Wand2 className="w-4 h-4" /> 
                    <span className="hidden sm:inline">指令生成</span>
                    <span className="sm:hidden">指令</span>
                </button>
                <button 
                    onClick={() => setActiveTab('workspace')}
                    className={`px-4 sm:px-6 py-2 rounded-md text-xs sm:text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                        activeTab === 'workspace' 
                        ? 'bg-yellow-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.4)]' 
                        : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900'
                    }`}
                >
                    <Layout className="w-4 h-4" /> 
                    <span className="hidden sm:inline">圖片工作區</span>
                    <span className="sm:hidden">工坊</span>
                </button>
              </div>

              <a 
                href="https://creator.line.me/zh-hant/guideline/sticker/" 
                target="_blank" 
                rel="noreferrer"
                className="hidden md:flex items-center gap-1 text-xs font-mono text-slate-500 hover:text-yellow-400 transition border border-slate-800 hover:border-yellow-400/50 px-3 py-2 rounded-lg"
              >
                <HelpCircle className="w-3 h-3" />
                <span>規範</span>
              </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Tab 1: Prompt Generator */}
        <div className={`${activeTab === 'prompt' ? 'block' : 'hidden'} animate-fade-in`}>
            <PromptGenerator 
                styles={styles}
                themes={themes}
                fonts={fonts}
                onGridConfigChange={setGridLayout}
                onAddStyle={handleAddStyle}
                onAddTheme={handleAddTheme}
                onAddFont={handleAddFont}
                onDeleteCustom={handleDeleteCustom}
                onResetDefaults={handleResetDefaults}
            />
        </div>

        {/* Tab 2: Image Workspace */}
        <div className={`${activeTab === 'workspace' ? 'block' : 'hidden'} animate-fade-in`}>
            <ImageWorkspace 
                initialGridConfig={gridLayout}
                stickers={stickers}
                setStickers={setStickers}
            />
        </div>
        
      </main>
    </div>
  );
}

export default App;
