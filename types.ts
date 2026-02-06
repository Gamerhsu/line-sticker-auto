
export interface StyleConfig {
  id: string;
  label: string;
  promptDesc: string;
  isCustom?: boolean; // To identify if it can be deleted
}

export interface ThemeConfig {
  id: string;
  label: string;
  defaultText: string;
  isCustom?: boolean;
}

export interface FontConfig {
  id: string;
  label: string;
  promptDesc: string; // Describes font style, color, and outline
  isCustom?: boolean;
}

export interface GridLayout {
  rows: number;
  cols: number;
}

export interface PromptConfig {
  themeId: string;
  styleId: string;
  fontId: string; // New: Selected font style
  layout: GridLayout;
  customText: string;
  usePadding: boolean; // New: Toggle for padding prompt
}

export interface ProcessingSettings {
  targetColor: string; // Hex code of background color to remove
  tolerance: number; // 0-100
  smoothness: number; // 0-100
  zoom: number; // 1-1.5 (Crop edges)
  removeSpill: boolean; // New: Toggle for Green/Blue spill removal
}

// New: Defines a specific crop box in image coordinates (pixels)
export interface CropRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  index: number; // The logic index (0-11 or 0-19)
}

export interface SliceSettings {
  inset: number; // Pixel padding inside each cell
}

export interface SlicedSticker {
  id: string;
  originalUrl: string; // Blob URL of the raw slice
  processedUrl: string | null; // Blob URL after BG removal & resize
  index: number;
  isSelected: boolean;
}

export interface ExportConfig {
  mainId: string | null;
  tabId: string | null;
  startNumber: number;
  filenamePrefix: string;
}
