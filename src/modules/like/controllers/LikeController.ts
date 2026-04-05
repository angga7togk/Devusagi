import { composeController } from 'gaman/compose';
import { requireAuth } from '../../../lib/auth';
import type { LikeService } from '../services/LikeService';

export type Deps = { likeService: LikeService };

export default composeController(({ likeService }: Deps) => {
	return {
		async likeProfile(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return ctx.send({ message: 'Login required' }).unauthorized();
			const username = ctx.param('username');
			try {
				const result = await likeService.likeProfile(auth.user.id, username);
				return ctx.send(result).ok();
			} catch (err: any) {
				return ctx.send({ message: err.message }).badRequest();
			}
		},

		async unlikeProfile(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return ctx.send({ message: 'Login required' }).unauthorized();
			const username = ctx.param('username');
			try {
				const result = await likeService.unlikeProfile(auth.user.id, username);
				return ctx.send(result).ok();
			} catch (err: any) {
				return ctx.send({ message: err.message }).badRequest();
			}
		},

		async getLikes(ctx) {
			const username = ctx.param('username');
			const { db } = await import('../../../db');
			const profile = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.username, username), columns: { id: true } });
			if (!profile) return ctx.send({ message: 'Not found' }).notFound();
			const count = await likeService.getLikeCount(profile.id);
			return ctx.send({ count }).ok();
		},
	};
});
