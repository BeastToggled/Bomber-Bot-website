/**
 * Live version resolver.
 *
 * The selfbot updater compares itself with `version.txt` on
 * BeastToggled/BomberBot@Self. A scheduled GitHub Action (see
 * .github/workflows/sync-version.yml) copies that file into this site using
 * the BOMBERBOT_VERSION_TOKEN secret, so the browser only ever reads the
 * same-origin `/version.txt` — no credential is shipped to visitors.
 */

export const FALLBACK_VERSION = 'v22';

const VERSION_URL = new URL('../version.txt', import.meta.url);
const CACHE_KEY = 'bb.version';
const CACHE_TTL = 5 * 60 * 1000;

function normalize(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  return /^v/i.test(value) ? value.replace(/^v/i, 'v') : `v${value}`;
}

function fromCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || typeof entry.at !== 'number') return null;
    if (Date.now() - entry.at > CACHE_TTL) return null;
    return normalize(entry.version);
  } catch (err) {
    return null;
  }
}

function toCache(version) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ version, at: Date.now() }));
  } catch (err) {
    /* storage may be unavailable */
  }
}

export async function fetchVersion() {
  const cached = fromCache();
  if (cached) return { version: cached, live: true };

  const url = new URL(VERSION_URL);
  url.searchParams.set('t', String(Date.now()));

  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`version.txt responded ${res.status}`);

    const version = normalize(await res.text());
    if (!version) throw new Error('version.txt was empty');

    toCache(version);
    return { version, live: true };
  } catch (err) {
    console.warn('[version] falling back:', err.message);
    return { version: FALLBACK_VERSION, live: false };
  }
}

export function applyVersion(version) {
  document.querySelectorAll('[data-version]').forEach((el) => {
    el.textContent = version;
  });

  document.title = `BomberBot — Command Spine / ${version}`;
  document.documentElement.dataset.buildVersion = version;

  const link = document.getElementById('dl');
  if (link) {
    const file = `BomberBot.${version}.Self.zip`;
    link.setAttribute('download', file);
    link.setAttribute('aria-label', `Download BomberBot ${version} self-bot (zip, 92 kilobytes)`);
  }
}

export async function syncVersion() {
  const result = await fetchVersion();
  applyVersion(result.version);
  return result;
}
