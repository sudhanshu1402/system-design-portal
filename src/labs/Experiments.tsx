import { useState, useEffect, type ReactNode } from 'react'
import { Diagram, Zones } from './Diagram'
import { advance, capacity, empty, generate, initial, login, regions, route, spans } from './model.mjs'

function Range({ name, value, min, max, step = 1, units, set }: {
  name: string, value: number, min: number, max: number, step?: number, units: string, set: (n: number) => void
}) {
  return <label className="range"><span>{name}</span><strong>{value}{units}</strong>
    <input type="range" min={min} max={max} step={step} value={value} aria-label={name}
      aria-valuetext={value+units} onChange={e => set(e.target.valueAsNumber)}
      style={{ backgroundSize: (value-min)*100/(max-min)+'% 4px, 100% 4px' }} />
  </label>
}

function Pick({ label, value, options, set }: {
  label: string, value: string, options: string[], set: (value: string) => void
}) {
  return <fieldset className="pick"><legend>{label}</legend>
    {options.map(option => <button key={option} aria-pressed={option === value} onClick={() => set(option)}>{option}</button>)}
  </fieldset>
}

function Console({ title, status, controls, children, note, actions, fault, paused }: {
  title: string, status: string, controls: ReactNode, children: ReactNode, note: string, actions?: ReactNode, fault?: boolean, paused?: boolean
}) {
  return <div className={'console'+(paused ? ' paused' : '')}>
    <div className="stage">
      <div className="stageTop"><strong>{title}</strong><span className="status" data-fault={fault} role="status">{status}</span></div>
      {children}
      {actions && <div className="actions">{actions}</div>}
    </div>
    <aside className="settings">{controls}</aside>
    <div className="note"><span>Simulation</span><p>{note}</p></div>
  </div>
}

export function Queue() {
  const [config, change] = useState(initial)
  const [state, update] = useState<{backlog:number, history:number[]}>(empty)
  const [paused, pause] = useState(false)
  const { load, workers, latency, redis, crashed } = config
  const active = workers - Number(crashed)
  const rate = capacity(config)
  const growing = rate < load
  const noWorkers = !active && redis
  const max = Math.max(10,...state.history)
  const line = state.history.map((value,i) => (200 - (state.history.length-1-i)*5)+','+(42-39*value/max)).join(' ')
  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => update(s => advance(s, config)), 1000)
    return () => window.clearInterval(timer)
  }, [paused, config])
  const note = !redis ? 'Redis is offline. The API cannot confirm new jobs. Pending work stays frozen here until you reconnect.' :
    active === 0 ? 'The last worker stopped. Jobs can still enter Redis. Restart the worker or add another to drain the queue.' :
    growing ? 'Arrivals exceed capacity. Increase workers or reduce job time to drain the backlog. Each worker runs up to ten jobs at once.' :
    crashed ? 'The remaining workers can handle this load. In BullMQ a stalled job can run again, so side effects must be safe to repeat.' :
    'Crash one worker and watch the backlog. Each worker can run ten jobs at once. The model assumes steady traffic and no retries.'
  return <Console title="Distributed queue" paused={paused}
    status={paused ? 'Paused' : !redis ? 'Disconnected' : noWorkers ? 'No workers' : growing ? 'Overloaded' : state.backlog > 0 ? (rate === load ? 'Holding' : 'Draining') : 'Healthy'}
    fault={!redis || growing || noWorkers} note={note}
    controls={<>
      <Range name="Requests" min={0} max={80} units="/s" value={load} set={load => change({ ...config, load })}/>
      <Range name="Workers" min={1} max={8} units="" value={workers} set={workers => change({ ...config, workers })}/>
      <Range name="Job time" min={250} max={3000} step={250} units=" ms" value={latency} set={latency => change({ ...config, latency })}/>
      <div className="metrics"><div>Capacity<strong>{Number(rate.toFixed(1))}/s</strong></div>
        <div>Backlog<strong>{Math.round(state.backlog)}</strong></div>
        <svg viewBox="0 0 200 46" aria-label="Backlog history, last 40 ticks" role="img">
          <polyline fill="none" stroke="var(--accent)" strokeWidth="2" points={'0,42 '+line}/>
        </svg>
      </div>
    </>}
    actions={<>
      <button onClick={() => change({ ...config, crashed: !crashed })}>{crashed ? 'Restart worker' : 'Crash worker'}</button>
      <button onClick={() => change({ ...config, redis: !redis })}>{redis ? 'Disconnect Redis' : 'Reconnect Redis'}</button>
      <button onClick={() => pause(!paused)}>{paused ? 'Resume' : 'Pause'}</button>
      <button onClick={() => { change(initial); update(empty); pause(false) }}>Reset</button>
    </>}>
    <Diagram devices={[{ label: 'API', height: 2 }, { label: 'Redis', accent:true, height: 4, state:redis ? 'on':'off' },
      { label: 'Workers '+active+'/'+workers, height: Math.min(4,active || 1), state: !active ? 'off' : 'on' }]}
      flow={[redis && load > 0, redis && active > 0 && (load > 0 || state.backlog > 0)]}/>
  </Console>
}

export function Auth() {
  const [cert, setCert] = useState('Current')
  const [group, setGroup] = useState('Staff')
  const result = login(cert,group)
  const pass = cert === 'Current'
  return <Console title="SAML sign-in" status={pass ? '200 · '+result : result+' · Denied'} fault={!pass}
    controls={<>
      <Pick label="Tenant configuration" options={['Current','Stale key','Unavailable']} value={cert} set={setCert}/>
      <Pick label="Assertion group" options={['Staff','Admin']} value={group} set={setGroup}/>
    </>}
    note={pass ? 'The signature matches the tenant certificate. Only an explicit Admin group grants the admin role. Try changing the certificate.' :
      result === '401' ? 'The assertion was signed with a different key. No JWT is issued. Restore the current certificate and the next request reloads it.' :
      'A production login cannot start if the gateway fails to load the tenant configuration. No assertion is processed.'}>
    <Diagram devices={[{ label:'Identity' }, { label:'Gateway', accent:true, state:pass?'on':'off',height:3 },
      { label:pass ? 'JWT' : 'No JWT',state:pass?'on':'idle' }]} flow={[true,pass]}/>
  </Console>
}

export function Mongo() {
  const [region, setRegion] = useState('EU')
  const [mode, setMode] = useState('Read')
  const targets = route(region,mode)
  const scatter = targets.length > 1
  return <Console title="Zone routing" status={scatter ? '3 zones' : targets.length ? '1 zone' : '409 · Blocked'} fault={!targets.length}
    controls={<>
      <Pick label="Operation" options={['Read','Read without region','Write']} value={mode} set={setMode}/>
      {!scatter && <Pick label={mode === 'Write' ? 'Write region · EU tenant' : 'Query region'} options={regions} value={region} set={setRegion}/>}
      <code>{scatter ? 'find({ tenantId })' : mode === 'Write' ? 'tenant.region = "EU"' : 'find({ region: "'+region+'", tenantId })'}</code>
    </>}
    note={scatter ? 'A direct query without the shard-key prefix can fan out to all three zones. The HTTP read endpoint requires a region to avoid this.' :
      !targets.length ? 'The tenant belongs to the EU. The residency check rejects a mismatched write before inserting a user.' :
      mode === 'Write' ? 'The write matches the EU tenant. Change the write region to try crossing a residency boundary.' :
      'The region and tenant ID target one zone in this example. Drop the region to compare a scatter-gather query.'}>
    <Zones targets={targets}/>
  </Console>
}

export function Models() {
  const [primary, setPrimary] = useState('Timeout')
  const [backup, setBackup] = useState('Valid')
  const result = generate(primary,backup)
  const failover = primary !== 'Valid'
  const error = result === 'Error'
  const reasons: Record<string,string> = { Timeout:'The primary timed out.', '429':'The primary exhausted its rate-limit retries.', 'Bad JSON':'The primary response could not be parsed.', 'Two answers':'Zod requires exactly one correct answer out of four.' }
  return <Console title="AI failover" status={error ? 'Rejected' : result+' used'} fault={error}
    controls={<>
      <Pick label="OpenAI response" options={['Valid','Timeout','429','Bad JSON','Two answers']} value={primary} set={setPrimary}/>
      {failover ? <Pick label="Gemini response" options={['Valid','Timeout','Bad JSON','Two answers']} value={backup} set={setBackup}/> : <p>Gemini stays idle on primary success.</p>}
    </>}
    note={!failover ? 'The primary response passed validation. Try malformed JSON or a timeout. No provider is contacted in this simulation.' :
      reasons[primary]+(error ? ' Gemini also failed. The caller receives an error and skips this question.' : ' The same prompt runs on Gemini and passes the same schema check.')}>
    <Diagram devices={[{ label:'OpenAI',state:failover?'off':'on' }, { label:failover?'Gemini':'Standby',accent:true,height:3,state:error?'off':failover?'on':'idle' },
      { label:error?'No result':'Question',state:error?'idle':'on' }]} flow={[failover,!error && failover]} bypass={!failover}/>
  </Console>
}

export function Trace() {
  const [duration, setDuration] = useState(100)
  const [collector, setCollector] = useState('Online')
  const [focus, select] = useState(2)
  const records = spans(duration)
  const total = records[0].length
  const selected = records[focus]
  const down = collector === 'Offline'
  return <Console title="Trace waterfall" status={down ? 'Export failed' : total+' ms'} fault={down}
    controls={<>
      <Range name="Work duration" value={duration} min={10} max={500} step={10} units=" ms" set={setDuration}/>
      <Pick label="Collector" options={['Online','Offline']} value={collector} set={setCollector}/>
      <p className="spanInfo" aria-live="polite"><b>{selected.start}–{selected.start+selected.length} ms</b> · {selected.note}</p>
    </>}
    note={down ? 'This local waterfall still shows the spans. A failed export leaves a gap in the remote trace while the request can still succeed.' :
      'Select a span to inspect its timing. Durations overlap. Adding the parent and child would count the same work twice.'}>
    <div className="waterfall">
      {records.map(({label,start,length},i) => <button key={label} onClick={() => select(i)} aria-pressed={focus === i}>
        <span>{label}</span><b>{length} ms</b>
        <i><em style={{ marginLeft:start/total*100+'%',width:length/total*100+'%' }}/></i>
      </button>)}
    </div>
  </Console>
}
