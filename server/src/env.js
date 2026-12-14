import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// server/.env har doim ustun: tashqi muhitdagi PORT kabi o'zgaruvchilar uni bosib ketmasin
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), override: true });
