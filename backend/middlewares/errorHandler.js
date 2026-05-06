const logger = require( '../utils/logger' );

function errorHandler( err, req, res, next ) {
    const status = err.status || err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    logger.error( `[${req.method}] ${req.path} → ${status}: ${message}`, {
        stack: err.stack,
        body: req.body,
    } );

    res.status( status ).json( {
        error: true,
        message,
        ...( process.env.NODE_ENV !== 'production' && { stack: err.stack } ),
    } );
}

function notFoundHandler( req, res ) {
    res.status( 404 ).json( {
        error: true,
        message: `Route ${req.method} ${req.path} not found`,
    } );
}

module.exports = { errorHandler, notFoundHandler };
