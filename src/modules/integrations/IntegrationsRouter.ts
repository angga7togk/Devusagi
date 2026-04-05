import { composeRouter } from 'gaman/compose';
import IntegrationsController from './controllers/IntegrationsController';

export default composeRouter((r) => {
	r.get('/api/users/:username/wakatime', [IntegrationsController, 'getWakatime']);
	r.get('/api/users/:username/blogs', [IntegrationsController, 'getBlogs']);
});
