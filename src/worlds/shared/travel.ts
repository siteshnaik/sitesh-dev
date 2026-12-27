/** Moving between worlds: the shutter comes down here and goes up over there, at the same place on the page. */
const PLACES = ['hero', 'work', 'digipet', 'sinkhole', 'query', 'experience', 'skills', 'about', 'contact'];
const root = document.documentElement;

export function placeNow() {
  const line = innerHeight * 0.4; let id = 'hero', at = 0;
  for (const p of PLACES) { const r = document.getElementById(p)?.getBoundingClientRect(); if (r && r.top <= line) { id = p; at = Math.max(0, Math.min(1, -r.top / r.height)); } }
  return id === 'hero' && scrollY < 40 ? 'hero:0' : `${id}:${at.toFixed(3)}`;
}
export async function travel(to: string) {
  const place = placeNow();
  if (document.getElementById('shutter')) await (await import('../../scripts/shutter')).closeShutter(false);
  location.href = `${to}#enter=${place}`;
}
/** Puts an arriving visitor back where they were */
export function land() {
  const { place, at } = root.dataset; if (!place) return;
  const el = document.getElementById(place); if (!el) return;
  const top = el.getBoundingClientRect().top + scrollY; scrollTo({ top: place === 'hero' && !Number(at) ? 0 : top + Number(at) * el.offsetHeight, behavior: 'instant' });
}
