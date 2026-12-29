import { useEffect, useState } from 'react'
import { createHighlighterCore, type HighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'

// Loaded once, shared by every block: two languages and one theme keep the chunk small.
let highlighter: Promise<HighlighterCore> | undefined
const getHighlighter = () =>
  (highlighter ??= createHighlighterCore({
    themes: [import('shiki/themes/github-light.mjs')],
    langs: [import('shiki/langs/glsl.mjs'), import('shiki/langs/typescript.mjs')],
    engine: createJavaScriptRegexEngine(),
  }))

/** A code block: plain text first, coloured once the highlighter has loaded. */
export function Code({ code, lang, title }: { code: string; lang: 'glsl' | 'typescript'; title: string }) {
  const [html, setHtml] = useState<string>()
  useEffect(() => {
    getHighlighter().then((h) => setHtml(h.codeToHtml(code, { lang, theme: 'github-light' })))
  }, [code, lang])
  return (
    <figure className="code-block">
      <figcaption className="code-block__title label">{title}</figcaption>
      {/* shiki escapes the source; the source is our own shader, not user input */}
      {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <pre><code>{code}</code></pre>}
    </figure>
  )
}
