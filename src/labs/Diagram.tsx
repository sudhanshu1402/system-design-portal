type NodeState = 'on' | 'off' | 'idle'
type Device = { label: string, state?: NodeState, height?: number, accent?: boolean }

function Stack({ state = 'on', height = 2, accent }: Device) {
  const lit = state === 'on'
  const orange = accent && lit
  const top = orange ? '#ff8246' : '#62635f'
  const face = orange ? '#f45116' : '#30312f'
  const side = orange ? '#ba350a' : '#1e1e1d'
  return <g opacity={lit ? 1 : 0.43}>
    <path d="M-62 8 0 39 62 8 0-23Z" fill="var(--ink)" opacity=".13" />
    {Array.from({ length: height }, (_, i) => <g key={i} transform={'translate(0 '+(-i*17)+')'}>
      <path d="M-57-14 0 15 57-14 57-1 0 28-57-1Z" fill={face}/>
      <path d="M0 15 57-14 57-1 0 28Z" fill={side}/>
      <path d="M-57-14 0-43 57-14 0 15Z" fill={top}/>
      <path d="M-57-14 0 15 57-14M0 15V28" fill="none" stroke="#fff" strokeOpacity=".35"/>
      <path d="M-51-4v-5l4 2v5Z" fill={lit ? '#fbffb9' : '#777'}/>
      <path d="M-43-3l21 11" stroke="#000" strokeOpacity=".55" strokeWidth="3"/>
      {Array.from({ length: 9 }, (_, j) => <path key={j} d="M0 0v6" stroke="#080908" strokeWidth="2" transform={'translate('+(12+j*4)+' '+(12-j*2)+')'}/>)}
    </g>)}
    <g transform={'translate(0 '+(-14-(height-1)*17)+') scale(1 .51) rotate(45)'}>
      {accent ? [0,1,2].map(i => <rect key={i} x="-15" y={-13+i*11} width="30" height="6" rx="2" fill="#fff4de"/>) :
        <path d="M-15-10 -5 0-15 10M1 10H15" stroke="#f6f5ee" fill="none" strokeWidth="4"/>}
    </g>
  </g>
}

function Wire({ path, active }: { path: string, active: boolean }) {
  return <g fill="none">
    <path d={path} stroke="var(--wire)" strokeWidth="2" strokeDasharray={active ? undefined : '5 6'}/>
    {active && <path d={path} className="signal" stroke="#fe5c1b" pathLength="100" strokeWidth="5" strokeLinecap="round" strokeDasharray="6 94"/>}
  </g>
}

export function Diagram({ devices, flow = [true, true], bypass }: { devices: Device[], flow?: boolean[], bypass?: boolean }) {
  return <div className="drawing">
    <svg viewBox="0 0 660 212" aria-hidden="true">
      <g stroke="var(--wire)" fill="none" opacity=".45">
        {[110, 330, 550].map(x => <g key={x} transform={'translate('+x+' 132)'}>
          <path d="M-82 0 0 41 82 0 0-41Z" strokeDasharray="4 4"/>
          <path d="M-91 0H91M0 48V-50" />
        </g>)}
      </g>
      <Wire path="M110 132H172L220 108 268 132H330" active={flow[0]}/>
      <Wire path="M330 132H392L440 156 488 132H550" active={flow[1]}/>
      {bypass && <Wire path="M110 132V58L170 28H490L550 58V132" active/>}
      {devices.map((node,i) => <g key={i} transform={'translate('+(110+i*220)+' 132)'}>
        <Stack {...node} />
        {node.state === 'off' && <g transform="translate(42 -60)">
          <circle r="15" fill="var(--warn)"/><path d="M-6-6 6 6M-6 6 6-6" stroke="white" strokeWidth="3"/>
        </g>}
      </g>)}
    </svg>
    <div className="nodeLabels">{devices.map(({label, state},i) => <span key={i} data-state={state}>{label}</span>)}</div>
  </div>
}

export function Zones({ targets }: { targets: string[] }) {
  return <div className="drawing">
    <svg viewBox="0 0 660 212" aria-hidden="true">
      {['EU','USA','KSA'].map((zone,i) => {
        const x = 110 + i*220
        const active = targets.includes(zone)
        return <g key={zone}>
          <Wire path={'M330 25V48H'+x+'V152'} active={active}/>
          <g transform={'translate('+x+' 158)'}>
            <Stack label={zone} state={active ? 'on' : 'idle'} accent/>
          </g>
        </g>
      })}
      <rect x="264" y="2" width="132" height="36" rx="7" fill="var(--ink)"/>
      <text x="330" y="27" textAnchor="middle" fontSize="24" fill="var(--paper)">{targets.length ? 'mongos' : '409'}</text>
    </svg>
    <div className="nodeLabels">{['EU','USA','KSA'].map(zone => <span key={zone} data-state={targets.includes(zone) ? 'on' : 'idle'}>{zone}</span>)}</div>
  </div>
}
