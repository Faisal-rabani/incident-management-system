const express = require( 'express' );
const router = express.Router();
const { apiRateLimiter } = require( '../middlewares/rateLimiter' );
const {
    listIncidents,
    getIncident,
    updateStatus,
    createRCA,
    dashboardStats,
    statusUpdateValidation,
    rcaValidation,
} = require( '../controllers/incidentController' );

router.use( apiRateLimiter );

// GET /incidents — list all incidents (with optional filters)
router.get( '/', listIncidents );

// GET /incidents/stats — dashboard statistics
router.get( '/stats', dashboardStats );

// GET /incidents/:id — incident detail with signals
router.get( '/:id', getIncident );

// PATCH /incidents/:id/status — update incident status
router.patch( '/:id/status', statusUpdateValidation, updateStatus );

// POST /incidents/:id/rca — submit RCA
router.post( '/:id/rca', rcaValidation, createRCA );

module.exports = router;
