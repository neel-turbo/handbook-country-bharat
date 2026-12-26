import { useLayoutEffect, useRef } from 'react'

let ctx
/**
 * Text in an Indian script. Letters such as Telugu ద్ర, Tibetan ་ལྡ or Urdu ک reach far above or below
 * the line, by an amount that differs for every word. This measures the drawn shape and reserves
 * exactly that room, and shrinks a long name so that it stays on one line.
 */
export default function Native({ text, lang, as: Tag = 'strong', gap = 0.1, fit = true, className }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const el = ref.current, font = () => {
      ctx ??= document.createElement('canvas').getContext('2d')
      el.style.cssText = ''
      let cs = getComputedStyle(el), size = parseFloat(cs.fontSize)
      const measure = () => { ctx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`; return ctx.measureText(text) }
      let m = measure()
      const room = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) - parseFloat(getComputedStyle(el.parentElement).paddingRight)
      if (fit && room > 60 && m.width > room) { size = Math.max(size * 0.5, (size * room) / m.width * 0.98); el.style.fontSize = `${size}px`; m = measure() }
      const up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent, fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent
      const line = Math.max(up + down, size) * 1.06, base = (line - fa - fd) / 2 + fa
      el.style.lineHeight = `${line}px`
      el.style.paddingTop = `${Math.max(0, up - base)}px`
      el.style.paddingBottom = `${Math.max(0, down - (line - base)) + size * gap}px`
    }
    font()
    let on = true
    document.fonts?.load?.(`${getComputedStyle(el).fontWeight} 40px Bharat`, text).then(() => on && font()).catch(() => {})
    const ro = new ResizeObserver(() => { if (Math.abs((ro.w ?? 0) - el.parentElement.clientWidth) > 1) { ro.w = el.parentElement.clientWidth; font() } })
    ro.observe(el.parentElement)
    return () => { on = false; ro.disconnect() }
  }, [text, gap, fit])
  return <Tag ref={ref} className={className} lang={lang} dir={lang === 'ur' ? 'rtl' : undefined}>{text}</Tag>
}
