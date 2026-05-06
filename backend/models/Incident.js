const { DataTypes } = require( 'sequelize' );
const { sequelize } = require( '../config/database' );

const Incident = sequelize.define(
    'Incident',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        component_id: {
            type: DataTypes.STRING( 255 ),
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM( 'OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED' ),
            defaultValue: 'OPEN',
            allowNull: false,
        },
        severity: {
            type: DataTypes.ENUM( 'P0', 'P1', 'P2', 'P3' ),
            allowNull: false,
        },
        title: {
            type: DataTypes.STRING( 500 ),
            allowNull: false,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        start_time: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        end_time: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        mttr_seconds: {
            type: DataTypes.INTEGER,
            allowNull: true,
            comment: 'Mean Time To Resolve in seconds',
        },
        signal_count: {
            type: DataTypes.INTEGER,
            defaultValue: 1,
        },
    },
    {
        tableName: 'incidents',
        timestamps: true,
        indexes: [
            { fields: ['component_id'] },
            { fields: ['status'] },
            { fields: ['severity'] },
            { fields: ['start_time'] },
        ],
    }
);

module.exports = Incident;
