/**
 * Signal Worker — Consumes signals from RabbitMQ and processes them.
 * Handles debouncing, incident creation, and retry logic.
 */

require( 'dotenv' ).config( { path: require( 'path' ).join( __dirname, '../.env' ) } );

const { connectRabbitMQ, getChannel, QUEUE_NAME } = require( '../config/rabbitmq' );
const { connectMySQL, connectMongoDB } = require( '../config/database' );
const { getRedisClient } = require( '../config/redis' );
const { processSignal } = require( '../services/incidentService' );
const { incrementSignalCount, startThroughputMonitor } = require( '../services/throughputMonitor' );
const logger = require( '../utils/logger' );

// Stub websocket broadcast for worker context (no HTTP server)
const wsService = require( '../services/websocketService' );
if ( !wsService.broadcastIncidentUpdate._stubbed ) {
    const original = wsService.broadcastIncidentUpdate;
    wsService.broadcastIncidentUpdate = ( data ) => {
        // In worker context, log instead of broadcast
        logger.debug( `[Worker] Would broadcast: ${data.type}` );
    };
    wsService.broadcastIncidentUpdate._stubbed = true;
}

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

async function processMessage( msg, channel ) {
    if ( !msg ) return;

    let signal;
    try {
        signal = JSON.parse( msg.content.toString() );
    } catch ( err ) {
        logger.error( `Failed to parse signal message: ${err.message}` );
        channel.nack( msg, false, false ); // Dead letter
        return;
    }

    let attempt = 0;
    while ( attempt < MAX_RETRIES ) {
        try {
            await processSignal( signal );
            incrementSignalCount();
            channel.ack( msg );
            return;
        } catch ( err ) {
            attempt++;
            logger.warn( `Signal processing attempt ${attempt}/${MAX_RETRIES} failed: ${err.message}` );
            if ( attempt < MAX_RETRIES ) {
                await new Promise( ( r ) => setTimeout( r, RETRY_DELAY_MS * attempt ) );
            }
        }
    }

    // All retries exhausted — send to DLQ
    logger.error( `Signal processing failed after ${MAX_RETRIES} attempts, sending to DLQ` );
    channel.nack( msg, false, false );
}

async function startWorker() {
    logger.info( 'Starting Signal Worker...' );

    try {
        await Promise.all( [connectMySQL(), connectMongoDB()] );
        getRedisClient(); // Initialize Redis connection
        await connectRabbitMQ();

        const channel = getChannel();
        startThroughputMonitor( 5000 );

        logger.info( `Worker listening on queue: ${QUEUE_NAME}` );

        channel.consume( QUEUE_NAME, ( msg ) => processMessage( msg, channel ), {
            noAck: false,
        } );

        // Graceful shutdown
        process.on( 'SIGTERM', async () => {
            logger.info( 'Worker shutting down gracefully...' );
            channel.close();
            process.exit( 0 );
        } );

        process.on( 'SIGINT', async () => {
            logger.info( 'Worker interrupted, shutting down...' );
            channel.close();
            process.exit( 0 );
        } );
    } catch ( err ) {
        logger.error( `Worker startup failed: ${err.message}` );
        process.exit( 1 );
    }
}

startWorker();
