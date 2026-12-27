/** Prefix a site path with the GitHub Pages base, e.g. url('resume/') -> /sitesh-dev/resume/ */
export const url = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
