import 'reflect-metadata';
import { Server } from 'http';
import { app } from './app';
import { connectDb, disconnectDb } from './config/db';
import { env } from './config/env';

let server: Server | undefined;
let isShuttingDown = false;

const shutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.log(`${signal} received; shutting down`);

  if (server) {
    await new Promise<void>((resolve, reject) => {
      server?.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await disconnectDb();
};

const start = async (): Promise<void> => {
  await connectDb();
  server = app.listen(env.port, () => {
    console.log(`CAZZ Email Service listening on port ${env.port}`);
  });
};

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    shutdown(signal)
      .then(() => process.exit(0))
      .catch((error) => {
        console.error('Graceful shutdown failed', error);
        process.exit(1);
      });
  });
}

start().catch((error) => {
  console.error('Service startup failed', error);
  process.exit(1);
});
