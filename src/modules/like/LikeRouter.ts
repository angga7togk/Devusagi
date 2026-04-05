import { composeRouter } from 'gaman/compose';
import LikeController from './controllers/LikeController';
import { LikeService } from './services/LikeService';

export default composeRouter((r) => {
	r.mountService({ likeService: LikeService() });
	r.post('/api/profiles/:username/like', [LikeController, 'likeProfile']);
	r.delete('/api/profiles/:username/like', [LikeController, 'unlikeProfile']);
	r.get('/api/profiles/:username/likes', [LikeController, 'getLikes']);
});
