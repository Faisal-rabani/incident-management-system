import React from 'react';

const SEVERITY_STYLES = {
    P0: 'bg-red-900/60 text-red-300 border border-red-700',
    P1: 'bg-orange-900/60 text-orange-300 border border-orange-700',
    P2: 'bg-yellow-900/60 text-yellow-300 border border-yellow-700',
    P3: 'bg-green-900/60 text-green-300 border border-green-700',
};

export default function SeverityBadge( { severity } ) {
    return (
        <span className={`badge ${SEVERITY_STYLES[severity] || 'bg-gray-700 text-gray-300'}`}>
            {severity}
        </span>
    );
}
