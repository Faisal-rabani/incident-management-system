const logger = require( '../utils/logger' );

let signalCount = 0;
let lastReset = Date.now();
let monitorInterval = null;

function incrementSignalCount() {
    signalCount++;
}

function startThroughputMonitor( intervalMs = 5000 ) {
    if ( monitorInterval ) return;

    monitorInterval = setInterval( () => {
        const now = Date.now();
        const elapsed = ( now - lastReset ) / 1000;
        const rate = Math.round( signalCount / elapsed );

        logger.info( `📊 Throughput: ${signalCount} signals in ${elapsed.toFixed( 1 )}s = ${rate} signals/sec` );

        // Reset counters
        signalCount = 0;
        lastReset = now;
    }, intervalMs );

    logger.info( 'Throughput monitor started (reporting every 5s)' );
}

function stopThroughputMonitor() {
    if ( monitorInterval ) {
        clearInterval( monitorInterval );
        monitorInterval = null;
    }
}

module.exports = { incrementSignalCount, startThroughputMonitor, stopThroughputMonitor };
