import { AppDataSource } from './data-source';

async function runMigrations() {
  console.log('Conectando a la base de datos...');

  try {
    await AppDataSource.initialize();
    console.log('Conexión establecida');

    const pendingMigrations = await AppDataSource.showMigrations();
    if (pendingMigrations) {
      console.log('Ejecutando migraciones pendientes...');
      await AppDataSource.runMigrations();
      console.log('Migraciones ejecutadas');
    } else {
      console.log('No hay migraciones pendientes');
    }

    await AppDataSource.destroy();
    console.log('Listo — iniciando aplicación');
    process.exit(0);
  } catch (error) {
    console.error('Error en migraciones:', error);
    process.exit(1);
  }
}

runMigrations();