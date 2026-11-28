// Modo wireframe (solo desarrollo): ?wireframe=1 lo activa y ?wireframe=0 lo desactiva.
// La elección se guarda en sessionStorage para que se mantenga al navegar.
import './wireframe.css'

const STORAGE_KEY = 'votium:wireframe'
const SVG_NS = 'http://www.w3.org/2000/svg'

const PLACEHOLDER_IMG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="${SVG_NS}" viewBox="0 0 100 100" preserveAspectRatio="none">` +
      '<rect width="100" height="100" fill="#c9c9c9"/>' +
      '<line x1="0" y1="0" x2="100" y2="100" stroke="#8a8a8a" stroke-width="1" vector-effect="non-scaling-stroke"/>' +
      '<line x1="100" y1="0" x2="0" y2="100" stroke="#8a8a8a" stroke-width="1" vector-effect="non-scaling-stroke"/>' +
      '</svg>',
  )

function isEnabled(): boolean {
  const param = new URLSearchParams(window.location.search).get('wireframe')
  try {
    if (param === '1') sessionStorage.setItem(STORAGE_KEY, '1')
    if (param === '0') sessionStorage.removeItem(STORAGE_KEY)
    return sessionStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return param === '1'
  }
}

function placeholderImage(img: HTMLImageElement): void {
  if (img.dataset.wf) return
  img.dataset.wf = '1'
  img.removeAttribute('srcset')
  img.src = PLACEHOLDER_IMG
}

// Agrega una caja con X sin tocar los nodos que maneja React (solo se ocultan por CSS).
function placeholderIcon(svg: SVGSVGElement): void {
  if (svg.dataset.wf) return
  svg.dataset.wf = '1'
  const group = document.createElementNS(SVG_NS, 'g')
  group.setAttribute('class', 'wf-x')
  group.setAttribute('stroke-width', '1.2')
  const rect = document.createElementNS(SVG_NS, 'rect')
  Object.entries({ x: '2', y: '2', width: '20', height: '20' }).forEach(
    ([k, v]) => rect.setAttribute(k, v),
  )
  group.appendChild(rect)
  for (const [x1, y1, x2, y2] of [
    ['2', '2', '22', '22'],
    ['22', '2', '2', '22'],
  ]) {
    const line = document.createElementNS(SVG_NS, 'line')
    Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) =>
      line.setAttribute(k, v),
    )
    group.appendChild(line)
  }
  svg.appendChild(group)
}

function apply(root: ParentNode): void {
  root.querySelectorAll('img').forEach(placeholderImage)
  root.querySelectorAll<SVGSVGElement>('svg.lucide').forEach(placeholderIcon)
}

if (isEnabled()) {
  document.documentElement.classList.add('wireframe')
  apply(document)
  new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes') {
        // React cambió el src de una imagen ya reemplazada: volver a reemplazarla.
        const img = m.target as HTMLImageElement
        if (img.src !== PLACEHOLDER_IMG) {
          delete img.dataset.wf
          placeholderImage(img)
        }
        continue
      }
      m.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return
        if (node instanceof HTMLImageElement) placeholderImage(node)
        else if (
          node instanceof SVGSVGElement &&
          node.classList.contains('lucide')
        )
          placeholderIcon(node)
        apply(node)
      })
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src'],
  })
}
