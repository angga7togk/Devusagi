export async function fetchDevtoArticles(username: string) {
	const res = await fetch(`https://dev.to/api/articles?username=${encodeURIComponent(username)}&per_page=5`, {
		headers: { 'User-Agent': 'DevUsagi/1.0' },
	});
	if (!res.ok) return [];
	const articles = await res.json() as any[];
	return articles.map((a: any) => ({
		id: String(a.id),
		title: a.title,
		url: a.url,
		tags: a.tag_list as string[],
		published_at: a.published_at,
		reading_time_minutes: a.reading_time_minutes,
		reactions: a.public_reactions_count,
		source: 'devto' as const,
	}));
}

export async function fetchHashnodeArticles(username: string) {
	const res = await fetch('https://gql.hashnode.com/', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', 'User-Agent': 'DevUsagi/1.0' },
		body: JSON.stringify({
			query: `query($username: String!) {
				user(username: $username) {
					publications(first: 1) {
						edges { node { posts(first: 5) { edges { node {
							title url publishedAt readTimeInMinutes
							tags { name }
						}}}}}
					}
				}
			}`,
			variables: { username },
		}),
	});
	if (!res.ok) return [];
	const data = await res.json() as any;
	const pub = data?.data?.user?.publications?.edges?.[0]?.node;
	if (!pub) return [];
	return pub.posts.edges.map((e: any) => ({
		title: e.node.title,
		url: e.node.url,
		tags: (e.node.tags || []).map((t: any) => t.name),
		published_at: e.node.publishedAt,
		reading_time_minutes: e.node.readTimeInMinutes,
		source: 'hashnode' as const,
	}));
}
