import { Client } from '@elastic/elasticsearch';
import { QdrantClient } from '@qdrant/js-client-rest';
import { createClient } from 'redis';
import { logger } from '@/utils/logger.js';

// Elasticsearch Client
export const elasticsearchClient = new Client({
  node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
  maxRetries: 5,
  requestTimeout: 60000,
  sniffOnStart: true,
});

// Qdrant Client
export const qdrantClient = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
});

// Redis Client
export const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

// Initialize database connections
export async function initializeDatabases(): Promise<void> {
  try {
    // Test Elasticsearch connection
    await elasticsearchClient.ping();
    logger.info('✅ Elasticsearch connection established');

    // Create emails index if it doesn't exist
    const emailsIndexExists = await elasticsearchClient.indices.exists({
      index: 'emails'
    });

    if (!emailsIndexExists) {
      await elasticsearchClient.indices.create({
        index: 'emails',
        body: {
          mappings: {
            properties: {
              id: { type: 'keyword' },
              messageId: { type: 'keyword' },
              accountId: { type: 'keyword' },
              folder: { type: 'keyword' },
              subject: { 
                type: 'text',
                analyzer: 'standard',
                fields: {
                  keyword: { type: 'keyword' }
                }
              },
              body: { 
                type: 'text',
                analyzer: 'standard'
              },
              from: { 
                type: 'text',
                fields: {
                  keyword: { type: 'keyword' }
                }
              },
              to: { type: 'keyword' },
              cc: { type: 'keyword' },
              bcc: { type: 'keyword' },
              date: { type: 'date' },
              aiCategory: { type: 'keyword' },
              confidence: { type: 'float' },
              indexedAt: { type: 'date' },
              processed: { type: 'boolean' },
              uid: { type: 'integer' },
              flags: { type: 'keyword' }
            }
          }
        }
      });
      logger.info('✅ Emails index created');
    }

    // Test Qdrant connection and create collection
    const collections = await qdrantClient.getCollections();
    const productContextExists = collections.collections.some(
      (collection) => collection.name === 'product_context'
    );

    if (!productContextExists) {
      await qdrantClient.createCollection('product_context', {
        vectors: {
          size: 768, // Gemini embedding dimension
          distance: 'Cosine',
        },
      });
      logger.info('✅ Product context collection created');
    }

    // Connect to Redis
    await redisClient.connect();
    logger.info('✅ Redis connection established');

  } catch (error) {
    logger.error('❌ Database initialization failed:', error);
    throw error;
  }
}

// Graceful shutdown
export async function closeDatabases(): Promise<void> {
  try {
    await elasticsearchClient.close();
    await qdrantClient.close();
    await redisClient.quit();
    logger.info('✅ Database connections closed');
  } catch (error) {
    logger.error('❌ Error closing database connections:', error);
  }
}