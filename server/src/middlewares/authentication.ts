import { type Request, type Response, type NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import * as dotenv from 'dotenv';
dotenv.config();

const JWT_SECRET = process.env.PRIVATE_JWT_SECRET || 'dein_geheimnis';

// 1. Definiere, wie deine User-Daten im Token aussehen
interface UserPayload {
	userId: string;
	email: string;
}

// extend the Request with user
interface AuthenticatedRequest extends Request {
	user?: UserPayload;
}

const authorizeMe = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
	const token = req.cookies.token;

	if (!token) {
		return res.status(401).json({ message: 'not authorized pls login' });
	}

	try {
		// verify jwt
		const decoded = jwt.verify(token, JWT_SECRET) as UserPayload;

		req.user = decoded;
		// send to controller
		next();
	} catch (error) {
		return res.status(403).json({ message: 'Sitzung abgelaufen.' + error });
	}
};

export default authorizeMe;
/* old thing just to save
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { IJWTData } from '../interfaces/interface';
import * as dotenv from 'dotenv';
import { throwError } from './errorHandler.js';
import { supabase } from '..';

dotenv.config();

export default async function authorizeMe(req: Request, res: Response, next: NextFunction) {
	try {
		if (req.method === 'OPTIONS') {
			return next();
		}
		//check header
		const authHeader = req.headers.authorization;

		if (!authHeader || authHeader === null || authHeader === '' || authHeader === 'null') {
			return throwError('authenticationMiddleware', 'No token provided ', 401, res);
		}

		// split header (split token from name)
		const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
		// console.log('Authorization Header:', authHeader);
		// console.log('Extracted Token:', token);
		if (!token) {
			return throwError('authenticationMiddleware', 'No token provided ', 401, res);
		}

		// verify token with .env
		console.log(process.env.PRIVATE_JWT_SECRET as string);
		const jwtData = jwt.verify(token, process.env.PRIVATE_JWT_SECRET as string);
		console.log('Decoded JWT Data:', jwtData);
		const email = (jwtData as IJWTData).email;

		// check if decoded has correct email
		const emailDB: string | undefined = (
			await supabase.from('users').select('email').eq('email', email).single()
		).data?.email;
		// check email
		if (!emailDB || emailDB === null || emailDB === undefined || emailDB === 'null') {
			return throwError('authenticationMiddleware', 'Invalid token: No email ', 403, res);
		}

		next();
	} catch (error) {
		return throwError('authenticationMiddleware', 'Invalid token ' + error, 403, res);
	}
}
*/
