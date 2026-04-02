import { authedQuery } from './helpers';

export const getCurrentUser = authedQuery({
	args: {},
	handler: async (ctx) => {
		return {
			id: ctx.viewer.user._id,
			primaryEmail: ctx.viewer.user.primaryEmail,
			displayName: ctx.viewer.user.displayName,
			avatarUrl: ctx.viewer.user.avatarUrl,
			status: ctx.viewer.user.status,
			createdAtMs: ctx.viewer.user.createdAtMs,
			updatedAtMs: ctx.viewer.user.updatedAtMs
		};
	}
});
