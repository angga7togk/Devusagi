import { db } from '../db';
import type { Context } from 'gaman/types';

export type AuthUser = typeof db._schema['users']['$inferSelect'];

export async function requireAuth(ctx: Context): Promise<{ user: AuthUser } | { error: Response }> {
	const token = ctx.cookies.get('session_token');
	if (!token) return { error: ctx.send({ message: 'Unauthorized' }).unauthorized() };

	const session = await db.query.sessions.findFirst({
		where: (s, { eq, and, gt }) => and(eq(s.token, token!), gt(s.expires_at, new Date())),
		with: { user: true },
	});

	if (!session) return { error: ctx.send({ message: 'Unauthorized' }).unauthorized() };
	return { user: session.user };
}

export function sanitizeCookieValue(value: string | undefined): string | undefined {
	if (!value) return undefined;
	return value.replace(/[;\s]/g, '');
}
