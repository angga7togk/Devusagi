import { composeController } from 'gaman/compose';
import { requireAuth } from '../../../lib/auth';
import type { LayoutService } from '../services/LayoutService';
import type { ProfileConfig, LayoutBlock } from '../../../db/schema';

export type Deps = { layoutService: LayoutService };

export default composeController(({ layoutService }: Deps) => {
	return {
		async getLayout(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const layout = await layoutService.getLayout(auth.user.id);
			return ctx.send(layout).ok();
		},

		async updateProfileConfig(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const body = await ctx.json<Partial<ProfileConfig>>();
			// banner is premium-only
			if (body.banner !== undefined && body.banner !== null && !auth.user.is_premium) {
				return ctx.send({ message: 'Banner requires premium', upgrade: true }).forbidden();
			}
			const updated = await layoutService.updateProfileConfig(auth.user.id, body);
			return ctx.send(updated).ok();
		},

		async updateFullLayout(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const body = await ctx.json<{ layout: LayoutBlock[] }>();
			if (!Array.isArray(body.layout)) return ctx.send({ message: 'layout must be an array' }).badRequest();
			const updated = await layoutService.updateFullLayout(auth.user.id, body.layout);
			return ctx.send(updated).ok();
		},
		async updateUIConfig(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const body = await ctx.json<any>();
			const updated = await layoutService.updateUIConfig(auth.user.id, body);
			return ctx.send(updated).ok();
		},

		async addBlock(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const body = await ctx.json<Omit<LayoutBlock, 'id'>>();
			if (!body.type) return ctx.send({ message: 'block type required' }).badRequest();
			const layout = await layoutService.addBlock(auth.user.id, body);
			return ctx.send(layout).created();
		},

		async updateBlock(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const blockId = ctx.param('blockId');
			const body = await ctx.json<Partial<LayoutBlock>>();
			const layout = await layoutService.updateBlock(auth.user.id, blockId, body);
			return ctx.send(layout).ok();
		},

		async deleteBlock(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const blockId = ctx.param('blockId');
			const layout = await layoutService.deleteBlock(auth.user.id, blockId);
			return ctx.send(layout).ok();
		},

		async updateIntegrations(ctx) {
			const auth = await requireAuth(ctx);
			if ('error' in auth) return auth.error;
			const body = await ctx.json<{ wakatime_api_key?: string; devto_username?: string; hashnode_username?: string }>();
			await layoutService.updateIntegrations(auth.user.id, body);
			return ctx.send({ ok: true }).ok();
		},

		async clickLink(ctx) {
			const blockId = ctx.param('blockId');
			const { db } = await import('../../../db');
			const all = await db.query.users.findMany({ columns: { id: true, layout_config: true } });
			const owner = all.find((u) => u.layout_config.some((b) => b.id === blockId));
			if (!owner) return ctx.send({ ok: true }).ok();
			await layoutService.recordLinkClick(owner.id, blockId);
			return ctx.send({ ok: true }).ok();
		},
	};
});
