import express, { type Application, type Request, type Response } from 'express';
import userRoutes from './routes/userRoutes.js';

const app: Application = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req: Request, res: Response) => {
	res.send('API is up and running! 🚀');
});

app.listen(PORT, () => {
	console.log(`Server is listening on port ${PORT}`);
});

app.use('/api', userRoutes);
