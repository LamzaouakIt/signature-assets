import { getStore } from '@netlify/blobs';
import { json, verifyRequest } from '../lib/auth.mjs';

const KEY = 'addresses';
const maps = label => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(label.replace(/^[^:]*:\s*/, '') + ', Maroc');
const DEFAULTS = [
  '27 Avenue Ibn Khatib, Hay Bouramana',
  '27 Avenue Ibn Khatib, Hay Bouramana, Fès',
  '413 Route El Jadida, 3ème étage, Casablanca',
  'Angle Rue Libourne et Route Ouled Ziane',
  'Angle Rue Libourne et Route Ouled Ziane casablanca',
  'Metraco C5PF+462, Had Soualem',
  'N°209 Av. Al Madariss, Inezgane',
  'Showroom : 27-B Av Ibn Khatib, Hay Bouramana, Fès ; Bureau : 35 Av Zohor, Sidi Brahim, Fès',
  'Siège Fès : 27 Avenue Ibn Khatib, Hay Bouramana',
].map(label => ({ label, url: maps(label) }));

function validate(list) {
  if (!Array.isArray(list) || list.length === 0 || list.length > 100) return null;
  const clean = [];
  for (const item of list) {
    const label = String(item?.label ?? '').trim().replace(/\s+/g, ' ');
    const url = String(item?.url ?? '').trim();
    if (!label || label.length > 200) return null;
    if (url) {
      try {
        if (new URL(url).protocol !== 'https:') return null;
      } catch { return null; }
    }
    clean.push({ label, url });
  }
  return clean;
}

export default async req => {
  const store = getStore('signature-config');
  if (req.method === 'GET') {
    const saved = await store.get(KEY, { type: 'json' });
    return json(saved?.length ? saved : DEFAULTS);
  }
  if (req.method === 'PUT') {
    if (!verifyRequest(req)) return json({ error: 'Session expirée. Reconnectez-vous.' }, 401);
    let body;
    try { body = await req.json(); } catch { return json({ error: 'Requête invalide' }, 400); }
    const list = validate(body);
    if (!list) return json({ error: 'Chaque adresse doit avoir un libellé (200 caractères max) et un lien https valide ou vide.' }, 400);
    await store.setJSON(KEY, list);
    return json(list);
  }
  return json({ error: 'Méthode non autorisée' }, 405);
};

export const config = { path: '/api/addresses' };
