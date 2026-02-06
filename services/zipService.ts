import JSZip from 'jszip';
import FileSaver from 'file-saver';
import { SlicedSticker, ExportConfig } from '../types';
import { createSpecialImages } from './imageProcessing';

export const generateLineZip = async (
  stickers: SlicedSticker[],
  config: ExportConfig
) => {
  const zip = new JSZip();
  const folder = zip.folder(`${config.filenamePrefix}_line_stickers`);
  
  if (!folder) throw new Error('Failed to create zip folder');

  // Filter only selected stickers
  const selectedStickers = stickers.filter(s => s.isSelected && s.processedUrl);
  
  // 1. Add Regular Stickers
  for (let i = 0; i < selectedStickers.length; i++) {
    const s = selectedStickers[i];
    if (!s.processedUrl) continue;

    const stickerNum = config.startNumber + i;
    const fileName = `${stickerNum.toString().padStart(2, '0')}.png`;

    // Fetch the blob from the URL
    const response = await fetch(s.processedUrl);
    const blob = await response.blob();
    
    folder.file(fileName, blob);
  }

  // 2. Add Main Image
  if (config.mainId) {
    const mainSticker = stickers.find(s => s.id === config.mainId);
    if (mainSticker && mainSticker.processedUrl) {
      const blob = await createSpecialImages(mainSticker.processedUrl, 'main');
      if (blob) folder.file('main.png', blob);
    }
  }

  // 3. Add Tab Image
  if (config.tabId) {
    const tabSticker = stickers.find(s => s.id === config.tabId);
    if (tabSticker && tabSticker.processedUrl) {
      const blob = await createSpecialImages(tabSticker.processedUrl, 'tab');
      if (blob) folder.file('tab.png', blob);
    }
  }

  // Generate and Download
  const content = await zip.generateAsync({ type: 'blob' });
  FileSaver.saveAs(content, `${config.filenamePrefix}_line_stickers.zip`);
};