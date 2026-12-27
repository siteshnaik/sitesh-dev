import { root, store } from './lib';

/** The sky follows the clock in Goa unless a visitor picks one. Rain is seasonal, not live weather. */
export type Phase = 'dawn' | 'day' | 'sunset' | 'night';
export const PHASES: Phase[] = ['dawn', 'day', 'sunset', 'night'];
/** The hour each named time of day stands for */
export const HOURS: Record<Phase, number> = { dawn: 6.7, day: 10.2, sunset: 18.05, night: 20.6 };
const goa = () => new Date(Date.now() + 5.5 * 3600e3);
export const goaHour = () => goa().getUTCHours() + goa().getUTCMinutes() / 60;
export const livePhase = (h = goaHour()): Phase =>
  h < 5.5 ? 'night' : h < 7.5 ? 'dawn' : h < 16.75 ? 'day' : h < 19 ? 'sunset' : 'night';
export const monsoon = (month = goa().getUTCMonth()) => month >= 5 && month <= 8;
export const phase = () => (root.dataset.sky as Phase) || 'day';
export const raining = () => root.dataset.rain === '1';
/** 'live', the name of a time of day, or an hour picked on the slider */
export const skyChoice = () => store.get('sm-sky') || 'live';
export const skyHour = () => {
  const c = skyChoice();
  return c === 'live' ? goaHour() : (HOURS[c as Phase] ?? (Number(c) || 10));
};

const tell = () => dispatchEvent(new Event('sm:sky'));
export function setSky(p: string) {
  store.set('sm-sky', p);
  root.dataset.sky = p in HOURS ? p : livePhase(skyHour());
  if (p === 'live') setRain(monsoon(), false);
  tell();
}
export function setRain(on: boolean, save = true) {
  root.dataset.rain = on ? '1' : '0';
  if (save) store.set('sm-rain', on ? '1' : '0');
  else store.set('sm-rain', '');
  tell();
}
setInterval(() => {
  if (skyChoice() === 'live' && phase() !== livePhase()) {
    root.dataset.sky = livePhase();
    tell();
  }
}, 30000);
