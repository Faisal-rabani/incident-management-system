const { Incident, RCA } = require( '../models' );
const Signal = require( '../models/Signal' );
const { getRedisClient } = require( '../config/redis' );
const { resolveStrategy } = require( './alertStrategy' );
const { IncidentStateMachine } = require( './incidentStateMachine' );
const logger = require( '../utils/logger' );
const { broadcastIncidentUpdate } = require( './websocketService' );

const DEBOUNCE_WINDOW = parseInt( process.env.DEBOUNCE_WINDOW_SECONDS ) || 10;

/**
 * Create or link signal to existing incident (debouncing logic).
 */
async function processSignal( signal ) {
    const redis = getRedisClient();
    const debounceKey = `debounce:${signal.component_id}`;

    try {
        // Check if incident exists within debounce window
        const existingIncidentId = await redis.get( debounceKey );

        if ( existingIncidentId ) {
            // Link signal to existing incident
            const incidentId = parseInt( existingIncidentId );
            await Signal.create( {
                component_id: signal.component_id,
                incident_id: incidentId,
                payload: signal,
                timestamp: new Date(),
            } );

            // Increment signal count
            await Incident.increment( 'signal_count', { where: { id: incidentId } } );

            logger.info( `Signal linked to existing incident ${incidentId} (debounced)` );
            return incidentId;
        }

        // Create new incident
        const strategy = resolveStrategy( signal );
        const severity = strategy.getSeverity( signal );
        const title = strategy.getTitle( signal );

        const incident = await Incident.create( {
            component_id: signal.component_id,
            severity,
            title,
            description: signal.message || signal.description || 'No description provided',
            status: 'OPEN',
            start_time: new Date(),
            signal_count: 1,
        } );

        // Store signal in MongoDB
        await Signal.create( {
            component_id: signal.component_id,
            incident_id: incident.id,
            payload: signal,
            timestamp: new Date(),
        } );

        // Set debounce key with TTL
        await redis.setex( debounceKey, DEBOUNCE_WINDOW, incident.id.toString() );

        // Cache incident for dashboard
        await cacheIncident( incident );

        // Broadcast to WebSocket clients
        broadcastIncidentUpdate( { type: 'NEW_INCIDENT', incident: incident.toJSON() } );

        logger.info( `New incident created: ID=${incident.id}, Severity=${severity}` );
        return incident.id;
    } catch ( err ) {
        logger.error( `Error processing signal: ${err.message}`, { signal, stack: err.stack } );
        throw err;
    }
}

/**
 * Update incident status with state machine validation.
 */
async function updateIncidentStatus( incidentId, newStatus ) {
    const incident = await Incident.findByPk( incidentId, { include: ['rca'] } );
    if ( !incident ) throw new Error( `Incident ${incidentId} not found` );

    const stateMachine = new IncidentStateMachine( incident.status );
    const hasRCA = !!incident.rca;

    // Validate transition
    const updatedStatus = stateMachine.transition( newStatus, hasRCA );

    // Calculate MTTR if resolving
    let mttr = null;
    let endTime = null;
    if ( newStatus === 'RESOLVED' || newStatus === 'CLOSED' ) {
        endTime = new Date();
        mttr = Math.floor( ( endTime - incident.start_time ) / 1000 ); // seconds
    }

    await incident.update( {
        status: updatedStatus,
        end_time: endTime,
        mttr_seconds: mttr,
    } );

    // Update cache
    await cacheIncident( incident );

    // Broadcast update
    broadcastIncidentUpdate( { type: 'STATUS_UPDATE', incident: incident.toJSON() } );

    logger.info( `Incident ${incidentId} status updated: ${incident.status} → ${updatedStatus}` );
    return incident;
}

/**
 * Get all incidents with optional filters.
 */
async function getIncidents( filters = {} ) {
    const where = {};
    if ( filters.status ) where.status = filters.status;
    if ( filters.severity ) where.severity = filters.severity;
    if ( filters.component_id ) where.component_id = filters.component_id;

    const incidents = await Incident.findAll( {
        where,
        include: ['rca'],
        order: [
            ['severity', 'ASC'], // P0 first
            ['start_time', 'DESC'],
        ],
    } );

    return incidents;
}

/**
 * Get incident details with linked signals.
 */
async function getIncidentDetails( incidentId ) {
    const incident = await Incident.findByPk( incidentId, { include: ['rca'] } );
    if ( !incident ) throw new Error( `Incident ${incidentId} not found` );

    const signals = await Signal.find( { incident_id: incidentId } ).sort( { timestamp: -1 } ).lean();

    return {
        incident: incident.toJSON(),
        signals,
        availableTransitions: new IncidentStateMachine( incident.status ).getAvailableTransitions(),
    };
}

/**
 * Submit RCA for an incident.
 */
async function submitRCA( incidentId, rcaData ) {
    const incident = await Incident.findByPk( incidentId );
    if ( !incident ) throw new Error( `Incident ${incidentId} not found` );

    // Check if RCA already exists
    const existing = await RCA.findOne( { where: { incident_id: incidentId } } );
    if ( existing ) throw new Error( `RCA already exists for incident ${incidentId}` );

    const rca = await RCA.create( {
        incident_id: incidentId,
        ...rcaData,
        submitted_at: new Date(),
    } );

    // Broadcast update
    broadcastIncidentUpdate( { type: 'RCA_SUBMITTED', incidentId, rca: rca.toJSON() } );

    logger.info( `RCA submitted for incident ${incidentId}` );
    return rca;
}

/**
 * Cache incident in Redis for fast dashboard access.
 */
async function cacheIncident( incident ) {
    const redis = getRedisClient();
    const key = `incident:${incident.id}`;
    await redis.setex( key, 3600, JSON.stringify( incident ) ); // 1 hour TTL
}

/**
 * Get dashboard stats.
 */
async function getDashboardStats() {
    const redis = getRedisClient();
    const cachedStats = await redis.get( 'dashboard:stats' );
    if ( cachedStats ) return JSON.parse( cachedStats );

    const [totalIncidents, openIncidents, p0Count, avgMTTR] = await Promise.all( [
        Incident.count(),
        Incident.count( { where: { status: 'OPEN' } } ),
        Incident.count( { where: { severity: 'P0' } } ),
        Incident.findOne( {
            attributes: [[Incident.sequelize.fn( 'AVG', Incident.sequelize.col( 'mttr_seconds' ) ), 'avg']],
            where: { mttr_seconds: { [Incident.sequelize.Op.ne]: null } },
            raw: true,
        } ),
    ] );

    const stats = {
        totalIncidents,
        openIncidents,
        p0Count,
        avgMTTR: avgMTTR?.avg ? Math.round( avgMTTR.avg ) : 0,
    };

    await redis.setex( 'dashboard:stats', 60, JSON.stringify( stats ) ); // 1 min cache
    return stats;
}

module.exports = {
    processSignal,
    updateIncidentStatus,
    getIncidents,
    getIncidentDetails,
    submitRCA,
    getDashboardStats,
};
