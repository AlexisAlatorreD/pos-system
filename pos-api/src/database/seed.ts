import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../users/entities/user.entity';
import * as dotenv from 'dotenv';
dotenv.config();

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [User],
  synchronize: false,
});

async function seed() {
  await AppDataSource.initialize();

  const userRepo = AppDataSource.getRepository(User);
  const exists = await userRepo.findOne({ where: { email: 'admin@pos.dev' } });

  if (!exists) {
    const admin = userRepo.create({
      name: 'Administrador',
      email: 'admin@pos.dev',
      password: await bcrypt.hash('Admin1234!', 10),
      role: UserRole.ADMIN,
      isActive: true,
    });
    await userRepo.save(admin);
    console.log('Admin creado: admin@pos.dev / Admin1234!');
  } else {
    console.log('Admin ya existe');
  }

  await AppDataSource.destroy();
}

seed().catch(console.error);