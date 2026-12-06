import 'server-only';
import { createHmac, createHash, randomInt, timingSafeEqual } from 'crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CANAUX, CATL, DEF_PARAMS, ID_ALPHABET, piecesFor, sousOf, type Membre, type Params } from './shared';

export const BUCKET = 'rnv-pieces';
const MAX_FILE = 20 * 1024 * 1024;
const TYPES = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/;

let admin: SupabaseClient | null = null;
export function sbAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Configuration Supabase manquante (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).');
  return (admin ||= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
}

export async function loadParams(): Promise<Params> {
  const { data } = await sbAdmin().from('rnv_params').select('data').eq('id', 1).maybeSingle();
  return { ...DEF_PARAMS, ...((data?.data as Partial<Params>) || {}) };
}

/** Membre de l'équipe derrière un jeton Supabase (saisie au guichet), sinon null. */
export async function staffFromRequest(req: Request) {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) return null;
  const { data } = await sbAdmin().auth.getUser(tok);
  if (!data.user) return null;
  const { data: s } = await sbAdmin().from('rnv_staff').select('user_id,nom,role').eq('user_id', data.user.id).maybeSingle();
  return s as { user_id: string; nom: string; role: string } | null;
}

export const rand = (n: number) => Array.from({ length: n }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join('');
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex').toUpperCase();

function secret() { return process.env.RNV_TICKET_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ''; }
/** Ticket signé reliant l'étape « préparer » à l'étape « valider » du dépôt (30 min). */
export function signTicket(obj: object) {
  const body = Buffer.from(JSON.stringify({ ...obj, exp: Date.now() + 30 * 60e3 })).toString('base64url');
  return body + '.' + createHmac('sha256', secret()).update(body).digest('base64url');
}
export function readTicket<T>(t: string): T | null {
  const [body, sig] = String(t || '').split('.');
  if (!body || !sig) return null;
  const exp = createHmac('sha256', secret()).update(body).digest('base64url');
  if (exp.length !== sig.length || !timingSafeEqual(Buffer.from(exp), Buffer.from(sig))) return null;
  const o = JSON.parse(Buffer.from(body, 'base64url').toString());
  return o.exp > Date.now() ? (o as T) : null;
}

type FileMeta = { name: string; type: string; size: number };
export type PiecePayload = { canal: string; sous?: string; files: FileMeta[] };
export type DepotPayload = {
  agent?: boolean;
  adherent: { nom: string; prenoms: string; matricule: string; tel: string; email?: string; wtw: string; categorie: string };
  membres: Membre[]; nouvel2026: boolean; confirmWtw: boolean; sansWtw?: boolean; pieces: Record<string, PiecePayload>;
};
const str = (v: unknown, max = 120) => String(v ?? '').trim().slice(0, max);

/** Nettoie et contrôle un dépôt reçu du navigateur. Renvoie [dossier partiel, erreurs]. */
export function checkDepot(p: DepotPayload, params: Params) {
  const e: string[] = [];
  const a = {
    nom: str(p?.adherent?.nom, 80).toUpperCase(), prenoms: str(p?.adherent?.prenoms, 120), matricule: str(p?.adherent?.matricule, 40),
    tel: str(p?.adherent?.tel, 30), email: str(p?.adherent?.email, 120), wtw: str(p?.adherent?.wtw, 30).toUpperCase(), categorie: str(p?.adherent?.categorie, 20),
  };
  if (!a.nom || !a.prenoms) e.push('Nom et prénoms de l’adhérent obligatoires.');
  if (!CATL[a.categorie]) e.push('Catégorie professionnelle invalide.');
  let re: RegExp; try { re = new RegExp(params.wtwRegex); } catch { re = /^.{4,}$/; }
  const sansWtw = !!p?.sansWtw;
  if (sansWtw) a.wtw = '';
  else if (!re.test(a.wtw)) e.push('Numéro de carte WTW invalide.');
  if (a.tel.replace(/\D/g, '').length < 8) e.push('Téléphone invalide.');
  const nouvel2026 = !!p?.nouvel2026;
  const raw = Array.isArray(p?.membres) ? p.membres.slice(0, 15) : [];
  const membres: Membre[] = raw.map((m, i) => ({
    id: i === 0 ? 'm0' : /^m\d{1,3}$/.test(m.id) ? m.id : 'm' + i,
    lien: i === 0 ? 'Adhérent' : m.lien === 'Conjoint' ? 'Conjoint' : 'Enfant',
    nom: i === 0 ? a.nom : str(m.nom, 80).toUpperCase(), prenoms: i === 0 ? a.prenoms : str(m.prenoms, 120),
    cmu: nouvel2026 || m.enrolCMU ? str(m.cmu, 30) : '', enrolCMU: !!m.enrolCMU,
    ad: i === 0 || sansWtw ? '' : str(m.ad, 30).toUpperCase().replace(/\s+/g, ''),
  }));
  membres.forEach((m) => { if (!m.ad) delete m.ad; });
  if (!membres.length) e.push('Composition familiale manquante.');
  if (new Set(membres.map((m) => m.id)).size !== membres.length) e.push('Bénéficiaires en double.');
  membres.forEach((m, i) => {
    if (i && (!m.nom || !m.prenoms)) e.push(`Bénéficiaire n° ${i + 1} incomplet.`);
    if (nouvel2026 && !m.enrolCMU && !m.cmu) e.push(`Numéro CMU manquant pour ${m.nom} ${m.prenoms}.`);
  });
  const fam = { adherent: a, membres, nouvel2026 };
  const list = piecesFor(fam);
  const pieces: Record<string, PiecePayload> = {};
  for (const d of list) {
    const s = p?.pieces?.[d.k] || { canal: 'attente', files: [] };
    const canal = CANAUX.includes(s.canal) ? s.canal : 'attente';
    const files = canal === 'numerique' ? (Array.isArray(s.files) ? s.files : []) : [];
    const max = d.t === 'photo' ? 2 : 5;
    if (files.length > max) e.push(`${d.label} : ${max} fichiers au maximum.`);
    files.forEach((f) => { if (!TYPES.test(f.type) || !(f.size > 0) || f.size > MAX_FILE) e.push(`${d.label} : fichier refusé (photo ou PDF de 20 Mo au plus).`); });
    const so = sousOf(d.k);
    pieces[d.k] = { canal: canal === 'numerique' && !files.length ? 'attente' : canal, sous: so ? (so.includes(String(s.sous)) ? String(s.sous) : so[0]) : '', files: files.map((f) => ({ name: str(f.name, 100), type: f.type, size: f.size })) };
  }
  if (!sansWtw && pieces.recu?.canal !== 'attente' && !p?.confirmWtw) e.push('Confirmation du numéro WTW sur le reçu manquante.');
  return { fam: { adherent: a, membres, nouvel2026, confirmWtw: !sansWtw && !!p?.confirmWtw, sansWtw }, pieces, errors: e };
}

export const extOf = (f: FileMeta) => {
  const m = /\.([a-z0-9]{2,4})$/i.exec(f.name || '');
  if (m) return m[1].toLowerCase();
  return f.type.includes('pdf') ? 'pdf' : f.type.includes('png') ? 'png' : f.type.includes('webp') ? 'webp' : 'jpg';
};

/** Crée les URL de dépôt signées (une par fichier) dans le stockage privé. */
export async function uploadSlots(id: string, pieces: Record<string, PiecePayload>, prefix = '') {
  const slots: Record<string, { path: string; token: string }[]> = {};
  for (const [k, p] of Object.entries(pieces)) {
    slots[k] = [];
    for (let i = 0; i < p.files.length; i++) {
      const path = `${id}/${prefix}${k}/${i + 1}-${rand(6).toLowerCase()}.${extOf(p.files[i])}`;
      const { data, error } = await sbAdmin().storage.from(BUCKET).createSignedUploadUrl(path);
      if (error || !data) throw new Error('Préparation du dépôt impossible.');
      slots[k].push({ path, token: data.token });
    }
  }
  return slots;
}

/** Vérifie que chaque fichier annoncé a bien été déposé. */
export async function filesPresent(slots: Record<string, { path: string }[]>) {
  const dirs = new Map<string, Set<string>>();
  for (const L of Object.values(slots)) for (const { path } of L) {
    const dir = path.slice(0, path.lastIndexOf('/'));
    if (!dirs.has(dir)) {
      const { data } = await sbAdmin().storage.from(BUCKET).list(dir, { limit: 100 });
      dirs.set(dir, new Set((data || []).map((o) => o.name)));
    }
    if (!dirs.get(dir)!.has(path.slice(path.lastIndexOf('/') + 1))) return false;
  }
  return true;
}

export const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } });
