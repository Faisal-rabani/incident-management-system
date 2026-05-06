/**
 * State Pattern — Incident lifecycle management.
 * Enforces valid transitions and business rules (e.g., RCA required for CLOSED).
 */

const STATES = {
    OPEN: 'OPEN',
    INVESTIGATING: 'INVESTIGATING',
    RESOLVED: 'RESOLVED',
    CLOSED: 'CLOSED',
};

// Valid transitions: from → [allowed next states]
const TRANSITIONS = {
    [STATES.OPEN]: [STATES.INVESTIGATING],
    [STATES.INVESTIGATING]: [STATES.RESOLVED, STATES.OPEN],
    [STATES.RESOLVED]: [STATES.CLOSED, STATES.INVESTIGATING],
    [STATES.CLOSED]: [], // Terminal state
};

class IncidentStateMachine {
    constructor( currentStatus ) {
        this.currentStatus = currentStatus;
    }

    canTransition( targetStatus ) {
        const allowed = TRANSITIONS[this.currentStatus] || [];
        return allowed.includes( targetStatus );
    }

    transition( targetStatus, hasRCA = false ) {
        if ( !this.canTransition( targetStatus ) ) {
            throw new Error(
                `Invalid transition: ${this.currentStatus} → ${targetStatus}. ` +
                `Allowed: [${( TRANSITIONS[this.currentStatus] || [] ).join( ', ' )}]`
            );
        }

        if ( targetStatus === STATES.CLOSED && !hasRCA ) {
            throw new Error(
                'Cannot close incident without a completed Root Cause Analysis (RCA). ' +
                'Please submit an RCA before closing.'
            );
        }

        this.currentStatus = targetStatus;
        return this.currentStatus;
    }

    getAvailableTransitions() {
        return TRANSITIONS[this.currentStatus] || [];
    }

    isTerminal() {
        return this.currentStatus === STATES.CLOSED;
    }
}

module.exports = { IncidentStateMachine, STATES, TRANSITIONS };
