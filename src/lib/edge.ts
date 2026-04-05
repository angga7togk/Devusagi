import { composeMiddleware } from 'gaman/compose';
import type { GamanResponseView } from 'gaman/types';
import { Edge as EdgeJS } from 'edge.js';
import { join } from 'node:path';
import * as utils from 'gaman/utils';

export const Edge = async () => {
	const edge = EdgeJS.create();
	edge.mount(join(process.cwd(), 'views'));

	return composeMiddleware(async (ctx, next) => {
		const res = await next(); // run all next handlers
		let view: GamanResponseView | undefined;
		if (utils.isGamanResponseBuilder(res)) {
			const resGamanBuilder = res.ok();
			if (utils.isResponseView(resGamanBuilder)) view = resGamanBuilder;
		} else if (utils.isResponseView(res)) {
			view = res;
		}
		if (!view) return res;
		const renderer = await edge.render(view.template, view.data);
		return ctx.send(renderer);
	});
};
