import { issueToken, json, safeEqual } from '../lib/auth.mjs';

export default async req => {
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  const { ADMIN_USER, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_USER || !ADMIN_PASSWORD) return json({ error: 'Compte administrateur non configuré sur Netlify.' }, 500);
  let body;
  try { body = await req.json(); } catch { return json({ error: 'Requête invalide' }, 400); }
  const userOk = safeEqual(body?.user ?? '', ADMIN_USER);
  const passwordOk = safeEqual(body?.password ?? '', ADMIN_PASSWORD);
  if (!userOk || !passwordOk) {
    await new Promise(resolve => setTimeout(resolve, 800)); // Slow down password guessing.
    return json({ error: 'Identifiant ou mot de passe incorrect.' }, 401);
  }
  return json({ token: issueToken(ADMIN_USER) });
};

export const config = { path: '/api/login' };
