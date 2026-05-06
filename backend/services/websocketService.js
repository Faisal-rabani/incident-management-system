const WebSocket = require( 'ws' );
const logger = require( '../utils/logger' );

let wss = null;

function initWebSocket( server ) {
    wss = new WebSocket.Server( { server } );

    wss.on( 'connection', ( ws, req ) => {
        const clientIp = req.socket.remoteAddress;
        logger.info( `WebSocket client connected: ${clientIp}` );

        ws.isAlive = true;
        ws.on( 'pong', () => {
            ws.isAlive = true;
        } );

        ws.on( 'close', () => {
            logger.info( `WebSocket client disconnected: ${clientIp}` );
        } );

        ws.on( 'error', ( err ) => {
            logger.error( `WebSocket error: ${err.message}` );
        } );

        // Send initial connection confirmation
        ws.send( JSON.stringify( { type: 'CONNECTED', message: 'IMS WebSocket connected' } ) );
    } );

    // Heartbeat to detect dead connections
    const heartbeat = setInterval( () => {
        wss.clients.forEach( ( ws ) => {
            if ( !ws.isAlive ) {
                ws.terminate();
                return;
            }
            ws.isAlive = false;
            ws.ping();
        } );
    }, 30000 );

    wss.on( 'close', () => clearInterval( heartbeat ) );

    logger.info( 'WebSocket server initialized' );
    return wss;
}

function broadcastIncidentUpdate( data ) {
    if ( !wss ) return;

    const message = JSON.stringify( data );
    let sent = 0;

    wss.clients.forEach( ( client ) => {
        if ( client.readyState === WebSocket.OPEN ) {
            client.send( message );
            sent++;
        }
    } );

    if ( sent > 0 ) {
        logger.debug( `WebSocket broadcast to ${sent} clients: ${data.type}` );
    }
}

function getConnectedClients() {
    if ( !wss ) return 0;
    return [...wss.clients].filter( ( c ) => c.readyState === WebSocket.OPEN ).length;
}

module.exports = { initWebSocket, broadcastIncidentUpdate, getConnectedClients };
