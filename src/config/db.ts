import mongoose from 'mongoose';
import { env } from './env';

/**
 * Establishes connection to MongoDB.
 * Uses connection pooling suitable for production workloads.
 */
export const connectDb = async (): Promise<typeof mongoose> => {
  try {
    const connection = await mongoose.connect(env.mongodbUri, {
      // Connection pool size - adjust based on expected concurrency
      maxPoolSize: 10,
      minPoolSize: 2,
      
      // Timeouts
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    
    console.log(`MongoDB connected: ${connection.connection.host}`);
    return connection;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
};

/**
 * Gracefully closes the MongoDB connection.
 * Call this during application shutdown.
 */
export const disconnectDb = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  } catch (error) {
    console.error('MongoDB disconnection error:', error);
    throw error;
  }
};

/**
 * Event listeners for connection state changes.
 * Useful for monitoring and logging.
 */
mongoose.connection.on('connected', () => {
  console.log('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected from MongoDB');
});

// Handle process termination gracefully
process.on('SIGINT', async () => {
  await disconnectDb();
  process.exit(0);
});
