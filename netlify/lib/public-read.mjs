// Lecture publique BizNC pour le MCP : validation des paramètres, repérage de l'IA
// appelante, adresse IP hachée et appel du point d'entrée SQL mcp_public_request.
import { createHash } from 'node:crypto';

export const TYPES = ['company','directory','job','training','project','sector','tool','news','tender','award','legal','official','opportunity','event'];
export const MAX_LIMIT = 20;
export const MAX_OFFSET = 180;

export class ApiError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

const STATUSES = { forbidden: 503, unavailable: 503, invalid_params: 400, rate_limited: 429, busy: 429, document_not_found: 404 };

// Messages lus par l'IA : elle doit pouvoir expliquer le refus à la personne.
export const MESSAGES = {
  rate_limited: 'Limite de 60 requêtes par minute atteinte. Réessayez dans une minute.',
  busy: 'BizNC reçoit trop de demandes en ce moment. Réessayez dans une minute.',
  document_not_found: 'Document introuvable, ou plus ancien que 12 mois.',
  invalid_params: 'Paramètres invalides.',
  unavailable: 'BizNC est momentanément indisponible.',
};

const ARRAYS = ['types','sectors','provinces','communes','contract_types','location_zones','act_types','award_statuses'];
const TEXTS = ['q','ridet','date_from','date_to','sort'];

export function validateParams(input) {
  if (!input || Array.isArray(input) || typeof input !== 'object') throw new ApiError('invalid_params');
  const out = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null) continue;
    if (ARRAYS.includes(key)) {
      if (!Array.isArray(value) || value.length > 20 || value.some(v => typeof v !== 'string' || v.length > 200)) throw new ApiError('invalid_params');
      if (key === 'types' && value.some(v => !TYPES.includes(v))) throw new ApiError('invalid_params');
      if (value.length) out[key] = value;
    } else if (TEXTS.includes(key)) {
      if (typeof value !== 'string' || value.length > (key === 'q' ? 300 : 40)) throw new ApiError('invalid_params');
      if (key.startsWith('date_') && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value)) throw new ApiError('invalid_params');
      if (key === 'sort' && !['relevance','recent','amount','deadline'].includes(value)) throw new ApiError('invalid_params');
      if (key === 'ridet' && !/^\d{6,7}$/.test(value)) throw new ApiError('invalid_params');
      out[key] = value;
    } else if (key === 'limit' || key === 'offset') {
      if (!Number.isInteger(value) || value < 0) throw new ApiError('invalid_params');
      out[key] = key === 'limit' ? Math.min(Math.max(value, 1), MAX_LIMIT) : Math.min(value, MAX_OFFSET);
    } else if (key === 'amount_min' || key === 'amount_max') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new ApiError('invalid_params');
      out[key] = value;
    } else if (key === 'archives') {
      if (typeof value !== 'boolean') throw new ApiError('invalid_params');
      if (value) out.archives = true;
    } else throw new ApiError('invalid_params');
  }
  if (out.date_from && out.date_to && out.date_from > out.date_to) throw new ApiError('invalid_params');
  if (out.amount_min != null && out.amount_max != null && out.amount_min > out.amount_max) throw new ApiError('invalid_params');
  return out;
}

export function documentParams(key) {
  if (typeof key !== 'string' || !/^[a-z]+:.{1,280}$/.test(key.trim())) throw new ApiError('invalid_params');
  return { key: key.trim() };
}

// L'IA qui appelle, d'après son User-Agent. Sert au rapport d'utilisation, pas à filtrer.
export function clientOf(req) {
  const ua = (req.headers.get('user-agent') || '').toLowerCase();
  if (/openai|chatgpt/.test(ua)) return 'chatgpt';
  if (/claude|anthropic/.test(ua)) return 'claude';
  if (/mistral|le ?chat/.test(ua)) return 'mistral';
  if (/gemini|google/.test(ua)) return 'gemini';
  if (/copilot|vscode|github/.test(ua)) return 'copilot';
  if (/cursor/.test(ua)) return 'cursor';
  if (/perplexity/.test(ua)) return 'perplexity';
  return 'autre';
}

// Adresse du visiteur, hachée avec le jeton du site : jamais stockée en clair.
export function ipHash(req, context, env = process.env) {
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'inconnue';
  return createHash('sha256').update(`${ip}|${env.MCP_PUBLIC_TOKEN || ''}`).digest('hex');
}

export async function dispatch(caller, tool, action, params = {}, { fetcher = fetch, env = process.env } = {}) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  const token = env.MCP_PUBLIC_TOKEN;
  if (!url || !key || !token) throw new ApiError('unavailable', 503);
  const res = await fetcher(`${url}/rest/v1/rpc/mcp_public_request`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_token: token, p_ip_hash: caller.ipHash, p_client: caller.client, p_tool: tool, p_action: action, p: params }),
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const code = /^mcp:([a-z_]+)$/.exec(body?.message || '')?.[1];
    // Un jeton refusé est une panne de réglage chez nous : l'IA voit « indisponible ».
    const shown = code === 'forbidden' || !STATUSES[code] ? 'unavailable' : code;
    throw new ApiError(shown, STATUSES[shown]);
  }
  return body;
}

// Page BizNC où la personne retrouve ce type de contenu.
const PAGES = {
  job: 'https://biznc.nc/offres-emploi.html', tender: 'https://biznc.nc/appels-offres.html',
  news: 'https://biznc.nc/actualites.html', legal: 'https://biznc.nc/publications-legales.html',
  official: 'https://biznc.nc/actes-officiels.html', event: 'https://biznc.nc/app?tab=agenda',
  opportunity: 'https://biznc.nc/app?tab=opportunites', award: 'https://biznc.nc/observatoire/',
  company: 'https://biznc.nc/app?tab=societe', training: 'https://biznc.nc/formations/',
};

function withLinks(row) {
  if (!row || typeof row !== 'object') return row;
  const own = typeof row.source_url === 'string' && row.source_url.startsWith('https://biznc.nc/');
  const out = { ...row, biznc_url: own ? row.source_url : PAGES[row.type] };
  // Actualités : le texte appartient au média d'origine. Le MCP ne renvoie que
  // le titre, la date, la source et le lien, jamais de résumé.
  if (out.type === 'news') delete out.summary;
  return out;
}

// Adresse de la fiche publique d'une société : même règle que partials/company_slug.js
// (nom nettoyé), sauf pour les homonymes listés dans company_slugs.json.
export function companySlug(name) {
  const cleaned = String(name || '').trim().replace(/\s+/g, ' ')
    .replace(/\s*-\s*(SA|SAS|SARL|EURL|SCI|SCP|SNC|SCS|EI|SASU|SCM)\s*$/i, '')
    .replace(/\s+(SA|SAS|SARL|EURL|SCI|SCP|SNC|SCS|SASU|SCM)\s*$/i, '')
    .replace(/^ST[ÉE]\s+/i, 'Société ');
  return cleaned.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || null;
}

const SITE = 'https://biznc.nc';
const MAX_VERIFIED_FICHES = 5;
let slugOverrides = null;
const ficheCache = new Map();

// Lien direct vers la fiche, seulement si la page existe et porte bien ce RIDET
// (toutes les sociétés n'ont pas de page, et deux sociétés peuvent partager un nom).
async function companyFicheUrl(ridet, title, fetcher) {
  if (!/^\d{6,7}$/.test(ridet || '')) return null;
  if (ficheCache.has(ridet)) return ficheCache.get(ridet);
  let url = null;
  try {
    if (!slugOverrides) {
      const res = await fetcher(`${SITE}/company_slugs.json`, { signal: AbortSignal.timeout(2500) });
      slugOverrides = res.ok ? ((await res.json())?.slugs || {}) : {};
    }
    const slug = slugOverrides[ridet] || companySlug(title);
    if (slug) {
      const candidate = `${SITE}/societes/${slug}.html`;
      const res = await fetcher(candidate, { signal: AbortSignal.timeout(2500) });
      if (res.ok && (await res.text()).includes(`RIDET ${ridet}`)) url = candidate;
    }
  } catch { return null; }
  if (ficheCache.size > 2000) ficheCache.clear();
  ficheCache.set(ridet, url);
  return url;
}

async function withCompanyLinks(rows, fetcher) {
  let budget = MAX_VERIFIED_FICHES;
  return Promise.all(rows.map(async row => {
    if (row?.type !== 'company' || budget <= 0) return row;
    budget -= 1;
    const url = await companyFicheUrl(row.ridets?.[0] || row.extra?.ridet, row.title, fetcher);
    return url ? { ...row, biznc_url: url } : row;
  }));
}

// Enveloppe commune : source, attribution attendue, liens BizNC sur chaque ligne.
// generated_at : date de la réponse, pour juger de la fraîcheur. next_offset : valeur
// d'offset à renvoyer pour la page suivante, absente quand il n'y a plus rien.
export async function present(result, { fetcher = fetch, now = new Date() } = {}) {
  const out = { source: 'BizNC (biznc.nc)', attribution: 'Citer « BizNC » avec le lien biznc_url ou source_url de chaque résultat.', generated_at: now.toISOString() };
  if (Array.isArray(result?.rows)) {
    const next = Number(result.offset || 0) + result.rows.length;
    const paging = Number(result.total) > next && result.rows.length > 0 && next <= MAX_OFFSET ? { next_offset: next } : {};
    return { ...out, ...result, ...paging, rows: await withCompanyLinks(result.rows.map(withLinks), fetcher) };
  }
  if (result?.key) return { ...out, ...(await withCompanyLinks([withLinks(result)], fetcher))[0] };
  return { ...out, ...result };
}

// Observatoire économique : les fichiers ouverts de biznc.nc/observatoire/data/v1/.
export const OBSERVATOIRE_PAGES = ['indicateurs','vue-ensemble','emploi','marches-publics','entreprises','territoires','competences','conjoncture','actes-legaux','agenda','reseaux-sociaux'];

// Les listes longues sont coupées à 20 éléments, comme les autres réponses.
export function trimLists(value, max = MAX_LIMIT) {
  if (Array.isArray(value)) {
    const kept = value.slice(0, max).map(v => trimLists(v, max));
    return value.length > max ? [...kept, { coupe: `${value.length - max} éléments de plus dans le fichier complet` }] : kept;
  }
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, trimLists(v, max)]));
  return value;
}

export async function observatoire(page, { fetcher = fetch } = {}) {
  if (!OBSERVATOIRE_PAGES.includes(page)) throw new ApiError('invalid_params');
  const file = `${SITE}/observatoire/data/v1/${page}.json`;
  let data;
  try {
    const res = await fetcher(file, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(String(res.status));
    data = await res.json();
  } catch { throw new ApiError('unavailable', 503); }
  return {
    source: 'Observatoire économique BizNC (biznc.nc/observatoire)',
    attribution: 'Citer « Observatoire BizNC » avec le lien biznc_url. Les volumes portent sur les sources suivies par BizNC, pas sur des statistiques officielles.',
    page, biznc_url: page === 'indicateurs' || page === 'vue-ensemble' ? `${SITE}/observatoire/` : `${SITE}/observatoire/${page}/`,
    fichier_complet: file, licence: 'CC BY 4.0', donnees: trimLists(data),
  };
}

// Outils pratiques de biznc.nc/outils-pratiques/ : ils ne sont pas dans l'index de
// recherche (le type « tool » y désigne les outils numériques professionnels), donc
// on lit leur catalogue publié par le site.
const plain = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export async function outilsPratiques({ q, limit = 10, offset = 0 } = {}, { fetcher = fetch } = {}) {
  let data;
  try {
    const res = await fetcher(`${SITE}/outils-pratiques/index.json`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(String(res.status));
    data = await res.json();
  } catch { throw new ApiError('unavailable', 503); }
  const groups = Object.fromEntries((data.groupes || []).map(g => [g.key, g.label]));
  const words = plain(q).split(/[^a-z0-9]+/).filter(w => w.length > 1);
  const scored = (data.outils || []).map(o => {
    const title = plain(o.titre), rest = plain(`${o.resume} ${o.keywords} ${groups[o.groupe] || ''}`);
    const score = words.reduce((n, w) => n + (title.includes(w) ? 3 : rest.includes(w) ? 1 : 0), 0);
    return { o, score };
  }).filter(x => !words.length || x.score > 0)
    .sort((a, b) => b.score - a.score || (a.o.ordre ?? 0) - (b.o.ordre ?? 0));
  const max = Math.min(Math.max(limit, 1), MAX_LIMIT);
  return {
    source: 'BizNC (biznc.nc)', attribution: 'Citer « BizNC » avec le lien biznc_url de chaque outil.',
    total: scored.length, limit: max, offset,
    rows: scored.slice(offset, offset + max).map(({ o }) => ({
      type: 'outil_pratique', title: o.titre, summary: o.resume, group: groups[o.groupe],
      biznc_url: `${SITE}/outils-pratiques/${o.slug}`,
    })),
  };
}
