import { piecesFor, sousOf, publicView, type Dossier } from '@/lib/renouvellement/shared';
import { filesPresent, json, readTicket, sbAdmin, sha256, signTicket, uploadSlots, type PiecePayload } from '@/lib/renouvellement/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ticket = { id: string; slots: Record<string, { path: string; token: string }[]>; h: string };
const TYPES = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/;

/** Compléments d'un assuré via son lien sécurisé (seules les pièces rejetées). */
export async function POST(req: Request) {
  try {
    const b = (await req.json()) as { step: 'init' | 'final'; id: string; t: string; pieces: Record<string, PiecePayload>; ticket?: string };
    const { data } = await sbAdmin().from('rnv_dossiers').select('data').eq('id', String(b.id || '').toUpperCase()).maybeSingle();
    const d = data?.data as Dossier | undefined;
    if (!d || String(d.token).toLowerCase() !== String(b.t || '').toLowerCase()) return json({ errors: ['Lien de complément invalide.'] }, 404);
    if (d.statut !== 3) return json({ errors: ['Aucune pièce n’est à compléter pour ce dossier.'] }, 409);
    const ko = piecesFor(d).filter((p) => d.pieces[p.k]?.verif === 'ko');
    const pieces: Record<string, PiecePayload> = {};
    for (const p of ko) {
      const s = b.pieces?.[p.k];
      if (!s) return json({ errors: [`${p.label} : pièce manquante.`] }, 422);
      const canal = ['numerique', 'whatsapp', 'physique'].includes(s.canal) ? s.canal : 'numerique';
      const files = canal === 'numerique' ? (s.files || []).slice(0, p.t === 'photo' ? 2 : 5) : [];
      if (canal === 'numerique' && !files.length) return json({ errors: [`${p.label} : ajoutez le fichier.`] }, 422);
      if (files.some((f) => !TYPES.test(f.type) || !(f.size > 0) || f.size > 20971520)) return json({ errors: [`${p.label} : fichier refusé.`] }, 422);
      const so = sousOf(p.k);
      pieces[p.k] = { canal, sous: so ? (so.includes(String(s.sous)) ? String(s.sous) : so[0]) : '', files: files.map((f) => ({ name: String(f.name).slice(0, 100), type: f.type, size: f.size })) };
    }
    const h = sha256(JSON.stringify(pieces));
    if (b.step === 'init') {
      const slots = await uploadSlots(d.id, pieces, `complement-${Date.now()}/`);
      return json({ slots, ticket: signTicket({ id: d.id, slots, h }) });
    }
    const t = readTicket<Ticket>(b.ticket || '');
    if (!t || t.id !== d.id || t.h !== h) return json({ errors: ['Session expirée : recommencez l’envoi.'] }, 409);
    if (!(await filesPresent(t.slots))) return json({ errors: ['Certains fichiers ne sont pas arrivés.'] }, 409);
    const patch: Record<string, unknown> = { statut: 2, pieces: Object.fromEntries(Object.entries(pieces).map(([k, p]) => [k, {
      canal: p.canal, sous: p.sous, verif: '', motif: '', commentaire: '', checks: [], verifPar: '', verifAt: '',
      files: p.files.map((f, i) => ({ path: t.slots[k][i].path, name: f.name, type: f.type, size: f.size })) }])) };
    const n = ko.length;
    const { data: nd, error } = await sbAdmin().rpc('rnv_action', { p_id: d.id, p_patch: patch, p_action: `Compléments fournis par l’assuré (${n} pièce${n > 1 ? 's' : ''}) · retour en vérification`, p_acteur: 'Assuré (lien de complément)' });
    if (error) return json({ errors: ['Enregistrement impossible, réessayez.'] }, 500);
    return json({ dossier: publicView(nd as Dossier) });
  } catch (e) {
    console.error('[renouvellement/complement]', e);
    return json({ errors: ['Service momentanément indisponible.'] }, 500);
  }
}
