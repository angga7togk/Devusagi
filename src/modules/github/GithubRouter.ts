import { composeRouter } from 'gaman/compose';
import GithubController from './controllers/GithubController';
import { GithubService } from './services/GithubService';

export default composeRouter((r) => {
	r.mountService({ githubService: GithubService() });
	r.get('/api/users/:username/github/contribs', [GithubController, 'getContribs']);
	r.get('/api/users/:username/github/pinned', [GithubController, 'getPinned']);
	r.get('/api/users/:username/github/stats', [GithubController, 'getStats']);
});
