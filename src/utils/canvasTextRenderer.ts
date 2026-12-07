import { FONT_MAP, tokenizeTextLines, type TextItem } from '@/types/text'

/**
 * Render a TextItem onto a 2D Canvas, supporting multi-line alignment
 * and per-word color, fontSize, and bold overrides.
 */
export function drawTextItemOnCanvas(
  ctx: CanvasRenderingContext2D,
  item: TextItem,
  canvasW: number,
  canvasH: number
) {
  if (!item.text || !item.text.trim()) return

  ctx.save()
  const posX = (item.x / 100) * canvasW
  const posY = (item.y / 100) * canvasH
  ctx.translate(posX, posY)

  if (item.rotation) {
    ctx.rotate((item.rotation * Math.PI) / 180)
  }

  // Exact proportional scaling to match 720x1280 canonical video
  const resScale = canvasH / 1280
  const effectiveScale = (item.scale || 1) * resScale
  ctx.scale(effectiveScale, effectiveScale)
  ctx.globalAlpha = item.opacity !== undefined ? item.opacity : 1

  const fontStyle = item.italic ? 'italic ' : ''
  const baseWeight = item.bold ? 'bold ' : 'normal '
  const baseSize = item.fontSize || 32
  const fontFamily = FONT_MAP[item.fontFamily] || 'sans-serif'
  const align = item.textAlign || 'center'
  const lineHeight = baseSize * (item.lineHeight || 1.25)

  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'

  const lines = tokenizeTextLines(item.text)
  const lineLayouts = lines.map((tokens) => {
    let lineWidth = 0
    const measured = tokens.map((tok) => {
      const ws = tok.wordIndex !== undefined ? item.wordStyles?.[tok.wordIndex] : undefined
      const wSize = ws?.fontSize || baseSize
      const wWeight = ws?.bold !== undefined ? (ws.bold ? 'bold ' : 'normal ') : baseWeight
      const wColor = ws?.color || item.color || '#ffffff'
      const font = `${fontStyle}${wWeight}${wSize}px ${fontFamily}`
      ctx.font = font
      const width = ctx.measureText(tok.text).width
      lineWidth += width
      return { ...tok, width, font, wSize, wColor }
    })
    return { tokens: measured, lineWidth }
  })

  const maxWidth = Math.max(0, ...lineLayouts.map((l) => l.lineWidth))
  const totalHeight = lineLayouts.length * lineHeight
  const startLineY = -(totalHeight / 2) + lineHeight / 2

  for (let i = 0; i < lineLayouts.length; i++) {
    const { tokens, lineWidth } = lineLayouts[i]
    const lineY = startLineY + i * lineHeight

    let cursorX = -lineWidth / 2
    if (align === 'left') cursorX = -maxWidth / 2
    else if (align === 'right') cursorX = maxWidth / 2 - lineWidth

    // Background box for the line
    if (item.backgroundColor && item.backgroundColor !== 'transparent') {
      const padX = baseSize * 0.4
      const padY = baseSize * 0.2
      ctx.save()
      ctx.shadowColor = 'transparent'
      ctx.shadowBlur = 0
      ctx.fillStyle = item.backgroundColor
      ctx.fillRect(cursorX - padX, lineY - baseSize / 2 - padY, lineWidth + padX * 2, baseSize + padY * 2)
      ctx.restore()
    }

    for (const tok of tokens) {
      ctx.font = tok.font

      if (item.shadow?.enabled) {
        ctx.shadowColor = item.shadow.color || 'rgba(0,0,0,0.8)'
        ctx.shadowBlur = item.shadow.blur || 8
        ctx.shadowOffsetX = item.shadow.offsetX || 2
        ctx.shadowOffsetY = item.shadow.offsetY || 2
      } else {
        ctx.shadowColor = 'transparent'
        ctx.shadowBlur = 0
      }

      if (!tok.isSpace && item.stroke?.enabled) {
        ctx.strokeStyle = item.stroke.color || '#000000'
        ctx.lineWidth = (item.stroke.width || 2) * 2
        ctx.lineJoin = 'round'
        ctx.strokeText(tok.text, cursorX, lineY)
      }

      ctx.fillStyle = tok.wColor
      ctx.fillText(tok.text, cursorX, lineY)

      if (!tok.isSpace && item.underline) {
        ctx.save()
        ctx.shadowColor = 'transparent'
        ctx.shadowBlur = 0
        ctx.strokeStyle = tok.wColor
        ctx.lineWidth = Math.max(2, tok.wSize / 14)
        ctx.beginPath()
        ctx.moveTo(cursorX, lineY + tok.wSize * 0.45)
        ctx.lineTo(cursorX + tok.width, lineY + tok.wSize * 0.45)
        ctx.stroke()
        ctx.restore()
      }

      cursorX += tok.width
    }
  }

  ctx.restore()
}
