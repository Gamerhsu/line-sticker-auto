
import { ProcessingSettings, SlicedSticker, CropRect } from '../types';
import { LINE_SPECS } from '../constants';

/**
 * Loads an image from a File object
 */
export const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => resolve(img);
    img.onerror = reject;
  });
};

/**
 * Slices the main grid image using defined CropRects
 * Now supports fully custom positions for each sticker
 */
export const sliceImageGrid = async (
  image: HTMLImageElement,
  rects: CropRect[]
): Promise<SlicedSticker[]> => {
  const stickers: SlicedSticker[] = [];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) throw new Error('Could not get canvas context');

  // Process each defined rectangle
  for (const rect of rects) {
      const { x, y, width, height, index } = rect;

      // Basic bounds check
      if (width <= 0 || height <= 0) continue;
      
      // Resize canvas to match the cut size
      canvas.width = width;
      canvas.height = height;
      
      ctx.clearRect(0, 0, width, height);
      
      // Draw the specific slice
      ctx.drawImage(
        image,
        x, y, width, height, // Source from Image
        0, 0, width, height // Destination on Canvas
      );

      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        stickers.push({
          id: `sticker-${index}`,
          index,
          originalUrl: URL.createObjectURL(blob),
          processedUrl: null, // Not processed yet
          isSelected: true,
        });
      }
  }
  
  // Sort by index to ensure order matches the visual grid
  return stickers.sort((a, b) => a.index - b.index);
};

/**
 * Helper to hex to rgb
 */
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 255, g: 255, b: 255 };
};

/**
 * Processes a single sticker: Remove BG (with Despill), Zoom, Resize to LINE Specs
 */
export const processStickerImage = async (
  sticker: SlicedSticker,
  settings: ProcessingSettings
): Promise<string> => {
  const img = new Image();
  img.src = sticker.originalUrl;
  await new Promise(r => { img.onload = r; });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No context');

  // 1. Setup Canvas for processing (Source size)
  canvas.width = img.width;
  canvas.height = img.height;
  
  // Apply Zoom (Crop edges)
  const zoom = settings.zoom;
  const zoomedWidth = img.width / zoom;
  const zoomedHeight = img.height / zoom;
  const offsetX = (img.width - zoomedWidth) / 2;
  const offsetY = (img.height - zoomedHeight) / 2;

  ctx.drawImage(img, offsetX, offsetY, zoomedWidth, zoomedHeight, 0, 0, img.width, img.height);

  // 2. Background Removal & Despill Logic
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;
  const target = hexToRgb(settings.targetColor);
  
  // Determine dominant channel of the background (usually Green)
  const isGreenScreen = target.g > target.r && target.g > target.b;
  const isBlueScreen = target.b > target.r && target.b > target.g;
  
  const tol = settings.tolerance; 
  const smooth = settings.smoothness;

  const maxDist = Math.sqrt(255*255 * 3);
  const threshold = (tol / 100) * maxDist;
  const smoothThreshold = threshold + ((smooth / 100) * 50);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // --- A. Distance Calculation ---
    const dist = Math.sqrt(
      Math.pow(r - target.r, 2) + 
      Math.pow(g - target.g, 2) + 
      Math.pow(b - target.b, 2)
    );

    // --- B. Alpha Logic ---
    if (dist < threshold) {
      data[i + 3] = 0; // Fully transparent
    } else if (dist < smoothThreshold) {
      // Linear ramp for alpha (Smoothness)
      const alpha = (dist - threshold) / (smoothThreshold - threshold);
      data[i + 3] = Math.floor(alpha * 255);
    }

    // --- C. Despill (Remove Green/Blue Halo) ---
    // Only apply if the pixel is visible (or semi-visible) and Despill is enabled
    if (settings.removeSpill && data[i + 3] > 0) {
        if (isGreenScreen) {
            // Standard Despill: 
            // If Green is the dominant channel, clamp it to the average of Red and Blue.
            // This turns "Green Edge" into "Grey/Neutral Edge".
            if (g > r && g > b) {
                 const limit = (r + b) / 2; 
                 // We can mix the original green with the limit based on how "green" it is
                 // But a hard clamp is usually most effective for stickers.
                 data[i + 1] = limit;
            }
        } else if (isBlueScreen) {
             if (b > r && b > g) {
                 const limit = (r + g) / 2;
                 data[i + 2] = limit;
             }
        }
    }
  }
  ctx.putImageData(frame, 0, 0);

  // 3. Resize to LINE Sticker Spec (370x320 max, contain)
  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = LINE_SPECS.sticker.width;
  outputCanvas.height = LINE_SPECS.sticker.height;
  const outCtx = outputCanvas.getContext('2d');
  if(!outCtx) return '';

  // Calculate "Contain" aspect ratio
  const scale = Math.min(
    LINE_SPECS.sticker.width / canvas.width,
    LINE_SPECS.sticker.height / canvas.height
  );
  const w = canvas.width * scale;
  const h = canvas.height * scale;
  const x = (LINE_SPECS.sticker.width - w) / 2;
  const y = (LINE_SPECS.sticker.height - h) / 2;

  outCtx.drawImage(canvas, x, y, w, h);

  return new Promise(resolve => {
    outputCanvas.toBlob(blob => {
      resolve(blob ? URL.createObjectURL(blob) : '');
    }, 'image/png');
  });
};

/**
 * Create Main and Tab images from existing processed stickers
 */
export const createSpecialImages = async (
  stickerUrl: string,
  type: 'main' | 'tab'
): Promise<Blob | null> => {
  const img = new Image();
  img.src = stickerUrl;
  await new Promise(r => { img.onload = r; });

  const spec = type === 'main' ? LINE_SPECS.main : LINE_SPECS.tab;
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  
  if (!ctx) return null;

  // Contain logic
  const scale = Math.min(spec.width / img.width, spec.height / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  const x = (spec.width - w) / 2;
  const y = (spec.height - h) / 2;

  ctx.drawImage(img, x, y, w, h);

  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
};
