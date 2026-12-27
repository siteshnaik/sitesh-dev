// Facts come from the shared file. Only the lines that belong to the factory itself live here.
import * as shared from '../../../data/site';
export { about, description, digipet, education, experience, person, skills, sun } from '../../../data/site';
export const projects = shared.projects.map((p) => (p.id === 'apex-garage' ? { ...p, mat: 'pop' } : p));
export const sinkhole = { ...shared.sinkhole, text: `${shared.sinkhole.text} The factory at the top of this page is a cartoon of it.` };

/** The factory crew. Used by the 3D scene and by the buttons in Skills. */
export const crew = [
  { id: 'laravel', name: 'Laravel', says: 'Foreman. There’s a facade for that.' },
  { id: 'php', name: 'PHP', says: 'Has heard it’s dead. Has a shift tomorrow.' },
  { id: 'mysql', name: 'MySQL', says: 'Who left this unindexed?' },
  { id: 'docker', name: 'Docker', says: 'Works in my box.' },
  { id: 'linux', name: 'Linux', says: 'Read the manual. Lovingly.' },
  { id: 'sqlite', name: 'SQLite', says: 'I’m one file. I’m fine.' },
  { id: 'js', name: 'JS', says: '[object Object]!' },
  { id: 'cpp', name: 'C++', says: 'Lifts the most. Drops the hardest.' },
  { id: 'dns', name: 'DNS', says: 'It was me. It’s always me.' },
  { id: 'git', name: 'Git', says: 'I remember everything.' },
  { id: 'pi', name: 'Pi', says: 'Small. Load-bearing.' },
] as const;
