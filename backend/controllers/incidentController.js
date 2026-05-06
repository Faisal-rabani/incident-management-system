const { body, param, query } = require( 'express-validator' );
const { validate } = require( '../middlewares/validate' );
const {
    getIncidents,
    getIncidentDetails,
    updateIncidentStatus,
    submitRCA,
    getDashboardStats,
} = require( '../services/incidentService' );
const { STATES } = require( '../services/incidentStateMachine' );
const logger = require( '../utils/logger' );

// ─── Validation Rules ─────────────────────────────────────────────────────────

const statusUpdateValidation = [
    param( 'id' ).isInt( { min: 1 } ).withMessage( 'Invalid incident ID' ),
    body( 'status' )
        .isIn( Object.values( STATES ) )
        .withMessage( `Status must be one of: ${Object.values( STATES ).join( ', ' )}` ),
    validate,
];

const rcaValidation = [
    param( 'id' ).isInt( { min: 1 } ).withMessage( 'Invalid incident ID' ),
    body( 'root_cause_category' )
        .isIn( ['INFRASTRUCTURE', 'APPLICATION', 'DATABASE', 'NETWORK', 'THIRD_PARTY', 'HUMAN_ERROR', 'UNKNOWN'] )
        .withMessage( 'Invalid root cause category' ),
    body( 'root_cause' )
        .trim()
        .notEmpty()
        .withMessage( 'root_cause is required' )
        .isLength( { min: 10, max: 5000 } )
        .withMessage( 'root_cause must be 10–5000 characters' ),
    body( 'fix_applied' )
        .trim()
        .notEmpty()
        .withMessage( 'fix_applied is required' )
        .isLength( { min: 10, max: 5000 } )
        .withMessage( 'fix_applied must be 10–5000 characters' ),
    body( 'prevention_steps' )
        .trim()
        .notEmpty()
        .withMessage( 'prevention_steps is required' )
        .isLength( { min: 10, max: 5000 } )
        .withMessage( 'prevention_steps must be 10–5000 characters' ),
    body( 'submitted_by' ).optional().trim().isLength( { max: 255 } ),
    validate,
];

// ─── Controllers ─────────────────────────────────────────────────────────────

async function listIncidents( req, res, next ) {
    try {
        const { status, severity, component_id } = req.query;
        const incidents = await getIncidents( { status, severity, component_id } );
        res.json( { success: true, count: incidents.length, data: incidents } );
    } catch ( err ) {
        next( err );
    }
}

async function getIncident( req, res, next ) {
    try {
        const { id } = req.params;
        const data = await getIncidentDetails( parseInt( id ) );
        res.json( { success: true, data } );
    } catch ( err ) {
        if ( err.message.includes( 'not found' ) ) {
            return res.status( 404 ).json( { error: true, message: err.message } );
        }
        next( err );
    }
}

async function updateStatus( req, res, next ) {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const incident = await updateIncidentStatus( parseInt( id ), status );
        res.json( { success: true, message: `Incident status updated to ${status}`, data: incident } );
    } catch ( err ) {
        if ( err.message.includes( 'not found' ) ) {
            return res.status( 404 ).json( { error: true, message: err.message } );
        }
        if ( err.message.includes( 'Invalid transition' ) || err.message.includes( 'RCA' ) ) {
            return res.status( 422 ).json( { error: true, message: err.message } );
        }
        next( err );
    }
}

async function createRCA( req, res, next ) {
    try {
        const { id } = req.params;
        const rca = await submitRCA( parseInt( id ), req.body );
        res.status( 201 ).json( { success: true, message: 'RCA submitted successfully', data: rca } );
    } catch ( err ) {
        if ( err.message.includes( 'not found' ) ) {
            return res.status( 404 ).json( { error: true, message: err.message } );
        }
        if ( err.message.includes( 'already exists' ) ) {
            return res.status( 409 ).json( { error: true, message: err.message } );
        }
        next( err );
    }
}

async function dashboardStats( req, res, next ) {
    try {
        const stats = await getDashboardStats();
        res.json( { success: true, data: stats } );
    } catch ( err ) {
        next( err );
    }
}

module.exports = {
    listIncidents,
    getIncident,
    updateStatus,
    createRCA,
    dashboardStats,
    statusUpdateValidation,
    rcaValidation,
};
