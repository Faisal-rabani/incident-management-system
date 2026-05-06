const { body } = require( 'express-validator' );
const { validate } = require( '../middlewares/validate' );
const { publishSignal } = require( '../config/rabbitmq' );
const { incrementSignalCount } = require( '../services/throughputMonitor' );
const logger = require( '../utils/logger' );

// Validation rules
const signalValidation = [
    body( 'component_id' )
        .trim()
        .notEmpty()
        .withMessage( 'component_id is required' )
        .isLength( { max: 255 } )
        .withMessage( 'component_id too long' ),
    body( 'type' )
        .optional()
        .isIn( ['db', 'database', 'cache', 'redis', 'api', 'service', 'gateway', 'http', 'unknown'] )
        .withMessage( 'Invalid signal type' ),
    body( 'message' ).optional().isString().isLength( { max: 2000 } ),
    validate,
];

/**
 * POST /signals
 * Accepts a signal and pushes it to the queue.
 */
async function ingestSignal( req, res, next ) {
    try {
        const signal = {
            ...req.body,
            received_at: new Date().toISOString(),
            source_ip: req.ip,
        };

        await publishSignal( signal );
        incrementSignalCount();

        res.status( 202 ).json( {
            success: true,
            message: 'Signal accepted for processing',
            component_id: signal.component_id,
        } );
    } catch ( err ) {
        logger.error( `Signal ingestion error: ${err.message}` );
        next( err );
    }
}

/**
 * POST /signals/batch
 * Accepts up to 500 signals in one request.
 */
async function ingestBatchSignals( req, res, next ) {
    try {
        const { signals } = req.body;

        if ( !Array.isArray( signals ) || signals.length === 0 ) {
            return res.status( 400 ).json( { error: true, message: 'signals array is required' } );
        }

        if ( signals.length > 500 ) {
            return res.status( 400 ).json( { error: true, message: 'Max 500 signals per batch' } );
        }

        const results = await Promise.allSettled(
            signals.map( ( s ) =>
                publishSignal( {
                    ...s,
                    received_at: new Date().toISOString(),
                    source_ip: req.ip,
                } )
            )
        );

        const accepted = results.filter( ( r ) => r.status === 'fulfilled' ).length;
        const failed = results.length - accepted;

        res.status( 202 ).json( {
            success: true,
            accepted,
            failed,
            message: `${accepted} signals accepted, ${failed} failed`,
        } );
    } catch ( err ) {
        next( err );
    }
}

module.exports = { ingestSignal, ingestBatchSignals, signalValidation };
