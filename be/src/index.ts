import { defineBootstrap } from 'gaman';
import { Cors } from '@gaman/cors';
import AuthRouter from './modules/auth/AuthRouter';
import ProfileRouter from './modules/profile/ProfileRouter';
import LayoutRouter from './modules/layout/LayoutRouter';
import GithubRouter from './modules/github/GithubRouter';
import IntegrationsRouter from './modules/integrations/IntegrationsRouter';

defineBootstrap(async (app) => {
	app.mount(Cors());
	app.mount(AuthRouter);
	app.mount(ProfileRouter);
	app.mount(LayoutRouter);
	app.mount(GithubRouter);
	app.mount(IntegrationsRouter);

	app.mountServer({ http: 3431 });
});
