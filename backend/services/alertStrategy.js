/**
 * Strategy Pattern — Dynamic alerting based on component failure type.
 * Each strategy encapsulates severity determination logic.
 */

class AlertStrategy {
    getSeverity( signal ) {
        throw new Error( 'getSeverity() must be implemented' );
    }
    getTitle( signal ) {
        throw new Error( 'getTitle() must be implemented' );
    }
}

class DatabaseFailureStrategy extends AlertStrategy {
    getSeverity() {
        return 'P0'; // Critical — data layer failure
    }
    getTitle( signal ) {
        return `[P0] Database failure detected on ${signal.component_id}`;
    }
}

class CacheFailureStrategy extends AlertStrategy {
    getSeverity() {
        return 'P2'; // Moderate — degraded performance
    }
    getTitle( signal ) {
        return `[P2] Cache failure detected on ${signal.component_id}`;
    }
}

class APIFailureStrategy extends AlertStrategy {
    getSeverity() {
        return 'P1'; // High — service disruption
    }
    getTitle( signal ) {
        return `[P1] API failure detected on ${signal.component_id}`;
    }
}

class DefaultFailureStrategy extends AlertStrategy {
    getSeverity() {
        return 'P3'; // Low — unknown/minor
    }
    getTitle( signal ) {
        return `[P3] Incident detected on ${signal.component_id}`;
    }
}

// ─── Strategy Resolver ────────────────────────────────────────────────────────
const STRATEGY_MAP = {
    db: new DatabaseFailureStrategy(),
    database: new DatabaseFailureStrategy(),
    mysql: new DatabaseFailureStrategy(),
    mongo: new DatabaseFailureStrategy(),
    mongodb: new DatabaseFailureStrategy(),
    postgres: new DatabaseFailureStrategy(),
    cache: new CacheFailureStrategy(),
    redis: new CacheFailureStrategy(),
    memcache: new CacheFailureStrategy(),
    api: new APIFailureStrategy(),
    service: new APIFailureStrategy(),
    gateway: new APIFailureStrategy(),
    http: new APIFailureStrategy(),
};

function resolveStrategy( signal ) {
    const type = ( signal.type || signal.component_type || '' ).toLowerCase();
    const componentId = ( signal.component_id || '' ).toLowerCase();

    // Check explicit type first
    if ( STRATEGY_MAP[type] ) return STRATEGY_MAP[type];

    // Infer from component_id keywords
    for ( const [keyword, strategy] of Object.entries( STRATEGY_MAP ) ) {
        if ( componentId.includes( keyword ) ) return strategy;
    }

    return new DefaultFailureStrategy();
}

module.exports = { resolveStrategy };
