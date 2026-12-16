import { z } from 'zod';

/** Mesmo formato da constraint profiles_username_format no banco. */
export const USERNAME_RE = /^[a-z0-9_]{3,30}$/;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Use pelo menos 3 caracteres.')
  .max(30, 'Use no máximo 30 caracteres.')
  .regex(/^[a-z0-9_]+$/, 'Só letras sem acento, números e _.');

export const emailSchema = z.string().trim().toLowerCase().email('Esse email não parece válido.');

export const passwordSchema = z
  .string()
  .min(8, 'A senha precisa de pelo menos 8 caracteres.')
  .max(72, 'Senha longa demais (máximo 72).')
  .regex(/[A-Za-z]/, 'Inclua pelo menos uma letra.')
  .regex(/\d/, 'Inclua pelo menos um número.');

/** Primeiro erro de um schema, ou null se o valor passa. */
export function validationError<T>(schema: z.ZodType<T>, value: unknown): string | null {
  const r = schema.safeParse(value);
  return r.success ? null : r.error.issues[0]?.message ?? 'Valor inválido.';
}

/** Sugestão de username a partir de nome/email: minúsculo, sem acento, só [a-z0-9_]. */
export function suggestUsername(source: string): string {
  const base = source
    .split('@')[0]
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
  return base.length >= 3 ? base : `${base}${'cine'.slice(0, 3 - base.length + 1)}`.slice(0, 24);
}

/** Força da senha de 0 a 4, para a barrinha do cadastro. */
export function passwordStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(4, score) as 0 | 1 | 2 | 3 | 4;
}
