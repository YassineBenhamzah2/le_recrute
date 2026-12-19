// Client HTTP unique. En production il parle au backend Express existant via les
// rewrites Next (/api → BACKEND_URL). En mode démo (NEXT_PUBLIC_DEMO=1) il répond
// depuis un faux serveur local qui reproduit les mêmes routes et les mêmes règles.
import type { UploadResult } from './types';

export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO === '1';
const TOKEN_KEY = 'userInfo';

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw).token as string) : null;
  } catch {
    return null;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  if (IS_DEMO) {
    const { demoFetch } = await import('./demo');
    return demoFetch<T>(method, path, body, getToken());
  }
  const token = getToken();
  const res = await fetch(path, {
    method,
    headers: {
      ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const d = (data || {}) as { message?: string; errors?: Record<string, string> };
    throw new ApiError(translate(d.message) || `Erreur ${res.status}`, res.status, d.errors);
  }
  return data as T;
}

// Les messages du backend sont parfois en anglais : on les rend lisibles.
function translate(m?: string) {
  if (!m) return m;
  const map: Record<string, string> = {
    'Not authorized, token failed': 'Votre session a expiré. Reconnectez-vous.',
    'Not authorized, no token': 'Connectez-vous pour continuer.',
    'Not Authorized as an admin': "Votre compte n'a pas accès à cette action.",
    'Invalide email ou mot de passe': 'Email ou mot de passe incorrect.',
    'Utilisateur existe deja': 'Un compte existe déjà avec cet email. Connectez-vous.',
  };
  return map[m] || m;
}

export const api = {
  get: <T>(p: string) => request<T>('GET', p),
  post: <T>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}),
  put: <T>(p: string, b?: unknown) => request<T>('PUT', p, b ?? {}),
  del: <T>(p: string) => request<T>('DELETE', p),
};

export async function uploadFile(file: File): Promise<UploadResult> {
  const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
  if (!allowed.includes(file.type) && !file.name.toLowerCase().endsWith('.pdf'))
    throw new ApiError('Format non accepté. Envoyez un PDF, JPG ou PNG.', 400);
  if (file.size > 15 * 1024 * 1024) throw new ApiError('Le fichier dépasse 15 Mo. Compressez-le puis réessayez.', 400);
  const fd = new FormData();
  fd.append('file', file);
  return request<UploadResult>('POST', '/api/upload', fd);
}

export function fileUrl(u?: string | null) {
  if (!u) return '';
  if (u.startsWith('data:') || u.startsWith('blob:')) return u;
  // Anciens dossiers : fichier rangé sur le bucket S3 de l'ancienne version, ou nom de fichier seul.
  // Dans les deux cas la pièce est servie par /uploads.
  const S3 = 'project-barid-bucket.s3.amazonaws.com/';
  if (u.includes(S3)) u = `/uploads/${u.split(S3)[1] || ''}`;
  if (u.startsWith('http')) return u;
  const path = u.startsWith('/') ? u : u.includes('/') ? `/${u}` : `/uploads/${u}`;
  // Les pièces des candidats sont protégées côté serveur : <iframe>, <img> et les liens
  // ne peuvent pas envoyer d'en-tête, le jeton passe donc en paramètre ?t=.
  // Les médias du site (cms_…), PDF de concours et logos restent publics et s'ouvrent sans.
  const name = path.split('/').pop() || '';
  if (!path.startsWith('/uploads/') || name.startsWith('cms_')) return path;
  const token = getToken();
  return token ? `${path}${path.includes('?') ? '&' : '?'}t=${encodeURIComponent(token)}` : path;
}
