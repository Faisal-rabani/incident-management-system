const mongoose = require( 'mongoose' );
const { sequelize } = require( '../config/database' );
const { getRedisClient } = require( '../config/redis' );
const { getChannel } = require( '../config/rabbitmq' );
const { getConnectedClients } = require( '../services/websocketService' );
const logger = require( '../utils/logger' );

async function healthCheck( req, res ) {
    const checks = {};
    let overallStatus = 'healthy';

    // MongoDB
    try {
        const state = mongoose.connection.readyState;
        checks.mongodb = state === 1 ? 'healthy' : 'unhealthy';
    } catch {
        checks.mongodb = 'unhealthy';
    }

    // MySQL
    try {
        await sequelize.authenticate();
        checks.mysql = 'healthy';
    } catch {
        checks.mysql = 'unhealthy';
    }

    // Redis
    try {
        const redis = getRedisClient();
        await redis.ping();
        checks.redis = 'healthy';
    } catch {
        checks.redis = 'unhealthy';
    }

    // RabbitMQ
    try {
        const channel = getChannel();
        checks.rabbitmq = channel ? 'healthy' : 'unhealthy';
    } catch {
        checks.rabbitmq = 'unhealthy';
    }

    // Determine overall status
    const unhealthy = Object.values( checks ).filter( ( s ) => s === 'unhealthy' );
    if ( unhealthy.length > 0 ) overallStatus = 'degraded';
    if ( unhealthy.length === Object.keys( checks ).length ) overallStatus = 'unhealthy';

    const statusCode = overallStatus === 'unhealthy' ? 503 : 200;

    res.status( statusCode ).json( {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        uptime: Math.floor( process.uptime() ),
        services: checks,
        websocket_clients: getConnectedClients(),
        memory: {
            used: Math.round( process.memoryUsage().heapUsed / 1024 / 1024 ) + 'MB',
            total: Math.round( process.memoryUsage().heapTotal / 1024 / 1024 ) + 'MB',
        },
    } );
}

module.exports = { healthCheck };
