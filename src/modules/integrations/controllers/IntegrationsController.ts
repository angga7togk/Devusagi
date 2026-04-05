import { composeController } from 'gaman/compose';
import { db } from '../../../db';
import { fetchWakatimeStats } from '../services/WakatimeService';
import { fetchDevtoArticles, fetchHashnodeArticles } from '../services/BlogService';

export default composeController(() => {
	async function getUser(username: string) {
		const clean = username.replace(/^@/, '').toLowerCase();
		return db.query.users.findFirst({
			where: (u, { eq }) => eq(u.username, clean),
		});
	}

	return {
		async getWakatime(ctx) {
			const user = await getUser(ctx.param('username'));
			if (!user) return ctx.send({ message: 'User not found' }).notFound();
			if (!user.wakatime_api_key) return ctx.send(null).ok();
			try {
				const stats = await fetchWakatimeStats(user.wakatime_api_key);
				return ctx.send(stats).ok();
			} catch {
				return ctx.send(null).ok();
			}
		},

		async getBlogs(ctx) {
			const user = await getUser(ctx.param('username'));
			if (!user) return ctx.send({ message: 'User not found' }).notFound();
			const posts: any[] = [];
			const source = ctx.query.source as string | undefined;

			const [devto, hashnode] = await Promise.allSettled([
				user.devto_username && (!source || source === 'devto')
					? fetchDevtoArticles(user.devto_username)
					: Promise.resolve([]),
				user.hashnode_username && (!source || source === 'hashnode')
					? fetchHashnodeArticles(user.hashnode_username)
					: Promise.resolve([]),
			]);

			if (devto.status === 'fulfilled') posts.push(...devto.value);
			if (hashnode.status === 'fulfilled') posts.push(...hashnode.value);
			posts.sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
			return ctx.send(posts.slice(0, 10)).ok();
		},
	};
});
