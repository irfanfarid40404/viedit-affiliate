export type FontFamilyKey =
  | 'TikTok Classic'
  | 'iPhone'
  | 'TikTok Sans'
  | 'Classic'
  | 'Modern'
  | 'Serif'
  | 'Sans'
  | 'Bold'
  | 'Elegant'
  | 'Handwriting'
  | 'Retro'
  | 'Minimal'

export interface FontOption {
  label: FontFamilyKey
  fontFamily: string
  sample: string
}

export const FONT_OPTIONS: FontOption[] = [
  {
    label: 'TikTok Classic',
    fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    sample: 'TikTok Classic',
  },
  {
    label: 'iPhone',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Helvetica Neue', sans-serif",
    sample: 'iPhone',
  },
  {
    label: 'TikTok Sans',
    fontFamily: "'DM Sans', 'Plus Jakarta Sans', sans-serif",
    sample: 'TikTok Sans',
  },
  { label: 'Classic', fontFamily: "'Cinzel', serif", sample: 'Classic' },
  { label: 'Modern', fontFamily: "'Montserrat', sans-serif", sample: 'Modern' },
  { label: 'Serif', fontFamily: "'Playfair Display', serif", sample: 'Serif' },
  { label: 'Sans', fontFamily: "'Inter', sans-serif", sample: 'Sans' },
  { label: 'Bold', fontFamily: "'Anton', sans-serif", sample: 'Bold' },
  { label: 'Elegant', fontFamily: "'Dancing Script', cursive", sample: 'Elegant' },
  { label: 'Handwriting', fontFamily: "'Dancing Script', cursive", sample: 'Handwriting' },
  { label: 'Retro', fontFamily: "'Righteous', cursive", sample: 'Retro' },
  { label: 'Minimal', fontFamily: "'Space Grotesk', sans-serif", sample: 'Minimal' },
]

export const FONT_MAP: Record<string, string> = Object.fromEntries(
  FONT_OPTIONS.map((opt) => [opt.label, opt.fontFamily])
)

export interface TextShadowStyle {
  enabled: boolean
  color: string
  blur: number
  offsetX: number
  offsetY: number
}

export interface TextStrokeStyle {
  enabled: boolean
  color: string
  width: number
}

export interface WordStyleOverride {
  color?: string
  fontSize?: number
  bold?: boolean
}

export interface TextItem {
  id: string
  text: string
  fontFamily: FontFamilyKey
  fontSize: number
  color: string
  backgroundColor?: string
  x: number // percentage (0-100) or pixel
  y: number // percentage (0-100) or pixel
  rotation: number // degrees
  scale: number
  opacity: number // 0-1
  startTime: number // seconds (e.g. 0 to 16)
  endTime: number // seconds (e.g. 0 to 16)
  bold: boolean
  italic: boolean
  underline: boolean
  shadow: TextShadowStyle
  stroke: TextStrokeStyle
  letterSpacing?: number
  lineHeight?: number
  textAlign?: 'left' | 'center' | 'right'
  wordStyles?: Record<number, WordStyleOverride>
}

export interface TextToken {
  text: string
  isSpace: boolean
  wordIndex?: number
}

/** Split text into lines and word/whitespace tokens with stable 0-based word indices. */
export function tokenizeTextLines(text: string): TextToken[][] {
  let wordIndex = 0
  return (text || '').split('\n').map((line) => {
    const parts = line.split(/(\s+)/).filter((p) => p.length > 0)
    return parts.map((part) => {
      if (/^\s+$/.test(part)) {
        return { text: part, isSpace: true }
      }
      const idx = wordIndex++
      return { text: part, isSpace: false, wordIndex: idx }
    })
  })
}
