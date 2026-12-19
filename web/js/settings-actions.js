// Setting changes with side effects beyond the stored value.
import { patchSettings } from './library.js';
import { loadLang, detectLang } from './i18n.js';

// setLanguage saves the language ('' = follow the browser) and switches to it.
export function setLanguage(code) {
  patchSettings({ lang: code });
  return loadLang(detectLang(code));
}
