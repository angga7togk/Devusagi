import { composeService } from 'gaman/compose';
import type { RT } from 'gaman/types';
import { db } from '../../../db';
import { users, sessions } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export const AuthService = composeService(() => {
	async function exchangeCodeForToken(code: string): Promise<string> {
		const res = await fetch('https://github.com/login/oauth/access_token', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
			body: JSON.stringify({
				client_id: process.env.GITHUB_CLIENT_ID,
				client_secret: process.env.GITHUB_CLIENT_SECRET,
				code,
			}),
		});
		const data = await res.json() as any;
		if (!data.access_token) throw new Error(data.error_description || 'Failed to get access token');
		return data.access_token;
	}

	async function getGithubUser(token: string) {
		const [userRes, emailsRes] = await Promise.all([
			fetch('https://api.github.com/user', {
				headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'DevUsagi/1.0' },
			}),
			fetch('https://api.github.com/user/emails', {
				headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'DevUsagi/1.0' },
			}),
		]);
		const user = await userRes.json() as any;
		const emails = (await emailsRes.json()) as any[];
		const primaryEmail = emails.find((e: any) => e.primary)?.email || user.email || null;
		return { ...user, primaryEmail };
	}

	async function findOrCreateUser(githubUser: any, token: string): Promise<{ user: typeof users.$inferSelect; isNew: boolean }> {
		const existing = await db.query.users.findFirst({
			where: (u, { eq }) => eq(u.github_id, String(githubUser.id)),
		});

		if (existing) {
			const [updated] = await db
				.update(users)
				.set({
					github_access_token: token,
					updated_at: new Date(),
				})
				.where(eq(users.id, existing.id))
				.returning();
			if (!updated) throw new Error('Failed to update user');
			return { user: updated, isNew: false };
		}

		const username = await generateUsername(githubUser.login);

		// Default profile config populated from GitHub data
		const defaultProfileConfig = {
			name: githubUser.name || githubUser.login,
			bio: githubUser.bio || `Software developer. Find me on GitHub @${githubUser.login}.`,
			avatar: null,
			banner: null,
			tags: (githubUser.hireable ? ['open-to-work'] : []).concat(
				githubUser.blog ? ['portfolio'] : []
			).slice(0, 5),
			theme: { primary: '#00ff80', mode: 'dark' as const },
		};

		// NEW unified UI configuration
		const defaultUIConfig: any = {
			ui_mode: 'stack',
			theme: '#00ff80',
			layout: [
				{
					id: 'hdr1',
					type: 'profile_header',
					cols: 4,
					data: {
						name: githubUser.name || githubUser.login,
						bio: githubUser.bio || `Software developer. Find me on GitHub @${githubUser.login}.`,
						avatar: null,
						tags: (githubUser.hireable ? ['open-to-work'] : []).concat(
							githubUser.blog ? ['portfolio'] : []
						).slice(0, 5),
					}
				},
				{ id: 'gs1', type: 'github_stats', cols: 2, data: {} },
				{ id: 'gc1', type: 'github_contribs', cols: 2, data: {} },
				{ id: 'gp1', type: 'github_pinned', cols: 4, data: {} },
				{
					id: 'lnk1',
					type: 'link',
					cols: 4,
					data: {
						title: 'GitHub Profile',
						url: `https://github.com/${githubUser.login}`,
						icon: 'lucide:github',
					}
				}
			]
		};

		const [newUser] = await db
			.insert(users)
			.values({
				username,
				github_id: String(githubUser.id),
				github_username: githubUser.login,
				github_access_token: token,
				name: githubUser.name || githubUser.login,
				email: githubUser.primaryEmail,
				profile_config: defaultProfileConfig,
				layout_config: [], // legacy
				ui_config: defaultUIConfig,
			})
			.returning();

		if (!newUser) throw new Error('Failed to create user');
		return { user: newUser, isNew: true };
	}

	async function generateUsername(base: string): Promise<string> {
		const clean = base.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 25);
		const existing = await db.query.users.findFirst({
			where: (u, { eq }) => eq(u.username, clean),
		});
		if (!existing) return clean;
		const suffix = Math.floor(Math.random() * 9000) + 1000;
		return `${clean}${suffix}`.slice(0, 30);
	}

	async function createSession(userId: string): Promise<string> {
		const token = `${crypto.randomUUID()}-${crypto.randomUUID()}`.replace(/-/g, '');
		const expires_at = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
		await db.insert(sessions).values({ user_id: userId, token, expires_at });
		return token;
	}

	async function deleteSession(token: string): Promise<void> {
		await db.delete(sessions).where(eq(sessions.token, token));
	}

	return { exchangeCodeForToken, getGithubUser, findOrCreateUser, createSession, deleteSession };
});

export type AuthService = RT<typeof AuthService>;
