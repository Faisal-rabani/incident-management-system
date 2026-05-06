import axios from 'axios';

const api = axios.create( {
    baseURL: process.env.REACT_APP_API_URL || '/api',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
} );

// Response interceptor for consistent error handling
api.interceptors.response.use(
    ( res ) => res.data,
    ( err ) => {
        const message =
            err.response?.data?.message || err.message || 'An unexpected error occurred';
        return Promise.reject( new Error( message ) );
    }
);

// ─── Incidents ────────────────────────────────────────────────────────────────
export const incidentApi = {
    list: ( params = {} ) => api.get( '/incidents', { params } ),
    get: ( id ) => api.get( `/incidents/${id}` ),
    updateStatus: ( id, status ) => api.patch( `/incidents/${id}/status`, { status } ),
    submitRCA: ( id, data ) => api.post( `/incidents/${id}/rca`, data ),
    stats: () => api.get( '/incidents/stats' ),
};

// ─── Signals ─────────────────────────────────────────────────────────────────
export const signalApi = {
    ingest: ( signal ) => api.post( '/signals', signal ),
    ingestBatch: ( signals ) => api.post( '/signals/batch', { signals } ),
};

// ─── Health ───────────────────────────────────────────────────────────────────
export const healthApi = {
    check: () => api.get( '/health' ),
};

export default api;
