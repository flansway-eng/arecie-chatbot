import { empreinteSource, publicView, type Dossier } from '@/lib/renouvellement/shared';
import { json, sbAdmin, sha256 } from '@/lib/renouvellement/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const norm = (s: string | null) => String(s || '').toUpperCase().replace(/\s+/g, '');

/** Consultation publique : suivi (n° dossier + n° WTW), vérification d'AR (QR), lien de complément. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const op = u.searchParams.get('op'), id = norm(u.searchParams.get('id'));
  if (!/^ASMAR-2027-[A-Z0-9]{4,8}$/.test(id)) return json({ error: 'Numéro de dossier invalide.' }, 400);
  const { data } = await sbAdmin().from('rnv_dossiers').select('data').eq('id', id).maybeSingle();
  const d = data?.data as Dossier | undefined;
  if (op === 'suivi') {
    // Contrôle d'identité : n° de carte WTW, ou téléphone (assurés sans carte)
    const cle = norm(u.searchParams.get('wtw'));
    const tel = (s: string) => s.replace(/\D/g, '').slice(-8);
    const ok = !!d && !!cle && ((!!d.adherent.wtw && norm(d.adherent.wtw) === cle) || (tel(cle).length === 8 && tel(d.adherent.tel || '') === tel(cle)));
    if (!ok) return json({ error: 'introuvable' }, 404);
    return json({ dossier: { ...publicView(d), token: d.token } });
  }
  if (op === 'verif') {
    const code = String(u.searchParams.get('code') || '').toLowerCase();
    const ok = !!d && !!d.empreinte && code.length === 10 && d.empreinte.slice(0, 10).toLowerCase() === code;
    return json({ ok, intact: ok ? sha256(empreinteSource(d!)) === d!.empreinte : null, dossier: ok ? publicView(d!) : null });
  }
  if (op === 'complement') {
    if (!d || String(d.token).toLowerCase() !== String(u.searchParams.get('t') || '').toLowerCase()) return json({ error: 'lien invalide' }, 404);
    return json({ dossier: { ...publicView(d), token: d.token } });
  }
  return json({ error: 'opération inconnue' }, 400);
}
