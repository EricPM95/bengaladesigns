// (V98b) Mide EN LA CAPTURA (píxeles) la caja de lo que se ve distinto del fondo dentro de un rectángulo: el «cuerpo» de una pieza sin adornos (colecciones, emblemas, escudos).
import sharp from 'sharp'
export async function medirEnLaCaptura(png, { x, y, w, h }, umbral = 40) {
  const { data, info } = await sharp(png).extract({ left: Math.round(x), top: Math.round(y), width: Math.round(w), height: Math.round(h) }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const px = (i, j) => { const k = (j * info.width + i) * 3; return [data[k], data[k + 1], data[k + 2]] }
  const fondo = px(1, 1)
  let l = 1e9, t = 1e9, r = -1, b = -1
  for (let j = 0; j < info.height; j++) for (let i = 0; i < info.width; i++) {
    const p = px(i, j)
    if (Math.abs(p[0] - fondo[0]) + Math.abs(p[1] - fondo[1]) + Math.abs(p[2] - fondo[2]) <= umbral) continue
    if (i < l) l = i; if (i > r) r = i; if (j < t) t = j; if (j > b) b = j
  }
  return r < 0 ? null : { w: r - l + 1, h: b - t + 1, max: Math.max(r - l + 1, b - t + 1), cx: x + (l + r + 1) / 2, cy: y + (t + b + 1) / 2 }
}
export const capturaPng = async (a) => Buffer.from((await a.cdp('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')
