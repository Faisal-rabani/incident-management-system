const express = require( 'express' );
const router = express.Router();
const { signalRateLimiter } = require( '../middlewares/rateLimiter' );
const { ingestSignal, ingestBatchSignals, signalValidation } = require( '../controllers/signalController' );

// POST /signals — single signal ingestion
router.post( '/', signalRateLimiter, signalValidation, ingestSignal );

// POST /signals/batch — batch ingestion
router.post( '/batch', signalRateLimiter, ingestBatchSignals );

module.exports = router;
