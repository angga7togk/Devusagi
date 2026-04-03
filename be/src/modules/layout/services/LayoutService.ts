import { composeService } from 'gaman/compose';
import type { RT } from 'gaman/types';
import { db } from '../../../db';
import { users, link_clicks } from '../../../db/schema';
import type { ProfileConfig, LayoutBlock } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export const LayoutService = composeService(() => {
	async function getLayout(userId: string) {
		const user = await db.query.users.findFirst({
			where: (u, { eq }) => eq(u.id, userId),
			columns: { 
				id: true,
				profile_config: true, 
				layout_config: true, 
				ui_config: true, 
				devto_username: true, 
				hashnode_username: true, 
				wakatime_api_key: true,
				github_username: true,
				name: true
			},
		});
		if (!user) throw new Error('User not found');

		// AUTO-MIGRATION: If ui_config is null, generate from legacy
		let uiConfig = user.ui_config;
		if (!uiConfig) {
			const pc = (user.profile_config || {}) as any;
			const lc = (user.layout_config || []) as any[];

			uiConfig = {
				ui_mode: 'stack',
				theme: pc.theme?.primary || '#00ff80',
				layout: [
					// 1. Restore Profile Header as a Block
					{
						id: 'migrated-header',
						type: 'profile_header',
						cols: 4,
						data: {
							name: pc.name || user.github_username,
							bio: pc.bio || '',
							avatar_url: pc.avatar,
							tags: pc.tags || []
						}
					},
					// 2. Map existing blocks
					...lc.map((block, idx) => {
						const { id, type, ...data } = block;
						return {
							id: id || `migrated-${idx}`,
							type: type,
							cols: type === 'github_stats' || type === 'github_contribs' ? 2 : 4,
							data: data
						};
					})
				]
			};

			// PERSIST: Save the migrated config so it's available in the editor
			await db.update(users)
				.set({ ui_config: uiConfig, updated_at: new Date() })
				.where(eq(users.id, userId));
		}

		return {
			profile_config: user.profile_config,
			layout_config: user.layout_config,
			ui_config: uiConfig,
			integrations: {
				wakatime: !!user.wakatime_api_key,
				devto: user.devto_username || null,
				hashnode: user.hashnode_username || null,
			},
		};
	}

	async function updateProfileConfig(userId: string, config: Partial<ProfileConfig>) {
		const user = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, userId) });
		if (!user) throw new Error('User not found');
		const merged: ProfileConfig = {
			...user.profile_config,
			...config,
			theme: { ...user.profile_config.theme, ...(config.theme || {}) },
		};
		const [updated] = await db
			.update(users)
			.set({ profile_config: merged, updated_at: new Date() })
			.where(eq(users.id, userId))
			.returning({ profile_config: users.profile_config });
		if (!updated) throw new Error('Update failed');
		return updated.profile_config;
	}

	async function updateFullLayout(userId: string, blocks: LayoutBlock[]) {
		const [updated] = await db
			.update(users)
			.set({ layout_config: blocks, updated_at: new Date() })
			.where(eq(users.id, userId))
			.returning({ layout_config: users.layout_config });
		if (!updated) throw new Error('Update failed');
		return updated.layout_config;
	}

	async function addBlock(userId: string, block: Omit<LayoutBlock, 'id'>) {
		const user = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, userId) });
		if (!user) throw new Error('User not found');
		const newBlock = { ...block, id: crypto.randomUUID() } as LayoutBlock;
		const layout = [...user.layout_config, newBlock];
		await db.update(users).set({ layout_config: layout, updated_at: new Date() }).where(eq(users.id, userId));
		return layout;
	}

	async function updateBlock(userId: string, blockId: string, props: Partial<LayoutBlock>) {
		const user = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, userId) });
		if (!user) throw new Error('User not found');
		const layout = user.layout_config.map((b) =>
			b.id === blockId ? ({ ...b, ...props, id: blockId } as LayoutBlock) : b
		);
		await db.update(users).set({ layout_config: layout, updated_at: new Date() }).where(eq(users.id, userId));
		return layout;
	}

	async function deleteBlock(userId: string, blockId: string) {
		const user = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, userId) });
		if (!user) throw new Error('User not found');
		const layout = user.layout_config.filter((b) => b.id !== blockId);
		await db.update(users).set({ layout_config: layout, updated_at: new Date() }).where(eq(users.id, userId));
		return layout;
	}

	async function updateIntegrations(userId: string, data: { wakatime_api_key?: string; devto_username?: string; hashnode_username?: string }) {
		const [updated] = await db
			.update(users)
			.set({ ...data, updated_at: new Date() })
			.where(eq(users.id, userId))
			.returning();
		return updated;
	}

	async function updateUIConfig(userId: string, config: any) {
		const [updated] = await db
			.update(users)
			.set({ ui_config: config, updated_at: new Date() })
			.where(eq(users.id, userId))
			.returning({ ui_config: users.ui_config });
		if (!updated) throw new Error('Update failed');
		return updated.ui_config;
	}

	async function recordLinkClick(userId: string, blockId: string) {
		await db.insert(link_clicks).values({ user_id: userId, block_id: blockId });
	}

	return {
		getLayout,
		updateProfileConfig,
		updateFullLayout,
		addBlock,
		updateBlock,
		deleteBlock,
		updateIntegrations,
		updateUIConfig,
		recordLinkClick,
	};
});

export type LayoutService = RT<typeof LayoutService>;
