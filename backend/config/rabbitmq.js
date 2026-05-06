const amqp = require( 'amqplib' );
const logger = require( '../utils/logger' );

const QUEUE_NAME = 'signals';
const EXCHANGE_NAME = 'ims_exchange';
const DEAD_LETTER_QUEUE = 'signals_dlq';

let connection = null;
let channel = null;

async function connectRabbitMQ( retries = 15, delay = 3000 ) {
    const url = process.env.RABBITMQ_URL || 'amqp://ims_user:ims_password@localhost:5672';

    for ( let i = 0; i < retries; i++ ) {
        try {
            connection = await amqp.connect( url );
            channel = await connection.createChannel();

            // Dead letter exchange for failed messages
            await channel.assertExchange( 'dlx_exchange', 'direct', { durable: true } );
            await channel.assertQueue( DEAD_LETTER_QUEUE, { durable: true } );
            await channel.bindQueue( DEAD_LETTER_QUEUE, 'dlx_exchange', QUEUE_NAME );

            // Main exchange and queue with DLX
            await channel.assertExchange( EXCHANGE_NAME, 'direct', { durable: true } );
            await channel.assertQueue( QUEUE_NAME, {
                durable: true,
                arguments: {
                    'x-dead-letter-exchange': 'dlx_exchange',
                    'x-dead-letter-routing-key': QUEUE_NAME,
                    'x-message-ttl': 300000, // 5 min TTL
                },
            } );
            await channel.bindQueue( QUEUE_NAME, EXCHANGE_NAME, QUEUE_NAME );

            // Prefetch for backpressure control
            await channel.prefetch( 100 );

            connection.on( 'error', ( err ) => {
                logger.error( `RabbitMQ connection error: ${err.message}` );
                reconnect();
            } );
            connection.on( 'close', () => {
                logger.warn( 'RabbitMQ connection closed, reconnecting...' );
                reconnect();
            } );

            logger.info( 'RabbitMQ connected successfully' );
            return { connection, channel };
        } catch ( err ) {
            logger.warn( `RabbitMQ attempt ${i + 1}/${retries} failed: ${err.message}` );
            if ( i < retries - 1 ) await new Promise( ( r ) => setTimeout( r, delay ) );
        }
    }
    throw new Error( 'RabbitMQ connection failed after maximum retries' );
}

async function reconnect() {
    await new Promise( ( r ) => setTimeout( r, 5000 ) );
    try {
        await connectRabbitMQ();
    } catch ( err ) {
        logger.error( `RabbitMQ reconnect failed: ${err.message}` );
    }
}

function getChannel() {
    return channel;
}

async function publishSignal( signal ) {
    const ch = getChannel();
    if ( !ch ) throw new Error( 'RabbitMQ channel not available' );

    const content = Buffer.from( JSON.stringify( signal ) );
    return ch.publish( EXCHANGE_NAME, QUEUE_NAME, content, {
        persistent: true,
        contentType: 'application/json',
        timestamp: Date.now(),
    } );
}

module.exports = {
    connectRabbitMQ,
    getChannel,
    publishSignal,
    QUEUE_NAME,
    EXCHANGE_NAME,
};
