import express, { type Application, type Request, type Response } from 'express';
import { logger } from './middlewares/logger';
import routes from './routes/routes';
import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// create supabase client function
dotenv.config();
const getSupabase = () => {
	const url = process.env.SUPABASE_URL;
	const key = process.env.SUPABASE_PUBLISHABLE_KEY;
	const secretKey = process.env.SUPABASE_SERVICE_KEY;
	if (!url || !key || !secretKey) {
		throw new Error('enviroment variables are wrong/missing');
	}
	return createClient(url, secretKey as string);
};
// export so it can be used in other files
export const supabase = getSupabase();

const app: Application = express();
const PORT = process.env.SERVER_PORT;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req: Request, res: Response) => {
	res.send('API is up and running! 🚀');
});

app.listen(PORT, () => {
	console.log(`Server is listening on port ${PORT}`);
});

app.use('/api', routes);

app.use(logger);
