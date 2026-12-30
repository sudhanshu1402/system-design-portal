import Link from 'next/link'
import { useRouter } from 'next/router'
import { useTheme, useThemeConfig } from 'nextra-theme-docs'
import { useEffect, useState, type ReactNode } from 'react'
import { Auth, Models, Mongo, Queue, Trace } from './Experiments'

const systems = {
  'queue-engine': {
    name: 'Queues', title: 'Distributed Queue Engine', run: Queue,
    icon: 'M3 6h18v4H3zM3 14h18v4H3zM6 8h2M6 16h2',
    question: 'A worker sends an email, then crashes before recording success. How do you prevent a duplicate?',
    choices: ['Add more workers', 'Use an idempotency key', 'Increase retries'], answer: 1,
    why: ['More workers can clear a backlog, but the replacement can still repeat the send.', 'Use one stable idempotency key per notification with a provider that supports deduplication. Keep the key valid through the retry window.', 'Retries help a transient failure. They also give the send more chances to happen twice.']
  },
  'auth-stack': {
    name: 'Identity', title: 'Enterprise Auth Gateway', run: Auth,
    icon: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    question: 'A tenant rotates its signing key. How can the very next login use the new certificate?',
    choices: ['Reload per request', 'Cache for a day', 'Restart nightly'], answer: 0,
    why: ['Resolving configuration on each request picks up the new certificate at the cost of another network dependency.', 'A long cache saves lookups but can reject a valid signature for hours.', 'A restart leaves a window where every new signature fails.']
  },
  'mongo-sharding': {
    name: 'Sharding', title: 'Multi-Region Sharding', run: Mongo,
    icon: 'M3 5l9-3 9 3-9 4zM3 11l9 4 9-4M3 17l9 4 9-4',
    question: 'Which lookup targets a single tenant’s shard in this layout?',
    choices: ['Tenant ID alone', 'Nearest replica', 'Region and tenant ID'], answer: 2,
    why: ['Without the shard-key prefix, the router may have to ask every zone.', 'Read preference chooses a replica after routing. It does not supply the shard key.', 'The complete shard key lets the router find one chunk. The caller must know the tenant’s region.']
  },
  'llm-pipeline': {
    name: 'AI fallback', title: 'LLM Orchestration', run: Models,
    icon: 'M3 5h4c5 0 5 14 10 14h4m-4-4 4 4-4 3M3 19h4c5 0 5-14 10-14h4m-4-3 4 3-4 4',
    question: 'The primary returned valid JSON with two correct answers. What should happen next?',
    choices: ['Pick the first', 'Validate a fresh fallback', 'Store both'], answer: 1,
    why: ['Order does not tell you which answer is correct.', 'Reject the ambiguous output and run the same checks on the fallback. This costs an extra call only on failure.', 'The consumer expects exactly one correct answer. Storing two breaks that contract.']
  },
  'tracing-sdk': {
    name: 'Tracing', title: 'Distributed Observability', run: Trace,
    icon: 'M3 5h18M5 10h9M9 15h11M12 20h4',
    question: 'A 100 ms child span sits inside a 112 ms request. How long did the request take?',
    choices: ['112 ms', '212 ms', '12 ms'], answer: 0,
    why: ['The parent includes its child. Here, 12 ms falls outside the custom span.', 'Adding nested spans counts the child twice.', 'That is the time outside the child span, not the whole request.']
  }
}
type System = keyof typeof systems
const keys = Object.keys(systems) as System[]

function Symbol({ system }: { system: System }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    <path d={systems[system].icon}/>
  </svg>
}

function Challenge({ system }: {system: System}) {
  const [choice, choose] = useState<number>()
  const { question, choices, answer, why } = systems[system]
  return <section className="challenge">
    <div><span className="eyebrow">Design challenge</span><h2>{question}</h2></div>
    <div>
      <div className="answers">{choices.map((option,i) => <button key={option} aria-pressed={choice === i} onClick={() => choose(i)}>{option}</button>)}</div>
      <div className="response" aria-live="polite">{choice === undefined ? 'Pick an answer to see the trade-off.' :
        <><b>{choice === answer ? 'Correct. ' : 'Try again. '}</b>{why[choice]}</>}</div>
    </div>
  </section>
}

export function Lab({ system, home = false }: {system: System, home?: boolean}) {
  const { run: Experiment, title } = systems[system]
  return <div className="lab" key={system}>
    <Experiment />
    {home && <Link className="read" href={'/'+system+'/'}>Read the design <span>{title} ↗</span></Link>}
    <Challenge system={system}/>
  </div>
}

export function Home() {
  const [system, select] = useState<System>('queue-engine')
  useEffect(() => {
    const read = () => select(keys.find(k => '#'+k === window.location.hash) || 'queue-engine')
    read()
    window.addEventListener('hashchange',read)
    return () => window.removeEventListener('hashchange',read)
  },[])
  return <>
    <div className="intro">
      <h1>System Design Lab<span>.</span></h1>
      <p>Break a dependency. Follow the request.<br/> See what it takes to recover.</p>
    </div>
    <nav className="tabs" aria-label="Simulations">
      {keys.map(k => <a key={k} aria-current={k === system ? 'true' : undefined} href={'#'+k} onClick={() => select(k)}><Symbol system={k}/>{systems[k].name}</a>)}
    </nav>
    <Lab system={system} home/>
  </>
}

export function Blueprint({ children }: {children: ReactNode}) {
  const [zoom, setZoom] = useState(false)
  return <figure className="blueprint">
    <button aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? 'Fit diagram' : 'Enlarge diagram'}</button>
    <div className="plan" role="region" aria-label="Architecture diagram" tabIndex={0} data-zoom={zoom}>
      {children}
    </div>
  </figure>
}

function Bar() {
  const { resolvedTheme, setTheme } = useTheme()
  const Search = useThemeConfig().search.component
  return <header className="bar">
    <Link href="/" className="brand">
      <svg aria-hidden="true" viewBox="0 0 32 32" width="29" height="29"><path fill="currentColor" d="M0 8 8 0h24L22 10H10l12 12h10l-10 10H0l10-10h3L0 9Z"/><path fill="#fa5825" d="M22 12h10v8H22z"/></svg>
      Sudhanshu Singh
    </Link>
    {typeof Search === 'function' && <Search/>}
    <a href="https://sudhanshu1402.github.io/">Portfolio ↗</a>
    <button className="mode" aria-label="Switch light or dark theme" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/></svg>
    </button>
  </header>
}

export function Frame({ children }: { children: ReactNode }) {
  const { pathname } = useRouter()
  const [headings, setHeadings] = useState<{id:string, value:string}[]>([])
  useEffect(() => {
    setHeadings(Array.from(document.querySelectorAll('.proseDoc > h2[id]'), h => ({ id: h.id, value: h.textContent || '' })))
  },[pathname])
  const current = keys.find(k => '/'+k === pathname)
  return <div className="portal">
    <Bar/>
    {current ? <div key={current} className="article">
      <Link className="back" href={'/#'+current}>← System Design Lab</Link>
      {headings.length > 0 && <details className="outline"><summary>On this page</summary>
        {headings.map(h => <a href={'#'+h.id} key={h.id}>{h.value}</a>)}
      </details>}
      <main className="proseDoc">{children}</main>
    </div> : <main>{children}</main>}
    <nav className="library" aria-label="Architecture write-ups">
      <h2>Systems Architecture<span>.</span></h2>
      {keys.map(k => <Link key={k} href={'/'+k+'/'} aria-current={current === k ? 'page' : undefined}>
        <Symbol system={k}/>{systems[k].title}<span>↗</span>
      </Link>)}
    </nav>
    <footer className="credits"><a href="https://sudhanshu1402.github.io/">Sudhanshu Singh ↗</a>
      <a href="https://github.com/sudhanshu1402/system-design-portal">Source on GitHub ↗</a></footer>
  </div>
}
