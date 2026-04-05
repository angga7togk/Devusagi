import { composeService } from 'gaman/compose';
import type { RT } from 'gaman/types';

export const GithubService = composeService(() => {
	async function graphql<T>(query: string, variables: Record<string, any>, token: string): Promise<T> {
		const res = await fetch('https://api.github.com/graphql', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${token}`,
				'Content-Type': 'application/json',
				'User-Agent': 'DevUsagi/1.0',
			},
			body: JSON.stringify({ query, variables }),
		});
		const json = await res.json() as any;
		if (json.errors?.length) throw new Error(json.errors[0].message);
		return json.data;
	}

	async function getContributions(githubUsername: string, token: string) {
		const from = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();
		const to = new Date().toISOString();
		const data = await graphql<any>(`
			query($login: String!, $from: DateTime!, $to: DateTime!) {
				user(login: $login) {
					contributionsCollection(from: $from, to: $to) {
						contributionCalendar {
							totalContributions
							weeks {
								contributionDays {
									date
									contributionCount
								}
							}
						}
					}
				}
			}
		`, { login: githubUsername, from, to }, token);
		return data.user.contributionsCollection.contributionCalendar;
	}

	async function getPinnedRepos(githubUsername: string, token: string) {
		const data = await graphql<any>(`
			query($login: String!) {
				user(login: $login) {
					pinnedItems(first: 6, types: REPOSITORY) {
						nodes {
							... on Repository {
								name
								description
								url
								stargazerCount
								forkCount
								primaryLanguage { name color }
							}
						}
					}
				}
			}
		`, { login: githubUsername }, token);
		return data.user.pinnedItems.nodes;
	}

	async function getUserStats(githubUsername: string, token: string) {
		const data = await graphql<any>(`
			query($login: String!) {
				user(login: $login) {
					repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
						totalCount
						nodes { stargazerCount }
					}
					followers { totalCount }
					following { totalCount }
				}
			}
		`, { login: githubUsername }, token);
		const repos = data.user.repositories;
		const totalStars = repos.nodes.reduce((sum: number, r: any) => sum + r.stargazerCount, 0);
		return {
			totalRepos: repos.totalCount,
			totalStars,
			followers: data.user.followers.totalCount,
			following: data.user.following.totalCount,
		};
	}

	return { getContributions, getPinnedRepos, getUserStats };
});

export type GithubService = RT<typeof GithubService>;
