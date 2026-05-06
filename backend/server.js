require( 'dotenv' ).config();
const http = require( 'http' );
const express = require( 'express' );
const cors = require( 'cors' );
const helmet = require( 'helmet' );
const compression = require( 'compression' );
const morgan = require( 'morgan' );

const { connectMySQL, connectMongoDB, sequelize } = require( './config/database' );
const { getRedisClient } = require( './config/redis' );
const { connectRabbitMQ } = require( './config/rabbitmq' );
const { initWebSocket } = require( './services/websocketService' );
const { startThroughputMonitor } = require( './services/throughputMonitor' );
const { errorHandler, notFoundHandler } = require( './middlewares/errorHandler' );
const logger = require( './utils/logger' );

// Routes
const signalRoutes = require( './routes/signals' );
const incidentRoutes = require( './routes/incidents' );
const healthRoutes = require( './routes/health' );

const app = express();
const server = http.createServer( app );

// ─── Security & Middleware ────────────────────────────────────────────────────
app.use( helmet() );
app.use( compression() );
app.use(
    cors( {
        origin: process.env.CORS_ORIGIN || '*',
        methods: ['GET', 'POST', 'PATCH', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    } )
);
app.use( express.json( { limit: '10mb' } ) );
app.use( express.urlencoded( { extended: true } ) );
app.use(
    morgan( 'combined', {
        stream: { write: ( msg ) => logger.info( msg.trim() ) },
        skip: ( req ) => req.path === '/health',
    } )
);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use( '/health', healthRoutes );
app.use( '/signals', signalRoutes );
app.use( '/incidents', incidentRoutes );

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use( notFoundHandler );
app.use( errorHandler );

// ─── Bootstrap ───────────────────────────────────────────────────────────────
async function bootstrap() {
    try {
        logger.info( 'Starting IMS Backend...' );

        // Connect all data stores
        await connectMongoDB();
        await connectMySQL();

        // Sync MySQL schema (safe: alter existing tables)
        const { Incident, RCA } = require( './models' );
        await sequelize.sync( { alter: true } );
        logger.info( 'MySQL schema synced' );

        // Redis
        getRedisClient();

        // RabbitMQ
        await connectRabbitMQ();

        // WebSocket
        initWebSocket( server );

        // Throughput monitor
        startThroughputMonitor( 5000 );

        const PORT = parseInt( process.env.PORT ) || 3001;
        server.listen( PORT, () => {
            logger.info( `IMS Backend running on port ${PORT}` );
            logger.info( `WebSocket available on ws://localhost:${PORT}` );
            logger.info( `Health check: http://localhost:${PORT}/health` );
        } );

        // Graceful shutdown
        const shutdown = async ( signal ) => {
            logger.info( `${signal} received — shutting down gracefully` );
            server.close( async () => {
                try {
                    await sequelize.close();
                    logger.info( 'MySQL connection closed' );
                } catch { }
                process.exit( 0 );
            } );
            setTimeout( () => process.exit( 1 ), 15000 ); // Force exit after 15s
        };

        process.on( 'SIGTERM', () => shutdown( 'SIGTERM' ) );
        process.on( 'SIGINT', () => shutdown( 'SIGINT' ) );
        process.on( 'uncaughtException', ( err ) => {
            logger.error( `Uncaught exception: ${err.message}`, { stack: err.stack } );
        } );
        process.on( 'unhandledRejection', ( reason ) => {
            logger.error( `Unhandled rejection: ${reason}` );
        } );
    } catch ( err ) {
        logger.error( `Bootstrap failed: ${err.message}`, { stack: err.stack } );
        process.exit( 1 );
    }
}

bootstrap();

module.exports = { app, server };
