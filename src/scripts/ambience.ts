import { audio, calm, note, root, soundOn } from './lib';
import { raining } from './sky';

/** The street's own noise, made from scratch: sea and rain from filtered noise, an engine, a clinic, a window chime. */
export function ambience() {
  const ac = audio(),
    out = ac.createGain();
  out.gain.value = 0;
  out.connect(ac.destination);
  const noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate),
    data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const bed = (type: BiquadFilterType, frequency: number) => {
    const source = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(out);
    source.start();
    return { filter, gain: gain.gain };
  };
  const sea = bed('lowpass', 420),
    foam = bed('bandpass', 1500),
    rain = bed('highpass', 2600);

  // An idling engine is a low saw wave chopped by its own firing rate
  const engine = ac.createOscillator(),
    firing = ac.createOscillator(),
    chop = ac.createGain(),
    body = ac.createBiquadFilter(),
    engineGain = ac.createGain();
  engine.type = 'sawtooth';
  engine.frequency.value = 46;
  firing.type = 'square';
  firing.frequency.value = 11.5;
  chop.gain.value = 0.5;
  body.type = 'lowpass';
  body.frequency.value = 240;
  engineGain.gain.value = 0;
  const pulse = ac.createGain();
  pulse.gain.value = 0.5;
  firing.connect(chop).connect(pulse.gain);
  engine.connect(pulse).connect(body).connect(engineGain).connect(out);
  engine.start();
  firing.start();

  const ping = (frequency: number, length: number, level: number, type: OscillatorType = 'sine') => {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.type = type;
    o.frequency.value = frequency;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + length);
  };
  addEventListener('sm:key', (e) => ping(note((e as CustomEvent<number>).detail) * 2, 0.35, 0.05));

  const near = (p: AudioParam, value: number, seconds = 0.6) => p.setTargetAtTime(value, ac.currentTime, seconds);
  let beat = 0;
  setInterval(() => {
    const walk = document.getElementById('walk')!.getBoundingClientRect(),
      onStreet = walk.bottom > innerHeight * 0.4,
      awake = soundOn() && !calm() && !document.hidden,
      stop = onStreet ? root.dataset.stop : '';
    near(out.gain, awake ? 1 : 0, 0.25);
    if (!awake) return;
    beat++;
    const swell = 0.5 + 0.5 * Math.sin(beat * 0.17),
      near0 = onStreet ? (stop === 'hero' ? 1 : 0.55) : 0.2;
    near(sea.gain, (0.05 + swell * 0.09) * near0);
    near(foam.gain, swell ** 4 * 0.025 * near0);
    near(rain.gain, raining() ? (onStreet ? 0.035 : 0.012) : 0);
    near(engineGain.gain, stop === 'work' ? 0.09 : 0, 0.4);
    if (stop === 'clinic' && beat % 23 === 0) {
      ping(300, 0.11, 0.07, 'triangle');
      setTimeout(() => ping(260, 0.13, 0.07, 'triangle'), 210);
    }
    if (stop === 'cable-box' && beat % 3 === 0) ping(900 + Math.random() * 700, 0.05, 0.012, 'square');
    if (stop === 'apex-garage' && beat % 19 === 0)
      for (let i = 0; i < 4; i++) setTimeout(() => ping(2100 + i * 60, 0.05, 0.02, 'square'), i * 70);
    if (stop === 'lantern' && beat % 9 === 0) ping(note(Math.floor(Math.random() * 8)) * 4, 1.8, 0.018);
  }, 250);
}
