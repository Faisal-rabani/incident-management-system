import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import toast from 'react-hot-toast';

const WebSocketContext = createContext( null );

const WS_URL = process.env.REACT_APP_WS_URL || `ws://${window.location.hostname}:3001`;
const RECONNECT_DELAY = 3000;
const MAX_RECONNECT_ATTEMPTS = 10;

export function WebSocketProvider( { children } ) {
    const [connected, setConnected] = useState( false );
    const [lastEvent, setLastEvent] = useState( null );
    const wsRef = useRef( null );
    const reconnectAttempts = useRef( 0 );
    const reconnectTimer = useRef( null );
    const listeners = useRef( new Set() );

    const connect = useCallback( () => {
        if ( wsRef.current?.readyState === WebSocket.OPEN ) return;

        try {
            const ws = new WebSocket( WS_URL );
            wsRef.current = ws;

            ws.onopen = () => {
                setConnected( true );
                reconnectAttempts.current = 0;
                console.log( '[WS] Connected' );
            };

            ws.onmessage = ( event ) => {
                try {
                    const data = JSON.parse( event.data );
                    setLastEvent( data );
                    listeners.current.forEach( ( fn ) => fn( data ) );

                    // Show toast for new incidents
                    if ( data.type === 'NEW_INCIDENT' ) {
                        toast.error(
                            `🚨 New ${data.incident.severity} incident: ${data.incident.component_id}`,
                            { duration: 5000 }
                        );
                    } else if ( data.type === 'STATUS_UPDATE' ) {
                        toast.success( `Incident #${data.incident.id} → ${data.incident.status}`, {
                            duration: 3000,
                        } );
                    }
                } catch { }
            };

            ws.onclose = () => {
                setConnected( false );
                if ( reconnectAttempts.current < MAX_RECONNECT_ATTEMPTS ) {
                    reconnectAttempts.current++;
                    reconnectTimer.current = setTimeout( connect, RECONNECT_DELAY );
                }
            };

            ws.onerror = () => {
                ws.close();
            };
        } catch { }
    }, [] );

    useEffect( () => {
        connect();
        return () => {
            clearTimeout( reconnectTimer.current );
            wsRef.current?.close();
        };
    }, [connect] );

    const subscribe = useCallback( ( fn ) => {
        listeners.current.add( fn );
        return () => listeners.current.delete( fn );
    }, [] );

    return (
        <WebSocketContext.Provider value={{ connected, lastEvent, subscribe }}>
            {children}
        </WebSocketContext.Provider>
    );
}

export function useWebSocket() {
    return useContext( WebSocketContext );
}
