import type { Session, User as AuthUser } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';
import { toError } from './mappers';

export async function login(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw toError(error);
}

export type SignUpInput = { email: string; password: string; name: string; street: string };

/** Returns 'signed-in', or 'confirm-email' when the project requires e-mail confirmation. */
export async function signUp(input: SignUpInput): Promise<'signed-in' | 'confirm-email'> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    // Stored on the account; a database trigger also copies it into `profiles`.
    options: { data: { name: input.name.trim(), street: input.street.trim() } },
  });
  if (error) throw toError(error);
  return data.session ? 'signed-in' : 'confirm-email';
}

export async function logout(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw toError(error);
}

export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuthChange(cb: (session: Session | null) => void) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data.subscription.unsubscribe();
}

/** The app's User, built from the logged-in account (name etc. was saved at sign-up). */
export function userFromSession(u: AuthUser): User {
  const name = String(u.user_metadata.name ?? u.email?.split('@')[0] ?? 'Nabo');
  return {
    id: u.id,
    name,
    firstName: name.split(' ')[0] || name,
    street: String(u.user_metadata.street ?? ''),
    avatarColor: String(u.user_metadata.avatar_color ?? '#16A34A'),
    memberSince: u.created_at,
  };
}

export async function requireUserId(): Promise<string> {
  const session = await getSession();
  if (!session) throw new Error('Du er ikke logget ind');
  return session.user.id;
}
