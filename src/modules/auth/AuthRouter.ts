import { composeRouter } from 'gaman/compose';
import AuthController from './controllers/AuthController';
import { AuthService } from './services/AuthService';

export default composeRouter((r) => {
	r.mountService({ authService: AuthService() });
	r.get('/auth/github', [AuthController, 'redirectToGithub']);
	r.get('/auth/github/callback', [AuthController, 'handleCallback']);
	r.post('/auth/logout', [AuthController, 'logout']);
});
