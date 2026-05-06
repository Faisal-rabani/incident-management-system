const Redis = require( 'ioredis' );
const logger = require( '../utils/logger' );

let redisClient = null;

function getRedisClient() {
    if ( redisClient ) return redisClient;

    redisClient = new Redis( {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt( process.env.REDIS_PORT ) || 6379,
        retryStrategy( times ) {
            const delay = Math.min( times * 200, 5000 );
            logger.warn( `Redis retry attempt ${times}, waiting ${delay}ms` );
            return delay;
        },
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: false,
    } );

    redisClient.on( 'connect', () => logger.info( 'Redis connected' ) );
    redisClient.on( 'error', ( err ) => logger.error( `Redis error: ${err.message}` ) );
    redisClient.on( 'reconnecting', () => logger.warn( 'Redis reconnecting...' ) );

    return redisClient;
}

module.exports = { getRedisClient };
