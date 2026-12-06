import { CATL, empreinteSource, primeFrom, type Dossier } from '@/lib/renouvellement/shared';
import { checkDepot, filesPresent, json, loadParams, rand, readTicket, sbAdmin, sha256, signTicket, staffFromRequest, uploadSlots, type DepotPayload } from '@/lib/renouvellement/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ticket = { id: string; slots: Record<string, { path: string; token: string }[]>; h: string };

/**
 * Dépôt d'un dossier en deux temps :
 *  1. step "init"  : contrôle du formulaire, numéro de dossier et URL de dépôt signées
 *  2. le navigateur envoie les fichiers directement dans le stockage privé
 *  3. step "final" : vérification des fichiers, enregistrement et accusé de réception
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { step: 'init' | 'final'; payload: DepotPayload; ticket?: string };
    const params = await loadParams();
    const staff = await staffFromRequest(req);
    const { fam, pieces, errors } = checkDepot(body.payload, params);
    if (errors.length) return json({ errors }, 422);
    const h = sha256(JSON.stringify({ fam, pieces }));

    if (body.step === 'init') {
      let id = '';
      for (let i = 0; i < 20 && !id; i++) {
        const c = 'ASMAR-2027-' + rand(4);
        const { data } = await sbAdmin().from('rnv_dossiers').select('id').eq('id', c).maybeSingle();
        if (!data) id = c;
      }
      if (!id) id = 'ASMAR-2027-' + rand(6);
      const slots = await uploadSlots(id, pieces);
      return json({ id, slots, ticket: signTicket({ id, slots, h }) });
    }

    const t = readTicket<Ticket>(body.ticket || '');
    if (!t || t.h !== h) return json({ errors: ['Session de dépôt expirée : recommencez l’envoi.'] }, 409);
    if (!(await filesPresent(t.slots))) return json({ errors: ['Certains fichiers ne sont pas arrivés : recommencez l’envoi.'] }, 409);

    const now = new Date(), at = now.toISOString();
    const deadline = new Date(params.dateLimite);
    const guichet = !!(body.payload.agent && staff);
    const nom = guichet ? staff!.nom : 'Assuré';
    const P: Dossier['pieces'] = {}, depot: Record<string, string> = {};
    for (const [k, p] of Object.entries(pieces)) {
      P[k] = { canal: p.canal, sous: p.sous, verif: '', motif: '', commentaire: '', checks: [],
        files: p.files.map((f, i) => ({ path: t.slots[k][i].path, name: f.name, type: f.type, size: f.size })) };
      depot[k] = p.canal;
    }
    const d: Dossier = {
      id: t.id, createdAt: at, canalDepot: guichet ? 'guichet' : 'en_ligne', saisiPar: guichet ? staff!.user_id : '',
      ...fam, pieces: P, piecesDepot: depot, statut: 1, statutAt: at, horsDelai: now > deadline, token: rand(8),
      gestionnaire: '', bordereau: '', demo: false, updatedAt: at,
      historique: [{ at, uid: guichet ? staff!.user_id : '', nom, role: guichet ? 'Agent de guichet' : 'Assuré', action: 'Dépôt enregistré · accusé de réception généré', st: 1 }],
    };
    const pr = primeFrom(params.grille, d.adherent.categorie, d.membres.length);
    d.primeAttendue = pr && !('hors' in pr) ? pr.v : null;
    d.categorieLabel = CATL[d.adherent.categorie];
    d.empreinte = sha256(empreinteSource(d));
    const { error } = await sbAdmin().from('rnv_dossiers').insert({ id: d.id, data: d });
    if (error) return json({ errors: ['Enregistrement impossible, réessayez.'] }, 500);
    const pub: Record<string, unknown> = { ...d, saisiNom: guichet ? staff!.nom : '' };
    delete pub.token;
    return json({ dossier: pub });
  } catch (e) {
    console.error('[renouvellement/depot]', e);
    return json({ errors: ['Service momentanément indisponible.'] }, 500);
  }
}
