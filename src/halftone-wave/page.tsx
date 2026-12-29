import { Link } from 'react-router'
import { Code } from './code'
import { FS, PHASES } from './shader'
import shaderSrc from './shader.ts?raw'
import { BannerDemo, WaveDemo } from './wave-demo'
import demoSrc from './wave-demo.tsx?raw'
import './halftone-wave.css'

const FRAMES = [
  ['008', '0.04 s', 'The button starts to break into dots.'],
  ['016', '0.19 s', 'Everything starts to fall toward the click and splits into colours.'],
  ['028', '0.42 s', 'Pulled in as far as it goes: the plane has dropped 19 px.'],
  ['034', '0.53 s', 'The pull lets go and the content snaps back. The front rises as an arch.'],
  ['040', '0.64 s', 'Old content piles up against it.'],
  ['046', '0.75 s', 'The front reaches the top. The new card opens in the middle.'],
  ['056', '0.94 s', 'The new card is thrown out of the same hole, bulging around the click.'],
  ['072', '1.25 s', 'A rainbow stays on the edge. The colour split fades.'],
  ['095', '1.68 s', 'Settled.'],
]

const PHASE_TEXT = [
  'The click. The button dithers away and a flat band of small dots grows from the bottom. Everything above falls toward the click, like into a black hole: it shrinks toward it, rows close to it are pulled in further and bend, and the content splits into rainbow copies.',
  'The black hole lets go: the old content snaps back, a hair past where it was, and the dots burst out of the click. The band bends into an arch and sweeps up in about a sixth of a second. Rows just ahead of it are squashed into it and jump sideways.',
  'An opening grows in the middle of the band. The new card is thrown out of the black hole: a little too big, its rows bulging around the click, it settles back to its size over the next second, still split into colours and drawn as dots.',
  'The band shrinks to a rainbow rim on the card edge, then fades. The new card sharpens.',
]

/**
 * The lines of `src` from the first one containing `from` to the next one containing `to`.
 * A `to` of `}` means the function's own closing brace, alone at column 0.
 */
function pick(src: string, from: string, to: string) {
  const lines = src.split('\n')
  const a = lines.findIndex((l) => l.includes(from))
  const b = lines.findIndex((l, i) => i > a && (to === '}' ? l === to : l.includes(to)))
  if (a < 0 || b < 0) throw new Error(`pick: "${from}" … "${to}" not found`)
  return lines.slice(a, b + 1).join('\n')
}

/** An interactive note: the halftone wave transition, taken apart and rebuilt as one shader. */
export function HalftoneWavePage() {
  return (
    <div className="note-page">
      <title>How the halftone wave works · Roger BENTCHA</title>
      <meta
        name="description"
        content="A card transition with a wave of rainbow dots, taken apart frame by frame and rebuilt as one fragment shader. Live demos and code."
      />

      <header className="note-header">
        <Link className="sp-mention label" to="/">
          Roger BENTCHA
        </Link>
        <p className="label note-kicker">Notes · Shaders</p>
        <h1 className="sp-headline display-xl">How the halftone wave works</h1>
        <p className="body app-copy">
          Three cards change state, one after the other, behind a wave of dots. I took the clip
          apart frame by frame and rebuilt it as one fragment shader. Everything below is live:
          play it, scrub it, slow it down, switch layers off.
        </p>
      </header>

      <main id="main" className="note">
        <BannerDemo caption="The whole clip: three cards, one shader. Click to replay." />

        <section className="note-section">
          <h2 className="headline">What the clip shows</h2>
          <p className="body app-copy">
            I started with the boarding card alone. That clip runs at 53 frames a second and the
            change takes 94 frames: 1.8 seconds. These are nine of them, timed from the click.
          </p>
          <ol className="note-frames">
            {FRAMES.map(([n, time, text]) => (
              <li key={n}>
                <img src={`/notes/halftone-wave/v${n}.jpg`} width={240} height={272} alt={text} loading="lazy" />
                <span className="label">{time}</span>
                <span className="body app-copy">{text}</span>
              </li>
            ))}
          </ol>
          <p className="body app-copy">It happens in four phases:</p>
          <div className="note-timeline" aria-hidden="true">
            {PHASES.map((p, i) => (
              <span key={p.name} className="label" style={{ flexGrow: p.end - (PHASES[i - 1]?.end ?? 0) }}>
                {p.name}
              </span>
            ))}
          </div>
          <dl className="note-phases">
            {PHASES.map((p, i) => (
              <div key={p.name}>
                <dt className="label">{p.name}</dt>
                <dd className="body app-copy">{PHASE_TEXT[i]}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="note-section">
          <h2 className="headline">Two pictures and a number</h2>
          <p className="body app-copy">
            The shader only sees two pictures of the card, the old state and the new one, each drawn
            into a canvas and used as a texture. It also gets the progress <code>t</code>, from 0 to
            1.
          </p>
          <p className="body app-copy">
            One number is not enough to drive eleven moving parts, each with its own timing. So
            JavaScript turns <code>t</code> into eleven values with keyframes I read off the clip, and
            sends each one to the shader as a uniform.
          </p>
          <Code lang="typescript" title="shader.ts" code={pick(shaderSrc, '// The timeline.', '} satisfies')} />
          <Code lang="typescript" title="shader.ts" code={pick(shaderSrc, '/** The value of one keyframed', '}')} />
        </section>

        <section className="note-section">
          <h2 className="headline">1. One front, two shapes</h2>
          <p className="body app-copy">
            Everything follows a front: a line that has or has not reached each pixel yet. While
            the dots gather it is flat. Then it bends into an arch whose centre sits below the card,
            so the middle reaches the top first. A second front, an oval in the middle, opens to let
            the new card out.
          </p>
          <WaveDemo view={1} caption="Orange: the outer front. Blue: the opening. Grey: where the dots live." />
          <Code lang="glsl" title="fragment shader" code={pick(FS, '// how far the front must travel', 'float holeDist')} />
        </section>

        <section className="note-section">
          <h2 className="headline">2. Dots, one per cell</h2>
          <p className="body app-copy">
            The card is cut into 5 px cells. Each cell asks once, at its centre, how deep it sits in
            the band, and draws one rounded square sized by that. A random number per cell drops
            some of them, so the edge of the band looks ragged, not ruled.
          </p>
          <WaveDemo view={2} caption="Only the dots, in white." />
          <Code lang="glsl" title="fragment shader" code={pick(FS, '// ---- dots, one per cell', 'dotm *= mix')} />
        </section>

        <section className="note-section">
          <h2 className="headline">3. Colour by depth</h2>
          <p className="body app-copy">
            The colour comes from depth too. On the boarding card: yellow and orange at the leading
            edge, then red, magenta, violet and blue deep inside. Each card brings its own six
            colours. A small shift from left to right and a little
            noise per dot keep the stripes from looking printed.
          </p>
          <WaveDemo view={3} caption="The same dots, coloured." />
          <Code lang="glsl" title="fragment shader" code={pick(FS, '// the band, from its front', '}')} />
        </section>

        <section className="note-section">
          <h2 className="headline">4. The black hole</h2>
          <p className="body app-copy">
            The click is a black hole. While the dots gather, the old card falls into it: each
            pixel reads the texture a little further from the click, so the picture shrinks toward
            it. The pull has two parts. A zoom moves everything by the same share of its distance,
            about 8%. A fixed pull of about 14 px moves near rows as much as far ones, so near the
            click they move twice as far and bend. Then the hole lets go and the content snaps back.
          </p>
          <p className="body app-copy">
            The new card comes out of the same hole: the same field, run backwards. It is thrown
            out of the click, so it starts a little too big and its rows near the click bulge up
            around it, then it settles back to its size over the next second. I measured the pull
            by tracking each block of text frame by frame in the clip.
            The grid of dots goes through the same field: the band dips into the click while it
            gathers, then the dots burst out of it when the hole lets go.
          </p>
          <p className="body app-copy">
            Both use the same lens: nine reads of the texture at slightly different zooms, each with
            its own colour weight. Red reads are zoomed most and blue least, so the copies split
            into a rainbow along the pull.
          </p>
          <WaveDemo on={[0, 0, 1, 0, 1]} caption="Only the pull and the colour split: no dots, no smear." />
          <Code lang="glsl" title="fragment shader" code={pick(FS, '// a lens about c', '}')} />
          <Code lang="glsl" title="fragment shader" code={pick(FS, '// the black hole: one field', 'vec3 B = lens')} />
        </section>

        <section className="note-section">
          <h2 className="headline">5. Squash and smear</h2>
          <p className="body app-copy">
            Just ahead of the front, the old card is read from a little further back, so its content
            piles up against the front like it is being pulled in. Thin rows also jump sideways, 30
            times a second, which gives the glitch.
          </p>
          <WaveDemo on={[0, 0, 0, 1, 1]} caption="Only the squash and the smear." />
          <Code lang="glsl" title="fragment shader" code={pick(FS, '// smear: thin rows', 'float squash')} />
        </section>

        <section className="note-section">
          <h2 className="headline">6. Putting it together</h2>
          <p className="body app-copy">
            The last step decides, per pixel, how much of each card shows. The clicked button
            dithers away in a 2 × 2 pattern. Once the front rises, the old card disappears behind
            it. The new card shows through the opening, still as dots while it is fresh. The dots go
            on top.
          </p>
          <Code lang="glsl" title="fragment shader" code={pick(FS, '// the clicked button dithers away', 'vec3 col = mix(B')} />
          <WaveDemo
            layers
            caption="The boarding card on its own. Click it to replay, drag to scrub, switch a layer off to see what it adds."
          />
        </section>

        <section className="note-section">
          <h2 className="headline">7. Three cards, one shader</h2>
          <p className="body app-copy">
            The banner runs the same shader and the same timeline on three cards. Each card only
            says where it is: its size, its corners, its button, its colours and which way the
            wave runs. The deploy card rises in warm colours, red at the front and gold inside.
            The call pill is too short to rise, so its wave runs sideways, from Join to the left,
            in cool colours.
          </p>
          <p className="body app-copy">
            In the clip the cards start 0.3 s apart, and the loop cuts back to the start every
            2.92 s. Before its click, a card is pressed: it dips to 98.3% for 0.07 s and its button
            to 95%, then lets go as the dots start. The first card has no press: the cut hides it.
          </p>
          <Code lang="typescript" title="wave-demo.tsx" code={pick(demoSrc, 'const BANNER', '] as const')} />
          <Code lang="typescript" title="wave-demo.tsx" code={pick(demoSrc, '/** The press before', 'const press')} />
        </section>

        <section className="note-section">
          <h2 className="headline">On a real interface</h2>
          <ul className="note-list body app-copy">
            <li>Draw both states into textures: a canvas as here, or a snapshot of the DOM.</li>
            <li>Pass the click point as the origin, so the wave starts under the finger.</li>
            <li>Keep it short. The clip takes 1.8 s; on a button people press often, run it faster.</li>
            <li>With reduced motion, swap the states with a plain cross-fade.</li>
          </ul>
        </section>
      </main>
    </div>
  )
}
