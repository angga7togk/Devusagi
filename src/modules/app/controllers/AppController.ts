/**
 * ==========================================================================
 * Gaman Controller — App
 * ==========================================================================
 */

import { composeController } from 'gaman/compose';
import { AppService } from '../services/AppService';
import { ProfileService } from '../../profile/services/ProfileService';
import { GithubService } from '../../github/services/GithubService';
import { LikeService } from '../../like/services/LikeService';
import { requireAuth } from '../../../lib/auth';
import { fetchWakatimeStats } from '../../integrations/services/WakatimeService';
import { fetchDevtoArticles, fetchHashnodeArticles } from '../../integrations/services/BlogService';

export type Deps = {
	appService: AppService;
	profileService: ProfileService;
	githubService: GithubService;
	likeService: LikeService;
};

export default composeController(({ profileService, githubService, likeService }: Deps) => {
	return {
		async home(ctx) {
			const token = ctx.cookies.get('session_token');
			let isLoggedIn = false;
			if (token) {
				const auth = await requireAuth(ctx);
				if (!('error' in auth)) isLoggedIn = true;
			}
			const hasError = ctx.query.error === 'auth';
			return ctx.render('pages/index', { hasError, isLoggedIn });
		},
		
		async pricing(ctx) {
			return ctx.render('pages/pricing');
		},

		async onboarding(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return new Response(null, { status: 302, headers: { Location: '/' } });
			const user = await profileService.getUserById(auth.user.id);
			if (!user) return new Response(null, { status: 302, headers: { Location: '/' } });
			const layoutLen = (user.ui_config?.layout?.length ?? 0) + (user.layout_config?.length ?? 0);
			if (layoutLen > 0) {
				return new Response(null, { status: 302, headers: { Location: '/dashboard' } });
			}
			const githubAvatar = `https://github.com/${user.github_username}.png`;
			return ctx.render('pages/onboarding', { user: profileService.sanitizeUser(user), githubAvatar });
		},

		async profile(ctx) {
			const username = ctx.param('username');
			const user = await profileService.getUserByUsername(username);

			if (!user) return new Response(null, { status: 302, headers: { Location: '/404' } });
			await profileService.incrementProfileViews(user.id);
			
			const ui = user.ui_config || { ui_mode: 'stack', theme: '#00ff80', layout: [] };
			const accent = ui.theme || '#00ff80';

			let isOwner = false;
			const token = ctx.cookies.get('session_token');
			if (token) {
				const auth = await requireAuth(ctx);
				if (!('error' in auth)) isOwner = auth.user.id === user.id;
			}

			const allBlocks = [
				...(ui.layout || []),
				...(ui.tabs?.flatMap((t: any) => t.layout) || []),
			];
			const blockTypes = new Set(allBlocks.map((b: any) => b.type));

			const [contribs, pinned, githubStats, blogs, wakatime] = await Promise.all([
				blockTypes.has('github_contribs')
					? githubService.getContributions(user.github_username, user.github_access_token).catch(() => null)
					: Promise.resolve(null),
				blockTypes.has('github_pinned')
					? githubService.getPinnedRepos(user.github_username, user.github_access_token).catch(() => [])
					: Promise.resolve([]),
				blockTypes.has('github_stats')
					? githubService.getUserStats(user.github_username, user.github_access_token).catch(() => null)
					: Promise.resolve(null),
				blockTypes.has('blog')
					? (async () => {
							const blogBlock = allBlocks.find((b: any) => b.type === 'blog') as any;
							const src = blogBlock?.data?.source || blogBlock?.source;
							const results = await Promise.all([
								(src === 'devto' || src === 'both') && user.devto_username
									? fetchDevtoArticles(user.devto_username)
									: Promise.resolve([]),
								(src === 'hashnode' || src === 'both') && user.hashnode_username
									? fetchHashnodeArticles(user.hashnode_username)
									: Promise.resolve([]),
							]);
							return [...results[0], ...results[1]];
					  })()
					: Promise.resolve([]),
				blockTypes.has('wakatime') && user.wakatime_api_key
					? fetchWakatimeStats(user.wakatime_api_key).catch(() => null)
					: Promise.resolve(null),
			]);

			// Tab query param
			const tabParam = ctx.query.tab;
			if (tabParam && ui.ui_mode === 'tabs' && ui.tabs) {
				const tabExists = ui.tabs.some((t: any) => t.name === tabParam);
				if (tabExists) ui.active_tab = tabParam;
			}

			// Like count + likedByMe
			const [likeCount, likedByMe] = await Promise.all([
				likeService.getLikeCount(user.id),
				(async () => {
					if (isOwner) return false;
					const token2 = ctx.cookies.get('session_token');
					if (!token2) return false;
					const auth2 = await requireAuth(ctx);
					if ('error' in auth2) return false;
					return likeService.hasLiked(auth2.user.id, user.id);
				})(),
			]);

			return ctx.render('pages/profile', {
				profile: profileService.sanitizeUser(user),
				ui,
				accent,
				isOwner,
				contribs,
				pinned,
				githubStats,
				blogs,
				wakatime,
				likeCount,
				likedByMe,
			});
		},

		async notFound(_ctx) {
			return _ctx.render('pages/404', {});
		},

		async dashboardRedirect(ctx) {
			return new Response(null, { status: 302, headers: { Location: '/dashboard/ui-editor' } });
		},

		async dashboardUIEditor(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return new Response(null, { status: 302, headers: { Location: '/' } });
			const user = await profileService.getUserById(auth.user.id);
			
			if (!user) return new Response(null, { status: 302, headers: { Location: '/' } });
			const uiConfig = user.ui_config || { ui_mode: 'stack', theme: '#00ff80', layout: [] };
			return ctx.render('pages/dashboard/ui-editor', {
				user: profileService.sanitizeUser(user),
				uiConfig: JSON.stringify(uiConfig, null, 2),
			});
		},

		async dashboardIntegrations(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return new Response(null, { status: 302, headers: { Location: '/' } });
			const user = await profileService.getUserById(auth.user.id);
			if (!user) return new Response(null, { status: 302, headers: { Location: '/' } });
			return ctx.render('pages/dashboard/integrations', { user: profileService.sanitizeUser(user) });
		},

		async dashboardAccount(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return new Response(null, { status: 302, headers: { Location: '/' } });
			const user = await profileService.getUserById(auth.user.id);
			if (!user) return new Response(null, { status: 302, headers: { Location: '/' } });
			return ctx.render('pages/dashboard/account', { user: profileService.sanitizeUser(user) });
		},
	};
});
