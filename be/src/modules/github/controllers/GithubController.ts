import { composeController } from 'gaman/compose';
import { db } from '../../../db';
import type { GithubService } from '../services/GithubService';

export type Deps = { githubService: GithubService };

async function getTokenForUsername(username: string): Promise<{ token: string; githubUsername: string } | null> {
	const clean = username.replace(/^@/, '').toLowerCase();
	const user = await db.query.users.findFirst({
		where: (u, { eq }) => eq(u.username, clean),
		columns: { github_access_token: true, github_username: true },
	});
	if (!user) return null;
	return { token: user.github_access_token, githubUsername: user.github_username };
}

export default composeController(({ githubService }: Deps) => {
	return {
		async getContribs(ctx) {
			const info = await getTokenForUsername(ctx.param('username'));
			if (!info) return ctx.send({ message: 'User not found' }).notFound();
			try {
				const data = await githubService.getContributions(info.githubUsername, info.token);
				return ctx.send(data).ok();
			} catch {
				return ctx.send({ error: 'GitHub API unavailable' }).ok();
			}
		},

		async getPinned(ctx) {
			const info = await getTokenForUsername(ctx.param('username'));
			if (!info) return ctx.send({ message: 'User not found' }).notFound();
			try {
				const data = await githubService.getPinnedRepos(info.githubUsername, info.token);
				return ctx.send(data).ok();
			} catch {
				return ctx.send([]).ok();
			}
		},

		async getStats(ctx) {
			const info = await getTokenForUsername(ctx.param('username'));
			if (!info) return ctx.send({ message: 'User not found' }).notFound();
			try {
				const data = await githubService.getUserStats(info.githubUsername, info.token);
				return ctx.send(data).ok();
			} catch {
				return ctx.send({ totalRepos: 0, totalStars: 0, followers: 0, following: 0 }).ok();
			}
		},
	};
});
