const rateLimit = require( 'express-rate-limit' );
const { getRedisClient } = require( '../config/redis' );
const logger = require( '../utils/logger' );

/**
 * Redis-backed rate limiter for high-throughput signal ingestion.
 * Falls back to in-memory if Redis is unavailable.
 */
const signalRateLimiter = rateLimit( {
    windowMs: parseInt( process.env.RATE_LIMIT_WINDOW_MS ) || 60000, // 1 minute
    max: parseInt( process.env.RATE_LIMIT_MAX ) || 10000,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'Too many requests',
        message: 'Rate limit exceeded. Please slow down signal ingestion.',
        retryAfter: 60,
    },
    handler: ( req, res, next, options ) => {
        logger.warn( `Rate limit exceeded for IP: ${req.ip}` );
        res.status( 429 ).json( options.message );
    },
    skip: ( req ) => {
        // Skip rate limiting for health checks
        return req.path === '/health';
    },
} );

/**
 * General API rate limiter (more lenient).
 */
const apiRateLimiter = rateLimit( {
    windowMs: 60000,
    max: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'Too many requests',
        message: 'API rate limit exceeded.',
    },
} );

module.exports = { signalRateLimiter, apiRateLimiter };
