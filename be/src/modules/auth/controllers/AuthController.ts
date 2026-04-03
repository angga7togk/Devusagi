import { composeController } from 'gaman/compose';
import type { AuthService } from '../services/AuthService';

export type Deps = { authService: AuthService };

export default composeController(({ authService }: Deps) => {
	return {
		redirectToGithub(ctx) {
			const params = new URLSearchParams({
				client_id: process.env.GITHUB_CLIENT_ID!,
				redirect_uri: process.env.GITHUB_CALLBACK_URL!,
				scope: 'read:user user:email',
			});
			return new Response(null, {
				status: 302,
				headers: { Location: `https://github.com/login/oauth/authorize?${params}` },
			});
		},

		async handleCallback(ctx) {
			const code = ctx.query.code as string;
			const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4321';

			if (!code) {
				return new Response(null, {
					status: 302,
					headers: { Location: `${frontendUrl}/?error=auth` },
				});
			}

			try {
				const accessToken = await authService.exchangeCodeForToken(code);
				const githubUser = await authService.getGithubUser(accessToken);
				const { user, isNew } = await authService.findOrCreateUser(githubUser, accessToken);
				const sessionToken = await authService.createSession(user.id);
				const redirectTo = isNew ? `${frontendUrl}/onboarding` : `${frontendUrl}/dashboard`;

				return new Response(null, {
					status: 302,
					headers: {
						Location: redirectTo,
						'Set-Cookie': `session_token=${sessionToken}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000`,
					},
				});
			} catch (err) {
				console.error('[auth] callback error:', err);
				return new Response(null, {
					status: 302,
					headers: { Location: `${frontendUrl}/?error=auth` },
				});
			}
		},

		async logout(ctx) {
			const token = ctx.cookies.get('session_token');
			if (token) await authService.deleteSession(token);
			const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4321';
			return new Response(null, {
				status: 302,
				headers: {
					Location: `${frontendUrl}/`,
					'Set-Cookie': 'session_token=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0',
				},
			});
		},
	};
});
