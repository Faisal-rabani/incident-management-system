import React from 'react';

export default function StatCard( { label, value, icon, color = 'text-white' } ) {
    return (
        <div className="card flex items-center gap-4">
            <div className="text-3xl">{icon}</div>
            <div>
                <p className="text-sm text-gray-400">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </div>
        </div>
    );
}
