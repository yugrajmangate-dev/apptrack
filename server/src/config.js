// Reads settings from the environment once, so the rest of the code never touches process.env.
import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 4000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/apptrack',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};
