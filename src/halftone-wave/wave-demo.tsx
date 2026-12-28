import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { CanvasTexture, LinearFilter, ShaderMaterial, Vector2 } from 'three'
import { cardTex, DURATION, FS, GEOMETRY, KEYS, kf, LW, PHASES, VS } from './shader'

const TRACKS = [
  ['uRo', 'ro'], ['uRi', 'ri'], ['uShape', 'shape'], ['uSquash', 'squash'],
  ['uRim', 'rim'], ['uBDisp', 'bdisp'], ['uDot', 'dot'], ['uDissolve', 'dissolve'], ['uArise', 'arise'],
  ['uHole', 'hole'], ['uBurst', 'burst'],
] as const
const LAYERS = ['Dots', 'Colour', 'Colour split', 'Smear', 'Pull'] as const
const SPEEDS = [1, 0.5, 0.25]
const HOLD = 0.35 // the loop rests on the new card for this share of a run before starting again
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches
const START = REDUCED ? 0.45 : 0 // with reduced motion, hold one frame from the middle of the change

/** What the frame loop reads and the controls write, kept out of React state so scrubbing never re-renders. */
interface Clock {
  t: number
  playing: boolean
  speed: number
  on: number[]
}

interface PlaneProps {
  view: number
  clockRef: RefObject<Clock>
  /** The scrubber and phase label, moved straight from the frame loop. */
  rangeRef: RefObject<HTMLInputElement | null>
  phaseRef: RefObject<HTMLSpanElement | null>
}

function WavePlane({ view, clockRef, rangeRef, phaseRef }: PlaneProps) {
  const { size, viewport } = useThree()
  const mat = useRef<ShaderMaterial>(null)
  const S = (size.width * viewport.dpr) / LW // device pixels per card pixel
  const params = useMemo(() => {
    const tex = (['a', 'b'] as const).map((k) => {
      const t = new CanvasTexture(cardTex(k, S))
      t.minFilter = LinearFilter
      t.generateMipmaps = false
      return t
    })
    const uniforms: Record<string, { value: unknown }> = {
      uFrom: { value: tex[0] }, uTo: { value: tex[1] },
      uRes: { value: new Vector2() }, uCard: { value: GEOMETRY.card }, uOrigin: { value: GEOMETRY.origin },
      uBtn: { value: GEOMETRY.button }, uT: { value: 0 }, uTime: { value: 0 }, uCell: { value: 7 * S },
      uS: { value: S }, uView: { value: view }, uOn: { value: [1, 1, 1, 1] }, uPull: { value: 1 },
    }
    for (const [u] of TRACKS) uniforms[u] = { value: 0 }
    return { vertexShader: VS, fragmentShader: FS, uniforms, dispose: () => tex.forEach((t) => t.dispose()) }
  }, [S, view])
  useEffect(() => params.dispose, [params])

  useFrame((state, delta) => {
    const clock = clockRef.current
    if (clock.playing) {
      // cap the step: after a pause off-screen, delta covers the whole time away
      clock.t += (Math.min(delta, 0.05) * clock.speed) / DURATION
      if (clock.t > 1 + HOLD) clock.t = 0
    }
    const t = Math.min(clock.t, 1)
    const u = mat.current!.uniforms
    state.gl.getDrawingBufferSize(u.uRes.value as Vector2)
    u.uT.value = t
    u.uTime.value = state.clock.elapsedTime
    u.uOn.value = clock.on.slice(0, 4)
    u.uPull.value = clock.on[4]
    for (const [name, key] of TRACKS) u[name].value = kf(KEYS[key], t)
    const range = rangeRef.current, phase = phaseRef.current
    if (range) range.value = String(t)
    if (phase) phase.textContent = PHASES.find((p) => t <= p.end)!.name
  })

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial key={params.uniforms.uS.value as number} ref={mat} args={[params]} />
    </mesh>
  )
}

interface WaveDemoProps {
  /** 0 the effect, 1 the fronts, 2 white dots, 3 coloured dots. */
  view?: number
  /** Which layers are on: dots, colour, colour split, smear, squash. */
  on?: number[]
  /** Show a switch per layer. */
  layers?: boolean
  caption: string
}

/** One live copy of the effect with its own play button, scrubber and speed. */
export function WaveDemo({ view = 0, on = [1, 1, 1, 1, 1], layers = false, caption }: WaveDemoProps) {
  const clock = useRef<Clock>({ t: START, playing: !REDUCED, speed: 1, on: [...on] })
  const range = useRef<HTMLInputElement>(null)
  const phase = useRef<HTMLSpanElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(!REDUCED)
  const [speed, setSpeed] = useState(1)
  const [layerOn, setLayerOn] = useState(on)
  const [inView, setInView] = useState(false)
  const [fontsReady, setFontsReady] = useState(false)

  useEffect(() => {
    // the card textures draw Inter into a canvas, so wait for it
    document.fonts.ready.then(() => setFontsReady(true))
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '100px' })
    io.observe(box.current!)
    return () => io.disconnect()
  }, [])

  const play = (p: boolean) => {
    if (p && clock.current.t >= 1) clock.current.t = 0
    clock.current.playing = p
    setPlaying(p)
  }

  return (
    <figure className="wave-demo">
      <div className="wave-demo__stage" ref={box}>
        <div className="wave-demo__canvas">
          {fontsReady && (
            <Canvas
              flat
              linear
              dpr={[1, 2]}
              frameloop={inView ? 'always' : 'never'}
              gl={{ antialias: false }}
              aria-label={caption}
              role="img"
              onClick={() => {
                clock.current.t = 0
                play(true)
              }}
            >
              <WavePlane view={view} clockRef={clock} rangeRef={range} phaseRef={phase} />
            </Canvas>
          )}
        </div>
      </div>

      <div className="wave-demo__controls">
        <button type="button" className="wave-btn label" onClick={() => play(!playing)} aria-pressed={playing}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <input
          ref={range}
          className="wave-demo__range"
          type="range"
          min={0}
          max={1}
          step={0.001}
          defaultValue={START}
          aria-label="Progress"
          onInput={(e) => {
            clock.current.t = Number(e.currentTarget.value)
            play(false)
          }}
        />
        <span ref={phase} className="wave-demo__phase label" aria-live="off" />
        <select
          className="wave-demo__speed label"
          aria-label="Speed"
          value={speed}
          onChange={(e) => {
            clock.current.speed = Number(e.target.value)
            setSpeed(clock.current.speed)
          }}
        >
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s === 1 ? '1×' : s === 0.5 ? '½×' : '¼×'}
            </option>
          ))}
        </select>
      </div>

      {layers && (
        <div className="wave-demo__layers" role="group" aria-label="Layers">
          {LAYERS.map((name, i) => (
            <label key={name} className="wave-chip label">
              <input
                type="checkbox"
                checked={layerOn[i] === 1}
                onChange={(e) => {
                  const next = layerOn.map((v, j) => (j === i ? Number(e.target.checked) : v))
                  clock.current.on = next
                  setLayerOn(next)
                }}
              />
              {name}
            </label>
          ))}
        </div>
      )}

      <figcaption className="wave-demo__caption body">{caption}</figcaption>
    </figure>
  )
}
