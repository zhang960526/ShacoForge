import { createElement, useEffect, useRef, useState, type ReactNode } from 'react'

declare const SHACO_FACTORY_LOOP_URL: string
declare const SHACO_FACTORY_STILL_URL: string

function ConveyorScene() {
  const image = useRef<HTMLImageElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!image.current) return
    let inView = false
    const sync = () => setVisible(inView && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    })
    observer.observe(image.current)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return createElement('picture', null,
    visible && createElement('source', { media: '(prefers-reduced-motion: no-preference)', srcSet: SHACO_FACTORY_LOOP_URL }),
    createElement('img', { ref: image, src: SHACO_FACTORY_STILL_URL, className: 'shaco-factory-scene',
      width: 432, height: 286, alt: '', draggable: false }))
}

export function FactoryFrame({ hero, children }: { hero: boolean; children: ReactNode }) {
  return createElement('div', { className: 'shaco-factory-frame' }, children, hero && createElement(ConveyorScene))
}
