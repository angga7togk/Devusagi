/**
 * ==========================================================================
 * Gaman Routes
 * ==========================================================================
 */

import { composeRouter } from 'gaman/compose';
import AppController from './controllers/AppController';
import { AppService } from './services/AppService';
import { ProfileService } from '../profile/services/ProfileService';
import { GithubService } from '../github/services/GithubService';
import { LikeService } from '../like/services/LikeService';

export default composeRouter((r) => {
	/**
	 * Inject Services to Controllers
	 */
	r.mountService({
		appService: AppService(),
		profileService: ProfileService(),
		githubService: GithubService(),
		likeService: LikeService(),
	});

	r.get('/', [AppController, 'home']);
	r.get('/pricing', [AppController, 'pricing']);
	r.get('/onboarding', [AppController, 'onboarding']);
	r.get('/:username', [AppController, 'profile']);
	r.get('/404', [AppController, 'notFound']);
	r.get('/dashboard', [AppController, 'dashboardRedirect']);
	r.get('/dashboard/ui-editor', [AppController, 'dashboardUIEditor']);
	r.get('/dashboard/integrations', [AppController, 'dashboardIntegrations']);
	r.get('/dashboard/account', [AppController, 'dashboardAccount']);
});
