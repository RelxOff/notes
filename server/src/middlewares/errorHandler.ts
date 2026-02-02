import type { Response } from 'express';

export const throwError = (
	origin: string,
	errorMessage: string,
	statusCode: number,
	res: Response
) => {
	const status = statusCode || 500;
	console.error(`[${origin}]:`, errorMessage);

	return res.status(status).json({ error: errorMessage });
};
