// Every fact on the site lives here. The homepage, summary and resume all read from this file.
export const person = {
  name: 'Sitesh Madkaikar',
  role: 'Full-stack developer',
  pitch: 'I build Laravel backends, relational databases and the interfaces on top.',
  place: 'Goa, India',
  status: 'Available for work',
  email: 'madkaikarsitesh@gmail.com',
  github: 'https://github.com/siteshnaik',
};

export const description =
  'Sitesh Madkaikar is a full-stack developer in Goa, India. Laravel and PHP backends, relational databases, Linux, and 3D toys written in raw WebGL.';

const demo = (repo: string) => ({
  live: `https://siteshnaik.github.io/${repo}/`,
  code: `https://github.com/siteshnaik/${repo}`,
});

export const projects = [
  {
    id: 'combustion-lab',
    name: 'Combustion Lab 3D',
    line: 'Start a V8, slow time down and look inside while it runs.',
    detail:
      'An engine simulator with inline, boxer, V, W and radial layouts. The sound is generated from each engine’s firing order.',
    tech: ['WebGL2', 'Web Audio', 'No libraries'],
    alt: 'A cutaway V8 engine with visible pistons, camshafts and fuel line',
    mat: 'zing',
    ...demo('combustion-lab-3d'),
  },
  {
    id: 'apex-garage',
    name: 'Apex Garage 3D',
    line: 'Ten cars, and stats that change with every part you fit.',
    detail: '',
    tech: ['WebGL2', 'No libraries'],
    alt: 'A blue 3D coupe on a reflective studio floor',
    mat: 'cob',
    ...demo('apex-garage-3d'),
  },
  {
    id: 'nonet',
    name: 'Nonet',
    line: 'A product page for a macro pad that doesn’t exist. Play it anyway.',
    detail: '',
    tech: ['WebGL', 'Web Audio'],
    alt: 'A white nine-key macro pad with a knob in front of the word Nonet',
    mat: 'hot',
    ...demo('nonet'),
  },
] as const;

export const sun = {
  name: 'They think you’re the sun',
  line: 'A tiny civilisation lives on a dark island. Your cursor is its sun, and it builds a religion around you.',
  alt: 'A lit village of red-roofed houses on a dark island',
  tech: ['Three.js', 'TypeScript'],
  ...demo('idk'),
};

export const digipet = {
  name: 'DigiPet',
  line: 'Connects pet owners with nearby vets.',
  text: 'My final-year project: a Laravel and SQLite app with an indexed relational schema and separate access for owners, clinics and admins. A rule-based symptom checker in Python suggests what might be wrong with a pet. The code isn’t online yet.',
  tech: ['Laravel', 'SQLite', 'Python', 'Role-based access'],
};

export const sinkhole = {
  name: 'Pi sinkhole',
  line: 'A Raspberry Pi that says no to trackers.',
  text: 'A college project. I set up Pi-hole, the open-source ad blocker, on a Raspberry Pi running Linux. It answers DNS for the whole network, so lookups for ads and trackers go nowhere.',
  tech: ['Pi-hole', 'Raspberry Pi', 'Linux', 'DNS'],
};

export const experience = {
  title: 'Junior Developer Intern',
  org: 'Cruising Club India',
  text: 'Built full-stack features in a production environment: Laravel business logic, database schemas and refactored role-based authentication. My work went through code review, and I worked directly with senior engineers.',
  tech: ['Laravel', 'MySQL', 'RBAC', 'Git', 'Code review'],
};

export const education = {
  title: 'Bachelor of Engineering, IT',
  org: 'Goa College of Engineering, Ponda',
  text: 'A four-year degree covering data structures, algorithms, relational databases and networking.',
};

export const about =
  'I like software you can take apart. By day that means Laravel, SQL and tidy schemas. After hours it means a Linux install I have probably just broken, and engines that only exist in a browser.';

export const skills = [
  { group: 'Backend', items: ['PHP', 'Laravel', 'MySQL', 'SQLite'] },
  { group: 'Frontend', items: ['JavaScript', 'HTML', 'CSS', 'Blade', 'Bootstrap'] },
  { group: 'Infrastructure', items: ['Linux', 'Docker', 'Git', 'Bash', 'Raspberry Pi', 'DNS'] },
  { group: 'Also', items: ['C', 'C++', 'Java', 'WebGL'] },
];

/** Every skill keeps a shop on the street. Used by the 3D scene and by the shopfronts in Skills. */
export const crew = [
  { id: 'laravel', name: 'Laravel', shop: 'Laravel Café', says: 'Everything comes with a side of Eloquent.' },
  { id: 'php', name: 'PHP', shop: 'PHP Stores', says: 'Declared dead yearly. Open daily.' },
  { id: 'mysql', name: 'MySQL', shop: 'MySQL Records', says: 'All our records are indexed.' },
  { id: 'sqlite', name: 'SQLite', shop: 'SQLite Cart', says: 'The whole business fits in one file.' },
  { id: 'js', name: 'JavaScript', shop: 'JS Deliveries', says: 'Your parcel is undefined minutes away.' },
  { id: 'linux', name: 'Linux', shop: 'Linux Repairs', says: 'I broke it myself, so I know how it works.' },
  { id: 'docker', name: 'Docker', shop: 'Docker Yard', says: 'It worked in my container.' },
  { id: 'git', name: 'Git', shop: 'The Git Tree', says: 'More branches every season.' },
  { id: 'pi', name: 'Raspberry Pi', shop: 'Pi Bakery', says: 'Small oven. Runs all night.' },
  { id: 'dns', name: 'DNS', shop: 'DNS Signpost', says: 'Lost? It’s always me.' },
  { id: 'cpp', name: 'C++', shop: 'C++ Haulage', says: 'Heavy loads. Mind your fingers.' },
] as const;
