// Règles métier partagées entre l'interface et le serveur
// (campagne de renouvellement de la couverture santé ASMAR 2027)

export type Membre = { id: string; lien: string; nom: string; prenoms: string; cmu?: string; enrolCMU?: boolean; ad?: string };
export type FileRef = { path: string; name: string; type: string; size: number };
export type Piece = { canal: string; files: FileRef[]; sous?: string; verif?: string; motif?: string; commentaire?: string; checks?: boolean[]; verifPar?: string; verifAt?: string };
export type Adherent = { nom: string; prenoms: string; matricule: string; tel: string; email: string; wtw: string; categorie: string };
export type Dossier = {
  id: string; createdAt: string; canalDepot: string; saisiPar: string; adherent: Adherent; membres: Membre[];
  nouvel2026: boolean; confirmWtw: boolean; pieces: Record<string, Piece>; piecesDepot: Record<string, string>;
  statut: number; statutAt: string; horsDelai: boolean; token: string; empreinte?: string; gestionnaire?: string;
  bordereau?: string; demo?: boolean; historique: unknown[]; updatedAt: string; [k: string]: unknown;
};
export type Params = {
  dateLimite: string; attendus: number; wtwRegex: string; wtwExemple: string;
  grille: Record<string, number[]>; seuilPriseEnCharge: number; seuilComplement: number; logos: Record<string, { url: string; path?: string }>;
};

export const DEF_PARAMS: Params = {
  dateLimite: '2026-12-31T23:59', attendus: 2300, wtwRegex: '^[A-Za-z][0-9]{4}-?[0-9]{5}$', wtwExemple: 'G1532-00XXX',
  grille: { cadre: [198400, 220800, 232000], maitrise: [132000, 156600, 168000], employe: [47600, 53880, 66400] },
  seuilPriseEnCharge: 3, seuilComplement: 10, logos: {},
};

export const STEPS = ['', 'Dépôt enregistré', 'En cours de vérification', 'Pièces complémentaires requises', 'Dossier validé (complet)', 'Transmis à WTW / assureur', 'Carte 2027 émise / disponible', 'Clôturé & archivé'];
export const CANAL: Record<string, string> = { numerique: 'Fournie numériquement', physique: 'Remise physique Mu2S', whatsapp: 'Transmise WhatsApp', attente: 'En attente' };
export const CANAUX = Object.keys(CANAL);
export const CATS: [string, string][] = [['cadre', 'Cadre'], ['maitrise', 'Maîtrise'], ['employe', 'Employé-ouvrier']];
export const CATL: Record<string, string> = Object.fromEntries(CATS);
export const GROWS = ['Couple ou agent seul (1 ou 2 personnes)', 'Couple + 1 enfant (3 personnes)', 'Couple + 2 enfants (4 personnes)'];
export const SOUS: Record<string, string[]> = { certif: ['Certificat de vie', 'Récépissé de dépôt'], cmuA: ['Copie de la carte CMU', 'Document CNPS avec n° CMU'], cmuB: ['Carte CMU', 'Récépissé d’enrôlement'] };
export const sousOf = (k: string) => (k === 'certif' ? SOUS.certif : k === 'cmuA' ? SOUS.cmuA : k.startsWith('cmuB') ? SOUS.cmuB : null);

type PieceDef = { k: string; t: string; m?: string; label: string; hint?: string };
type Famille = { adherent: { nom: string; prenoms: string }; membres: Membre[]; nouvel2026: boolean };

export const mName = (x: Famille, m: Membre) =>
  m.id === 'm0' ? (`${x.adherent.nom} ${x.adherent.prenoms}`.trim() || 'Adhérent principal') : (`${m.nom} ${m.prenoms}`.trim() || m.lien);

export function piecesFor(x: Famille): PieceDef[] {
  const L: PieceDef[] = [
    { k: 'recu', t: 'recu', label: 'Reçu de versement de la cotisation', hint: 'Le numéro de votre carte de santé WTW doit obligatoirement figurer sur le reçu.' },
    { k: 'certif', t: 'certif', label: 'Certificat de vie CNPS ou récépissé de dépôt', hint: 'Photocopie du certificat de vie transmis à la CNPS ou, à défaut, du récépissé de dépôt.' },
  ];
  x.membres.forEach((m) => L.push({ k: 'photo_' + m.id, t: 'photo', m: m.id, label: '2 photos d’identité · ' + mName(x, m), hint: 'Pour le renouvellement des cartes en mars 2027.' }));
  if (x.nouvel2026) L.push({ k: 'cmuA', t: 'cmu', label: 'Justificatif du numéro CMU (nouvel adhérent 2026)', hint: 'Photocopie de la carte CMU ou document CNPS faisant apparaître le numéro CMU.' });
  x.membres.filter((m) => m.enrolCMU).forEach((m) => L.push({ k: 'cmuB_' + m.id, t: 'cmu', m: m.id, label: 'Carte CMU ou récépissé d’enrôlement · ' + mName(x, m), hint: 'Copie de la carte CMU si elle est disponible, sinon le récépissé d’enrôlement.' }));
  return L;
}

/** Prime ASMAR selon la grille Mu2S (catégorie × nombre de personnes, 4 au maximum). */
export function primeFrom(grille: Params['grille'] | undefined, cat: string, n: number) {
  const g = (grille || {})[cat];
  if (!cat || !g) return null;
  if (n > 4) return { hors: true as const, n };
  const i = n <= 2 ? 0 : n - 2;
  const v = +g[i];
  return v ? { v, i, n } : null;
}

/** Chaîne canonique dont l'empreinte SHA-256 authentifie l'accusé de réception. */
export const empreinteSource = (d: Pick<Dossier, 'id' | 'createdAt' | 'adherent' | 'membres' | 'piecesDepot'>) =>
  JSON.stringify([d.id, d.createdAt, d.adherent.wtw, d.adherent.nom, d.adherent.prenoms,
    // N° d'ayant droit ajouté seulement s'il est renseigné : les empreintes des dossiers antérieurs restent valides.
    d.membres.map((m) => (m.ad ? [m.lien, m.nom, m.prenoms, m.cmu || '', m.ad] : [m.lien, m.nom, m.prenoms, m.cmu || ''])), Object.entries(d.piecesDepot || {}).sort()]);

export const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Version d'un dossier sans chemins de fichiers, pour les pages publiques. */
export function publicView(d: Dossier) {
  const pieces: Record<string, Partial<Piece>> = {};
  for (const [k, p] of Object.entries(d.pieces || {})) pieces[k] = { canal: p.canal, sous: p.sous, verif: p.verif, motif: p.motif, commentaire: p.commentaire, files: [] };
  return {
    id: d.id, createdAt: d.createdAt, canalDepot: d.canalDepot, saisiPar: '', adherent: d.adherent, membres: d.membres,
    nouvel2026: d.nouvel2026, pieces, piecesDepot: d.piecesDepot, statut: d.statut, statutAt: d.statutAt, horsDelai: d.horsDelai,
    empreinte: d.empreinte, historique: ((d.historique || []) as { at: string; st?: number; action: string }[]).filter((h) => h.st).map((h) => ({ at: h.at, st: h.st, action: h.action })),
  };
}
