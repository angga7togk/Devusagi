import { composeRouter } from 'gaman/compose';
import LayoutController from './controllers/LayoutController';
import { LayoutService } from './services/LayoutService';

export default composeRouter((r) => {
	r.mountService({ layoutService: LayoutService() });
	r.get('/api/me/layout', [LayoutController, 'getLayout']);
	r.put('/api/me/profile-config', [LayoutController, 'updateProfileConfig']);
	r.put('/api/me/layout', [LayoutController, 'updateFullLayout']);
	r.post('/api/me/layout/blocks', [LayoutController, 'addBlock']);
	r.patch('/api/me/layout/blocks/:blockId', [LayoutController, 'updateBlock']);
	r.delete('/api/me/layout/blocks/:blockId', [LayoutController, 'deleteBlock']);
	r.put('/api/me/integrations', [LayoutController, 'updateIntegrations']);
	r.put('/api/me/ui-config', [LayoutController, 'updateUIConfig']);
	r.post('/api/links/:blockId/click', [LayoutController, 'clickLink']);
});
