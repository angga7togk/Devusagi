export const API_BASE = import.meta.env.API_URL || 'http://localhost:3431';

export async function serverFetch(path: string, sessionToken?: string, options: RequestInit = {}) {
	const headers: Record<string, string> = {
		...(options.headers as Record<string, string> || {}),
	};
	if (sessionToken) headers['Cookie'] = `session_token=${sessionToken}`;
	if (options.body && typeof options.body === 'string') {
		headers['Content-Type'] = 'application/json';
	}
	const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
	
	// Helper to prevent "Unexpected end of JSON input"
	const originalJson = res.json.bind(res);
	res.json = async () => {
		const text = await res.text();
		if (!text) return null;
		try {
			return JSON.parse(text);
		} catch (e) {
			console.error(`[api] failed to parse JSON from ${path}:`, text.slice(0, 100));
			throw e;
		}
	};
	
	return res;
}

export type ProfileConfig = {
	name: string;
	icon?: string | null;
	bio: string;
	avatar: string | null;
	banner: string | null;
	tags: string[];
	theme: { primary: string; mode: 'dark' | 'light' };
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
	| { id: string; type: 'text'; content: string };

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

export type User = {
	id: string;
	username: string;
	github_username: string;
	name: string;
	email: string | null;
	is_premium: boolean;
	devto_username: string | null;
	hashnode_username: string | null;
	profile_views: number;
	profile_config: ProfileConfig;
	layout_config: LayoutBlock[];
	ui_config: UIConfig;
};
