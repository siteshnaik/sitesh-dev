import { person } from '../../data/site';
import { $, blip, calm, hush, tune } from '../lib';

/** The postcard drops into the letterbox, then hands over to the visitor's own email app. Nothing is sent from here. */
const card = $<HTMLFormElement>('card'),
  text = $<HTMLTextAreaElement>('note-to-me'),
  say = $('post-note');
card.onsubmit = async (e) => {
  e.preventDefault();
  const body = text.value.trim(),
    href = `mailto:${person.email}?subject=${encodeURIComponent('A postcard from your site')}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
  if (!calm()) {
    const slot = document.querySelector<HTMLElement>('.box i')!.getBoundingClientRect(),
      box = card.getBoundingClientRect(),
      drop = slot.top + slot.height / 2 - box.top,
      scale = Math.min(0.9, (slot.width * 0.94) / box.width);
    // The card shrinks to the slot, then slides behind its edge
    card.style.transformOrigin = '50% 0';
    hush('rattle');
    await card
      .animate(
        [
          { transform: 'none', clipPath: 'inset(0 0 0 0)' },
          {
            transform: `translateY(${drop - box.height * scale}px) scale(${scale})`,
            clipPath: 'inset(0 0 0 0)',
            offset: 0.45,
            easing: 'cubic-bezier(.6,0,.9,.5)',
          },
          { transform: `translateY(${drop}px) scale(${scale})`, clipPath: 'inset(0 0 100% 0)' },
        ],
        { duration: 950, easing: 'cubic-bezier(.3,0,.3,1)' },
      )
      .finished.catch(() => {});
    tune(392, 523, 659);
    void card.animate(
      [
        { opacity: 0, transform: 'translateY(-26px) rotate(-1.5deg)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, delay: 350, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.25,1)' },
    );
  }
  say.textContent = 'Your email app should be open. If it isn’t, copy the address below.';
  location.href = href;
};
$('copy').onclick = async () => {
  const b = $('copy');
  try {
    await navigator.clipboard.writeText(person.email);
    b.textContent = 'Copied';
    blip(520, 0.16);
  } catch {
    b.textContent = 'Copy blocked. Select it on the card';
  }
  setTimeout(() => (b.textContent = 'Copy my email address'), 2200);
};
