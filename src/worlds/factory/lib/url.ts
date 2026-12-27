import { url as site } from '../../../lib/url';
/** Pages inside the Factory world keep their visitors in it */
export const url = (path = '') => site(`factory/${path}`);
