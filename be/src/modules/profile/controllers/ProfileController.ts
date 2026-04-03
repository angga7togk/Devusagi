import { composeController } from 'gaman/compose';
import { requireAuth } from '../../../lib/auth';
import type { ProfileService } from '../services/ProfileService';

export type Deps = { profileService: ProfileService };

export default composeController(({ profileService }: Deps) => {
	return {
		async getMe(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const user = await profileService.getUserById(auth.user.id);
			if (!user) return ctx.send({ message: 'Not found' }).notFound();
			return ctx.send(profileService.sanitizeUser(user)).ok();
		},

		async updateUsername(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const body = await ctx.json<{ username: string }>();
			if (!body.username) return ctx.send({ message: 'Username required' }).badRequest();
			try {
				const updated = await profileService.updateUsername(auth.user.id, body.username);
				return ctx.send(profileService.sanitizeUser(updated)).ok();
			} catch (err: any) {
				return ctx.send({ message: err.message }).badRequest();
			}
		},

		async getPublicProfile(ctx) {
			const username = ctx.param('username');
			const user = await profileService.getUserByUsername(username);
			if (!user) return ctx.send({ message: 'Profile not found' }).notFound();
			await profileService.incrementProfileViews(user.id);
			return ctx.send(profileService.sanitizeUser(user)).ok();
		},
	};
});
