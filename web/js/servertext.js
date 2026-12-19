// Messages the server sends (errors from internal/server, internal/hub and
// internal/childlock). They arrive in English and api.js translates them;
// listing them here puts them in the translation files. A test checks that
// every message in the Go code is listed.
import { N_ } from './i18n.js';

export const SERVER_TEXT = [
  N_('Content-Type must be application/json'),
  N_('a PIN has 4 to 8 digits'),
  N_('empty message'),
  N_('game is not starting'),
  N_('game server is not reachable'),
  N_('names are 2-16 letters, digits, spaces, - or _'),
  N_('no such player'),
  N_('not signed in'),
  N_('set a master PIN first'),
  N_('slow down a little'),
  N_('that game is not locked'),
  N_('that name is already taken'),
  N_('that name is reserved'),
  N_('too many players'),
  N_('you are muted'),
  N_('text required'),
  N_('unknown change'),
  N_('chat is disabled'),
  N_('cross-origin request refused'),
  N_('cross-site request refused'),
  N_('missing X-Arcade header'),
  N_('wrong PIN'),
  N_('wrong passphrase'),
  N_('the child lock file cannot be read'),
  N_('administration is disabled'),
  N_('no such game'),
  N_('not found'),
  N_('too many attempts, try again in a minute'),
  N_('too many requests'),
  N_('admin token required'),
  N_('enter the master PIN first'),
  N_('please choose a player name first'),
  N_('too many wrong PINs'),
  N_('the game could not be started'),
];
