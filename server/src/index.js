// Entry point: connect to MongoDB, then start listening.
import mongoose from 'mongoose';
import { config } from './config.js';
import { createApp } from './app.js';

try {
  await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 5000 });
} catch (err) {
  // The address can hold a password, so it is not printed.
  console.error(`Could not connect to MongoDB: ${err.message}`);
  console.error('Is MongoDB running? See README: "Run MongoDB".');
  process.exit(1);
}

const server = createApp({ clientOrigin: config.clientOrigin }).listen(config.port, () => {
  console.log(`AppTrack API on http://localhost:${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  });
}
