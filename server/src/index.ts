import express, { type Application, type Request, type Response } from 'express';
import { logger } from './middlewares/logger';
import folderRoutes from './routes/folderRoutes';
import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();
// Supabase url und key erstellen und exportieren
export const getSupabase = () => {
	const url = process.env.SUPABASE_URL;
	const key = process.env.SUPABASE_PUBLISHABLE_KEY;
	const secretKey = process.env.SUPABASE_SERVICE_KEY;
	if (!url || !key) {
		throw new Error(
			'Supabase URL oder Key fehlen in der .env Datei!!!!!!! (enviroment variables are wrong/missing)'
		);
	}
	return createClient(url, secretKey as string);
};

const app: Application = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req: Request, res: Response) => {
	res.send('API is up and running! 🚀');
});

app.listen(PORT, () => {
	console.log(`Server is listening on port ${PORT}`);
});

app.use('/api', folderRoutes);

app.use(logger);
