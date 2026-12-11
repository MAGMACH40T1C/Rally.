// i18n.js — English / Español. Write text in English inside t('...').
// If there's a Spanish version in src/data/es.js it's used when Spanish is picked.
// {name} parts are filled in: t('Level {n}', { n: 3 }).
import ES from './data/es';

let lang = 'en';
export const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
];

export function setLanguage(l) {
  lang = l === 'es' ? 'es' : 'en';
}
export const language = () => lang;

export function t(text, vars) {
  let out = (lang === 'es' && ES[text]) || text;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}
