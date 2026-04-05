import { composeService } from 'gaman/compose';
import type { RT } from 'gaman/types';
import { db } from '../../../db';
import { profile_likes, users } from '../../../db/schema';
import { eq, and, count, sql } from 'drizzle-orm';

export const LikeService = composeService(() => {
	async function likeProfile(likerUserId: string, profileUsername: string) {
		const profile = await db.query.users.findFirst({
			where: (u, { eq }) => eq(u.username, profileUsername),
			columns: { id: true },
		});
		if (!profile) throw new Error('Profile not found');
		if (profile.id === likerUserId) throw new Error('Cannot like your own profile');

		// Upsert - ignore if already liked
		const existing = await db.query.profile_likes.findFirst({
			where: (l, { and, eq }) => and(eq(l.profile_user_id, profile.id), eq(l.liker_user_id, likerUserId)),
		});
		if (!existing) {
			await db.insert(profile_likes).values({
				profile_user_id: profile.id,
				liker_user_id: likerUserId,
			});
		}
		const cnt = await db.select({ c: count() }).from(profile_likes).where(eq(profile_likes.profile_user_id, profile.id));
		return { count: cnt[0]?.c ?? 0 };
	}

	async function unlikeProfile(likerUserId: string, profileUsername: string) {
		const profile = await db.query.users.findFirst({
			where: (u, { eq }) => eq(u.username, profileUsername),
			columns: { id: true },
		});
		if (!profile) throw new Error('Profile not found');

		await db.delete(profile_likes).where(
			and(eq(profile_likes.profile_user_id, profile.id), eq(profile_likes.liker_user_id, likerUserId))
		);
		const cnt = await db.select({ c: count() }).from(profile_likes).where(eq(profile_likes.profile_user_id, profile.id));
		return { count: cnt[0]?.c ?? 0 };
	}

	async function getLikeCount(profileUserId: string) {
		const cnt = await db.select({ c: count() }).from(profile_likes).where(eq(profile_likes.profile_user_id, profileUserId));
		return cnt[0]?.c ?? 0;
	}

	async function hasLiked(likerUserId: string, profileUserId: string) {
		const row = await db.query.profile_likes.findFirst({
			where: (l, { and, eq }) => and(eq(l.profile_user_id, profileUserId), eq(l.liker_user_id, likerUserId)),
		});
		return !!row;
	}

	return { likeProfile, unlikeProfile, getLikeCount, hasLiked };
});

export type LikeService = RT<typeof LikeService>;
