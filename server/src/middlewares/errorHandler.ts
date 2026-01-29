interface ErrorWithMessage {
	message: string;
}

export const throwError = async (origin: string, error: unknown, statusCode: number) => {
	console.error(origin, error);

	if (error instanceof ApiError) {
		throw error;
	}

	if (error instanceof Error) {
		throw new ApiError(statusCode, error.message);
	}

	if (typeof error === 'string') {
		throw new ApiError(statusCode, error);
	}

	if (typeof error === 'object' && error !== null && 'message' in error) {
		const errorWithMsg = error as ErrorWithMessage;
		throw new ApiError(statusCode, String(errorWithMsg.message));
	}

	throw new ApiError(statusCode, 'Ein unbekannter Fehler ist aufgetreten');
};

class ApiError extends Error {
	statusCode: number;

	constructor(statusCode: number, message: string) {
		super(message);
		this.statusCode = statusCode;
		this.name = 'ApiError';
	}
}
