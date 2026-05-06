import React from 'react';

const STATUS_STYLES = {
    OPEN: 'bg-red-900/50 text-red-300 border border-red-800',
    INVESTIGATING: 'bg-blue-900/50 text-blue-300 border border-blue-800',
    RESOLVED: 'bg-green-900/50 text-green-300 border border-green-800',
    CLOSED: 'bg-gray-700/50 text-gray-400 border border-gray-600',
};

export default function StatusBadge( { status } ) {
    return (
        <span className={`badge ${STATUS_STYLES[status] || 'bg-gray-700 text-gray-300'}`}>
            {status}
        </span>
    );
}
