import { composeService } from 'gaman/compose';
import type { RT } from 'gaman/types';
import { db } from '../../../db';
import { users } from '../../../db/schema';
import { eq, sql } from 'drizzle-orm';

export const ProfileService = composeService(() => {
	async function getUserById(id: string) {
		return db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, id) });
	}

	async function getUserByUsername(username: string) {
		const clean = username.replace(/^@/, '').toLowerCase();
		return db.query.users.findFirst({ where: (u, { eq }) => eq(u.username, clean) });
	}

	function sanitizeUser(user: any) {
		const { github_access_token, wakatime_api_key, ...safe } = user;
		return safe;
	}

	async function updateUsername(id: string, username: string) {
		const clean = username.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
		if (clean.length < 3) throw new Error('Username must be at least 3 characters');
		const existing = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.username, clean) });
		if (existing && existing.id !== id) throw new Error('Username already taken');
		const [updated] = await db
			.update(users)
			.set({ username: clean, updated_at: new Date() })
			.where(eq(users.id, id))
			.returning();
		return updated;
	}

	async function incrementProfileViews(id: string) {
		await db
			.update(users)
			.set({ profile_views: sql`${users.profile_views} + 1` })
			.where(eq(users.id, id));
	}

	return { getUserById, getUserByUsername, sanitizeUser, updateUsername, incrementProfileViews };
});

export type ProfileService = RT<typeof ProfileService>;
