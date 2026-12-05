// Kestrel Drift — the ship's log: the game's memory, kept as a list the HUD
// panel renders. Every entry is stamped with mission time, because "what was
// found, and when" is the record the whole expedition is judged by at home.

const MAX_ENTRIES = 42;

export function createLog() {
  return { entries: [] };
}

export function formatTime(seconds) {
  const total = Math.floor(seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/** Add an entry: {kind: info|good|warn|relic, text}. Old entries fall off the top. */
export function addLog(log, time, kind, text) {
  log.entries.push({ time, kind, text });
  if (log.entries.length > MAX_ENTRIES) log.entries.splice(0, log.entries.length - MAX_ENTRIES);
}

/** Render the log into its panel; called whenever an entry lands. */
export function renderLog(log, listEl) {
  listEl.innerHTML = '';
  for (const entry of log.entries) {
    const li = document.createElement('li');
    if (entry.kind !== 'info') li.className = entry.kind;
    const stamp = document.createElement('span');
    stamp.className = 'log-time';
    stamp.textContent = formatTime(entry.time);
    li.appendChild(stamp);
    li.appendChild(document.createTextNode(entry.text));
    listEl.appendChild(li);
  }
  listEl.scrollTop = listEl.scrollHeight;
}
