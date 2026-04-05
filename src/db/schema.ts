import { pgTable, uuid, text, boolean, integer, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
	id: uuid('id').primaryKey().defaultRandom(),
	username: text('username').unique().notNull(),
	github_id: text('github_id').unique().notNull(),
	github_username: text('github_username').notNull(),
	github_access_token: text('github_access_token').notNull(),
	name: text('name').notNull(),
	email: text('email'),
	is_premium: boolean('is_premium').default(false).notNull(),
	premium_expires_at: timestamp('premium_expires_at'),
	// sensitive integration credentials (never returned to client)
	wakatime_api_key: text('wakatime_api_key'),
	devto_username: text('devto_username'),
	hashnode_username: text('hashnode_username'),
	npm_pins: jsonb('npm_pins').$type<string[]>().default([]).notNull(),
	// profile display config (non-sensitive)
	profile_config: jsonb('profile_config').$type<ProfileConfig>().default({
		name: '',
		bio: '',
		avatar: null,
		banner: null,
		frame: null,
		tags: [],
		theme: { primary: '#00ff80', mode: 'dark' },
	}).notNull(),
	// ordered block layout (legacy, merged into ui_config)
	layout_config: jsonb('layout_config').$type<LayoutBlock[]>().default([]).notNull(),
	// Unified UI configuration
	ui_config: jsonb('ui_config').$type<UIConfig>().default({
		ui_mode: 'stack',
		theme: '#00ff80',
		layout: []
	}).notNull(),
	profile_views: integer('profile_views').default(0).notNull(),
	created_at: timestamp('created_at').defaultNow().notNull(),
	updated_at: timestamp('updated_at').defaultNow().notNull(),
});

export const sessions = pgTable('sessions', {
	id: uuid('id').primaryKey().defaultRandom(),
	user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
	token: text('token').unique().notNull(),
	expires_at: timestamp('expires_at').notNull(),
	created_at: timestamp('created_at').defaultNow().notNull(),
});

export const link_clicks = pgTable('link_clicks', {
	id: uuid('id').primaryKey().defaultRandom(),
	user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
	block_id: text('block_id').notNull(),
	clicked_at: timestamp('clicked_at').defaultNow().notNull(),
});

// Profile likes — requires login to like
export const profile_likes = pgTable('profile_likes', {
	id: uuid('id').primaryKey().defaultRandom(),
	profile_user_id: uuid('profile_user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
	liker_user_id: uuid('liker_user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
	created_at: timestamp('created_at').defaultNow().notNull(),
});

// Organisations — same namespace as users (@orgname)
export const organisations = pgTable('organisations', {
	id: uuid('id').primaryKey().defaultRandom(),
	username: text('username').unique().notNull(),
	display_name: text('display_name').notNull(),
	description: text('description'),
	avatar: text('avatar'),
	banner: text('banner'),
	website: text('website'),
	owner_id: uuid('owner_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
	// list of member user_ids with roles
	members: jsonb('members').$type<OrgMember[]>().default([]).notNull(),
	// pinned github repos + npm packages
	github_repos: jsonb('github_repos').$type<string[]>().default([]).notNull(),
	npm_pins: jsonb('npm_pins').$type<string[]>().default([]).notNull(),
	ui_config: jsonb('ui_config').$type<UIConfig>().default({
		ui_mode: 'stack',
		theme: '#00ff80',
		layout: []
	}).notNull(),
	profile_views: integer('profile_views').default(0).notNull(),
	created_at: timestamp('created_at').defaultNow().notNull(),
	updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
	sessions: many(sessions),
	link_clicks: many(link_clicks),
	likes_received: many(profile_likes, { relationName: 'profile_owner' }),
	likes_given: many(profile_likes, { relationName: 'liker' }),
	owned_orgs: many(organisations),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
	user: one(users, { fields: [sessions.user_id], references: [users.id] }),
}));

export const linkClicksRelations = relations(link_clicks, ({ one }) => ({
	user: one(users, { fields: [link_clicks.user_id], references: [users.id] }),
}));

export const profileLikesRelations = relations(profile_likes, ({ one }) => ({
	profile_owner: one(users, { fields: [profile_likes.profile_user_id], references: [users.id], relationName: 'profile_owner' }),
	liker: one(users, { fields: [profile_likes.liker_user_id], references: [users.id], relationName: 'liker' }),
}));

export const organisationsRelations = relations(organisations, ({ one }) => ({
	owner: one(users, { fields: [organisations.owner_id], references: [users.id] }),
}));

// TypeScript types for JSON columns
export type ProfileConfig = {
	name: string;
	bio: string;
	avatar: string | null;
	banner: string | null;
	frame: string | null; // frame image URL or preset id
	tags: string[];
	theme: { primary: string; mode: 'dark' | 'light' };
};

export type OrgMember = {
	user_id: string;
	role: 'admin' | 'member';
	joined_at: string;
};

export type LayoutBlock =
	| { id: string; type: 'github_stats' }
	| { id: string; type: 'github_contribs' }
	| { id: string; type: 'github_pinned' }
	| { id: string; type: 'wakatime' }
	| { id: string; type: 'tech_stack'; items: { name: string; icon: string }[] }
	| { id: string; type: 'link'; title: string; url: string; icon: string }
	| { id: string; type: 'blog'; source: 'devto' | 'hashnode' | 'both' }
	| { id: string; type: 'spotify'; track_id: string }
	| { id: string; type: 'text'; content: string }
	| { id: string; type: 'npm_package'; package_name: string };

export type GridBlock = {
	id: string;
	type: string;
	cols: number; // 1-4
	data: any;
};

export type UIConfig = {
	theme: string;
	ui_mode: 'stack' | 'tabs';
	layout?: GridBlock[];
	tabs?: {
		name: string;
		icon: string;
		layout: GridBlock[];
	}[];
	active_tab?: string;
};
