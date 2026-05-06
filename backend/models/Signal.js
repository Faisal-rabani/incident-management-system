const mongoose = require( 'mongoose' );

const signalSchema = new mongoose.Schema(
    {
        component_id: {
            type: String,
            required: true,
            index: true,
        },
        incident_id: {
            type: Number,
            required: true,
            index: true,
        },
        payload: {
            type: mongoose.Schema.Types.Mixed,
            required: true,
        },
        timestamp: {
            type: Date,
            default: Date.now,
            index: true,
        },
    },
    {
        timestamps: true,
        collection: 'signals',
    }
);

// Compound index for efficient queries
signalSchema.index( { component_id: 1, timestamp: -1 } );
signalSchema.index( { incident_id: 1, timestamp: -1 } );

module.exports = mongoose.model( 'Signal', signalSchema );
