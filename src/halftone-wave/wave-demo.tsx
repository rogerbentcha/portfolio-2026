import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { CanvasTexture, LinearFilter, ShaderMaterial, Vector2 } from 'three'
import { CARDS, DURATION, FS, geometry, KEYS, kf, PHASES, VS, type CardSpec } from './shader'

const TRACKS = [
  ['uRo', 'ro'], ['uRi', 'ri'], ['uShape', 'shape'], ['uSquash', 'squash'],
  ['uRim', 'rim'], ['uBDisp', 'bdisp'], ['uDot', 'dot'], ['uDissolve', 'dissolve'], ['uArise', 'arise'],
  ['uHole', 'hole'], ['uBurst', 'burst'],
] as const
const LAYERS = ['Dots', 'Colour', 'Colour split', 'Smear', 'Pull'] as const
const ALL_ON = [1, 1, 1, 1, 1]
const SPEEDS = [1, 0.5, 0.25]
const HOLD = 0.35 // the loop rests on the new card for this share of a run before starting again
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches
const START = REDUCED ? 0.45 : 0 // with reduced motion, hold one frame from the middle of the change

/** What one card shows this frame: progress (< 0 while it waits), the press before the click, and the layers. */
interface Frame {
  t: number
  press: number
  on: number[]
}

interface PlaneProps {
  view: number
  card: CardSpec
  /** Brightness of the dots: the banner's clip is brighter than the first one. */
  gain?: number
  /** Called once per frame with the time step; says what to draw. */
  drive: (delta: number) => Frame
}

function WavePlane({ view, card, gain = 1, drive }: PlaneProps) {
  const { size, viewport } = useThree()
  const mat = useRef<ShaderMaterial>(null)
  const S = (size.width * viewport.dpr) / card.lw // device pixels per card pixel
  const params = useMemo(() => {
    const tex = (['a', 'b'] as const).map((k) => {
      const t = new CanvasTexture(card.draw(k, S))
      t.minFilter = LinearFilter
      t.generateMipmaps = false
      return t
    })
    const geo = geometry(card)
    const uniforms: Record<string, { value: unknown }> = {
      uFrom: { value: tex[0] }, uTo: { value: tex[1] },
      uRes: { value: new Vector2() }, uCard: { value: geo.card }, uOrigin: { value: geo.origin },
      uBtn: { value: geo.button }, uT: { value: 0 }, uTime: { value: 0 }, uCell: { value: 5 * S },
      uS: { value: S }, uView: { value: view }, uOn: { value: [1, 1, 1, 1] }, uPull: { value: 1 },
      uRadius: { value: card.radius }, uAxis: { value: card.axis }, uCentre: { value: card.centre },
      uHoleC: { value: card.hole }, uPal: { value: card.pal }, uRimMode: { value: card.rim }, uPress: { value: 0 },
      uGain: { value: gain },
    }
    for (const [u] of TRACKS) uniforms[u] = { value: 0 }
    return { vertexShader: VS, fragmentShader: FS, uniforms, dispose: () => tex.forEach((t) => t.dispose()) }
  }, [S, view, card, gain])
  useEffect(() => params.dispose, [params])

  useFrame((state, delta) => {
    const f = drive(delta)
    const t = Math.min(Math.max(f.t, 0), 1)
    const u = mat.current!.uniforms
    state.gl.getDrawingBufferSize(u.uRes.value as Vector2)
    u.uT.value = t
    u.uTime.value = state.clock.elapsedTime
    u.uOn.value = f.on.slice(0, 4)
    u.uPull.value = f.on[4]
    u.uPress.value = f.press
    for (const [name, key] of TRACKS) u[name].value = kf(KEYS[key], t)
    // still waiting for its click: both fronts out of the card, so it shows the old state untouched
    if (f.t < 0) u.uRo.value = u.uRi.value = -1
  })

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial key={params.uniforms.uS.value as number} ref={mat} args={[params]} />
    </mesh>
  )
}

/** Whether the stage is near the screen, and whether the fonts the card textures draw are in. */
function useLive(box: RefObject<HTMLDivElement | null>) {
  const [inView, setInView] = useState(false)
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true))
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '100px' })
    io.observe(box.current!)
    return () => io.disconnect()
  }, [box])
  return { inView, fontsReady }
}

/** What the frame loop reads and the controls write, kept out of React state so scrubbing never re-renders. */
interface Clock {
  t: number
  playing: boolean
  speed: number
  on: number[]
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

/** One live copy of the effect on the boarding card, with its own play button, scrubber and speed. */
export function WaveDemo({ view = 0, on = ALL_ON, layers = false, caption }: WaveDemoProps) {
  const clock = useRef<Clock>({ t: START, playing: !REDUCED, speed: 1, on: [...on] })
  const range = useRef<HTMLInputElement>(null)
  const phase = useRef<HTMLSpanElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(!REDUCED)
  const [speed, setSpeed] = useState(1)
  const [layerOn, setLayerOn] = useState(on)
  const { inView, fontsReady } = useLive(box)

  const play = (p: boolean) => {
    if (p && clock.current.t >= 1) clock.current.t = 0
    clock.current.playing = p
    setPlaying(p)
  }

  const drive = (delta: number): Frame => {
    const c = clock.current
    if (c.playing) {
      // cap the step: after a pause off-screen, delta covers the whole time away
      c.t += (Math.min(delta, 0.05) * c.speed) / DURATION
      if (c.t > 1 + HOLD) c.t = 0
    }
    const t = Math.min(c.t, 1)
    if (range.current) range.current.value = String(t)
    if (phase.current) phase.current.textContent = PHASES.find((p) => t <= p.end)!.name
    return { t, press: 0, on: c.on }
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
              <WavePlane view={view} card={CARDS.boarding} drive={drive} />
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

/** The banner's stage, in reference px, and the cards on it. Each canvas is its card plus an 8 px margin. */
const STAGE_W = 728
const STAGE_H = 390
const LOOP = 2.92 // seconds: the clip cuts back to the start every 146 frames at 50 fps
// at: when the card's wave starts, in seconds into the loop. pace: how much slower than the first clip each
// phase runs (Gather, Rise, Release, Settle). The deploy dome shoots up, the pill's front crawls along its length,
// and every card settles slower.
const BANNER = [
  { name: 'boarding', card: CARDS.boarding, at: 0, pace: [1, 1, 1, 1.8], box: [20, 25, 296, 337] },
  { name: 'deploy', card: CARDS.deploy, at: 0.3, pace: [1, 0.8, 1.3, 1.4], box: [318, 23, 386, 264] },
  { name: 'pill', card: CARDS.pill, at: 0.58, pace: [1, 1.6, 1, 1.5], box: [318, 286, 386, 77] },
] as const

const ease = (a: number, b: number, x: number) => {
  const u = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return u * u * (3 - 2 * u)
}
/** Progress of a card s seconds after its wave starts (< 0 before), each phase slowed by its pace. */
function progress(s: number, pace: readonly number[]) {
  let u = s / DURATION
  let t0 = 0
  for (let i = 0; i < PHASES.length; i++) {
    const dur = (PHASES[i].end - t0) * pace[i]
    if (u <= dur || i === PHASES.length - 1) return t0 + u / pace[i]
    u -= dur
    t0 = PHASES[i].end
  }
  return 1
}
/** The press before a card's click, s seconds after its wave starts: down for 0.07 s, held, up as the dots start. */
const press = (s: number) => ease(-0.19, -0.12, s) * (1 - ease(-0.03, 0.04, s))

/** Seconds into the banner's loop, from the first frame or the last click; with reduced motion, one frame
 * that shows all three cards at different stages. */
function loopTime(start: { current: number | null }) {
  if (REDUCED) return 1
  const ms = performance.now()
  start.current ??= ms
  return ((ms - start.current) / 1000) % LOOP
}

/** The three cards of the clip, changing one after the other on one clock. Click to restart. */
export function BannerDemo({ caption }: { caption: string }) {
  const box = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])
  const start = useRef<number | null>(null)
  const { inView, fontsReady } = useLive(box)

  return (
    <figure className="wave-demo">
      <div
        className="wave-demo__stage wave-banner"
        ref={box}
        role="img"
        aria-label={caption}
        onClick={() => (start.current = performance.now())}
      >
        {fontsReady &&
          BANNER.map((b, i) => (
            <div
              key={b.name}
              ref={(el) => {
                cards.current[i] = el
              }}
              className="wave-banner__card"
              style={{
                left: `${(b.box[0] / STAGE_W) * 100}%`,
                top: `${(b.box[1] / STAGE_H) * 100}%`,
                width: `${(b.box[2] / STAGE_W) * 100}%`,
                height: `${(b.box[3] / STAGE_H) * 100}%`,
              }}
            >
              <Canvas flat linear dpr={[1, 2]} frameloop={inView ? 'always' : 'never'} gl={{ antialias: false }}>
                <WavePlane
                  view={0}
                  card={b.card}
                  gain={1.5}
                  drive={() => {
                    const s = loopTime(start) - b.at
                    const p = press(s)
                    // the whole card dips with its button, about its centre
                    const el = cards.current[i]
                    if (el) el.style.transform = p ? `scale(${1 - 0.017 * p})` : ''
                    return { t: progress(s, b.pace), press: p, on: ALL_ON }
                  }}
                />
              </Canvas>
            </div>
          ))}
      </div>
      <figcaption className="wave-demo__caption body">{caption}</figcaption>
    </figure>
  )
}
