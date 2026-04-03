export async function fetchWakatimeStats(apiKey: string) {
	const encoded = btoa(apiKey);
	const res = await fetch('https://wakatime.com/api/v1/users/current/stats/last_7_days', {
		headers: { Authorization: `Basic ${encoded}`, 'User-Agent': 'DevUsagi/1.0' },
	});
	if (!res.ok) throw new Error('WakaTime API error');
	const data = await res.json() as any;
	return {
		total_seconds: data.data.total_seconds,
		human_readable_total: data.data.human_readable_total,
		daily_average: data.data.human_readable_daily_average,
		languages: (data.data.languages as any[] || []).slice(0, 5).map((l: any) => ({
			name: l.name,
			percent: l.percent,
			text: l.text,
		})),
	};
}
