import { composeRouter } from 'gaman/compose';
import ProfileController from './controllers/ProfileController';
import { ProfileService } from './services/ProfileService';

export default composeRouter((r) => {
	r.mountService({ profileService: ProfileService() });
	r.get('/api/me', [ProfileController, 'getMe']);
	r.patch('/api/me/username', [ProfileController, 'updateUsername']);
	r.get('/api/users/:username', [ProfileController, 'getPublicProfile']);
});
