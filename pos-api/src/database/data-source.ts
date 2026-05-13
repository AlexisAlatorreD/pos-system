import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host:     process.env.DB_HOST     || 'localhost',
  port:     Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USER     || 'pos_user',
  password: process.env.DB_PASSWORD || 'pos_pass_2024',
  database: process.env.DB_NAME     || 'pos_db',

  // En dev apunta a .ts, en prod a .js compilado
  entities: isProduction
    ? ['dist/**/*.entity.js']
    : ['src/**/*.entity.ts'],

  migrations: isProduction
    ? ['dist/database/migrations/*.js']
    : ['src/database/migrations/*.ts'],

  synchronize: false,
  logging: !isProduction,
});