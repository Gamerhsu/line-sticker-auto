
import { ThemeConfig, StyleConfig, FontConfig } from './types';

export const DEFAULT_THEMES: ThemeConfig[] = [
  { 
    id: 'daily', 
    label: '日常生活萬用型 (Daily)', 
    defaultText: '謝謝、早安、晚安、讚、哈哈哈、嗯嗯、掰掰、OK、加油、恭喜、抱歉、餓了、累了、開心、傷心、愛你、生氣、驚訝、？、是啊、拜託、好吃、好玩' 
  },
  { 
    id: 'customer_service', 
    label: '客服專用回覆 (Service)', 
    defaultText: '歡迎光臨、謝謝惠顧、請稍等、已收到、確認中、處理中、完成、抱歉、需要幫助？、謝謝耐心、歡迎再來、解決了嗎、謝謝回饋、查詢中、訂單確認、退款處理、滿意嗎、聯絡我們' 
  },
  { 
    id: 'emotion', 
    label: '情緒狀態表達 (Emotion)', 
    defaultText: '開心、傷心、生氣、驚訝、興奮、無聊、疲倦、快樂、難過、憤怒、害怕、平靜、期待、失望、滿足、煩躁、放鬆、激動、尷尬、驕傲、嫉妒、感激' 
  },
  { 
    id: 'work', 
    label: '上班族專用 (Work)', 
    defaultText: '上班中、下班了、開會中、忙碌中、加班中、週末愉快、請假、遲到、報告、會議、咖啡時間、午餐時間、deadline、壓力大、休息中、團隊合作、升職、辭職、發薪啦！、早退、腦storm、專案進行中' 
  },
  {
    id: 'festival',
    label: '節慶問候 (Festivals)',
    defaultText: '新年快樂、聖誕快樂、生日快樂、母親節快樂、父親節快樂、中秋快樂、端午快樂、情人節快樂、萬聖節快樂、感恩節快樂、元旦快樂、兒童節快樂、國慶快樂、跨年倒數、交換禮物'
  },
  {
    id: 'romance',
    label: '戀愛甜蜜 (Romance)',
    defaultText: '愛你、想你、親親、抱抱、約會、甜蜜、在一起、我愛你、寶貝、親愛的、晚安親親、早安寶貝、牽手、浪漫、心動、依偎、告白、花束、巧克力、約定、幸福'
  },
  {
    id: 'stock',
    label: '股票投資 (Stock Market)',
    defaultText: '割韭菜、不慎被套、入袋為安、市場鐵拳、被教做人、報明牌、腳麻了、抄底失敗、逃頂成功、睡公園了、漲！、財富自由、套牢中、韭菜醒悟、攤平、散戶悲歌、賣飛（哭）、買了就跌、天崩地裂、內線消息、持股煎熬、跌！、早安，開盤囉！、加碼！'
  },
  {
    id: 'mahjong',
    label: '打麻將 (Mahjong)',
    defaultText: '三缺一、找人湊局、贏錢爽、輸到脫褲、摸牌中、等待出牌、興奮叫牌、沮喪棄牌、莊家上陣、閒家觀戰、運氣爆表、霉運連連、牌運亨通、手氣差勁、開心放炮、悔恨碰牌、吃牌成功、槓上開花、局中休息、輸贏算帳、牌局結束、再來一局'
  },
  {
    id: 'elderly',
    label: '長輩常用主題 (Elderly)',
    defaultText: '一路平安、心存感激、早安問候、晚安安眠、注意身體、保重健康、感恩有你、平安喜樂、天涼加衣、多喝熱水、吃飽了嗎、注意安全、闔家平安、身體健康、早點休息、恭喜發財、祝福滿滿、珍惜緣分、感恩上蒼、好運連連、萬事如意、幸福安康'
  }
];

export const DEFAULT_STYLES: StyleConfig[] = [
  { 
    id: 'cute_q', 
    label: 'Q 版可愛系 (Cute Q-Version)', 
    promptDesc: 'Chibi style, head-to-body ratio 60-70%, round face, short limbs, simplified facial features, big eyes, bright and saturated colors, flat design, no complex shadows, vector illustration style.' 
  },
  { 
    id: 'healing_soft', 
    label: '療癒系／軟萌系 (Healing / Soft)', 
    promptDesc: 'Soft pastel colors, cream white and milk tea tones, soft and gentle lines, subtle expressions, small movements, minimalist composition, negative space, quiet and healing atmosphere, low contrast.' 
  },
  { 
    id: 'hand_drawn', 
    label: '手繪塗鴉系 (Hand-drawn / Doodle)', 
    promptDesc: 'Hand-drawn doodle style, imperfect irregular lines, pencil or marker texture, scribbles, childish art style, limited color palette, text written by hand style, rough textures.' 
  },
  { 
    id: 'meme_bw', 
    label: '迷因／白底黑線系 (Meme Style)', 
    promptDesc: 'Meme art style, high contrast, thick black outlines, simple and ugly-cute character design, exaggerated facial expressions, funny, minimalist background.' 
  },
  {
    id: 'retro_pop',
    label: '復古波普幾何 (Retro Pop Geometric)',
    promptDesc: 'Retro Pop Art style, flat vector illustration, minimalism, geometric shapes, clean sharp lines, no outline. High saturation dopamine colors . Quirky and playful atmosphere, stylized proportions, subtle screen print texture (risograph feel). High contrast, bold graphical elements.'
  },
  {
    id: 'retro_texture',
    label: '復古手繪質感 (Retro Textured)',
    promptDesc: 'Flat illustration style with rich texture, mimicking gouache and chalk on rough grain paper. Visible textured brushstrokes, analog feel, no clean vector lines. Muted and warm retro color palette, minimalist geometric character shapes, cozy and healing atmosphere, simplified facial features, stylized proportions (not overly chibi, just stylized).'
  },
  { 
    id: 'korean_minimalist', 
    label: '韓系插畫感 (Korean Webtoon/Minimalist)', 
    promptDesc: 'Minimalist flat vector illustration, contemporary Korean webtoon art style, clean fine lines, low saturation Morandi color palette, earthy tones. Stylish male character with modern haircut, expressive but simplified facial features, soft blush, delicate shading. High-quality digital art, aesthetic lifestyle vibe, soft studio lighting, professional graphic design style.' 
  },
  { 
    id: 'realistic_exaggerated', 
    label: '寫實誇張系 (Realistic + Exaggerated)', 
    promptDesc: 'Semi-realistic proportions with exaggerated expressions, close-up shots on faces, detailed facial features, funny reactions, intense emotions, bold dramatic lighting.' 
  },
  { 
    id: '3d_cartoon', 
    label: '3D 動畫風 (3D Cartoon / Pixar-like)', 
    promptDesc: '3D rendered style, Pixar-like character design, rounded shapes, soft global illumination, gradient shadows, glossy textures, volumetric look, dimensional expressions.' 
  },
  { 
    id: 'manga', 
    label: '日系漫畫風 (Japanese Manga)', 
    promptDesc: 'Japanese Manga style, clear ink lines, full color with vibrant tones, screentones for shading, exaggerated manga symbols (sweat drops, anger veins), comic book panel layout style, dynamic poses.' 
  },
  {
    id: 'pixel_art',
    label: '像素風格 (Pixel Art)',
    promptDesc: 'Pixel art style, 8-bit retro game aesthetic, visible square pixels, sharp hard edges, no anti-aliasing, chibi character proportions, limited color palette (8-32 colors), high contrast solid colors, flat shading with color blocks, no smooth gradients, no blur, clean distinct outlines.'
  }
];

export const DEFAULT_FONTS: FontConfig[] = [
  {
    id: 'cute_rounded',
    label: '圓潤可愛 Q 版 (Rounded Cute)',
    promptDesc: 'Font Style: Round, bubbly, and cute typography (like VAG Rounded or Comic Sans style). \nColors: Soft Morandi colors (Light Gray Blue #A7C7E7, Pale Pink #E8C3C3, Beige #F5F5DC). \nConstraint: NO Green (#00FF00) text.'
  },
  {
    id: 'handwritten',
    label: '手寫原子筆風 (Handwritten)',
    promptDesc: 'Font Style: Casual handwritten style, slightly messy, like a marker or ballpoint pen doodle. Organic and personal feel. \nColors: Earth Tones - Deep Navy Blue (#000080), Dark Brown (#4B3621), and Neutral Gray (#808080). \nConstraint: NO Green (#00FF00) text.'
  },
  {
    id: 'pop_comic',
    label: '綜藝字卡漫畫風 (Pop Art/Comic)',
    promptDesc: 'Font Style: Bold Comic Book sound effect font, heavy weight, dynamic angles, energetic look. \nColors: Medium Saturation Dopamine colors (Warm Yellow #DAA520, Soft Red #CD5C5C, Pale Blue #87CEEB), Saturation controlled at 60-70%. \nConstraint: NO Green (#00FF00) text.'
  },
  {
    id: 'pixel_retro',
    label: '復古像素遊戲風 (Retro Pixel)',
    promptDesc: 'Font Style: 8-bit Pixel Art font, blocky, arcade game aesthetics. \nColors: Monochrome Phosphor (Gray Green #556B2F, Pale Cyan #B0E0E6, Light Purple #DDA0DD), Saturation lower than 40%. \nConstraint: NO Green (#00FF00) text.'
  }
];

export const LINE_SPECS = {
  sticker: { width: 370, height: 320 },
  main: { width: 240, height: 240 },
  tab: { width: 96, height: 74 },
};
