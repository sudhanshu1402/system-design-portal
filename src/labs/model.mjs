export const initial = { load: 16, workers: 3, latency: 1500, redis: true, crashed: false }
export const empty = { backlog: 0, history: [0] }

export function capacity({ workers, latency, redis, crashed }) {
  return redis ? (workers - Number(crashed)) * 10000 / latency : 0
}

export function advance(state, config) {
  const pending = state.backlog + (config.redis ? config.load : 0) - capacity(config)
  const backlog = pending < 1e-8 ? 0 : pending
  return { backlog, history: [...state.history.slice(-39), backlog] }
}

export const regions = ['EU', 'USA', 'KSA']

export function route(region, mode) {
  if (mode === 'Read without region') return regions
  if (mode === 'Write' && region !== 'EU') return []
  return [region]
}

export function login(config, group) {
  if (config === 'Unavailable') return '500'
  if (config === 'Stale key') return '401'
  return group === 'Admin' ? 'admin' : 'member'
}

export function generate(primary, fallback) {
  if (primary === 'Valid') return 'OpenAI'
  return fallback === 'Valid' ? 'Gemini' : 'Error'
}

export function spans(duration) {
  return [
    ['GET /', 0, duration + 12, 'The server span covers the entire request, including work inside Express.'],
    ['Express', 7, duration + 3, 'The route handler waits for its child span before sending JSON.'],
    ['process-root-request', 8, duration, 'The custom span ends after the work_completed event. Its log carries the active trace ID.']
  ].map(([label, start, length, note]) => ({ label, start, length, note }))
}
