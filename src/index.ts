import { defineBootstrap } from 'gaman';
import { Cors } from '@gaman/cors';
import AuthRouter from './modules/auth/AuthRouter';
import ProfileRouter from './modules/profile/ProfileRouter';
import LayoutRouter from './modules/layout/LayoutRouter';
import GithubRouter from './modules/github/GithubRouter';
import IntegrationsRouter from './modules/integrations/IntegrationsRouter';
import LikeRouter from './modules/like/LikeRouter';
import { Edge } from './lib/edge';
import AppRouter from './modules/app/AppRouter';
import { StaticServe } from '@gaman/static';

defineBootstrap(async (app) => {
	app.mount(
		StaticServe({
			publicPath: 'public',
		}),
	);
	app.mount(Edge());
	app.mount(Cors());
	app.mount(AppRouter);
	app.mount(AuthRouter);
	app.mount(ProfileRouter);
	app.mount(LayoutRouter);
	app.mount(GithubRouter);
	app.mount(IntegrationsRouter);
	app.mount(LikeRouter);
	
	app.mountServer({ http: 3431 });
});

