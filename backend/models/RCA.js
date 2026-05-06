const { DataTypes } = require( 'sequelize' );
const { sequelize } = require( '../config/database' );

const RCA = sequelize.define(
    'RCA',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        incident_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'incidents',
                key: 'id',
            },
        },
        root_cause_category: {
            type: DataTypes.ENUM(
                'INFRASTRUCTURE',
                'APPLICATION',
                'DATABASE',
                'NETWORK',
                'THIRD_PARTY',
                'HUMAN_ERROR',
                'UNKNOWN'
            ),
            allowNull: false,
        },
        root_cause: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        fix_applied: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        prevention_steps: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        submitted_by: {
            type: DataTypes.STRING( 255 ),
            allowNull: true,
        },
        submitted_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: 'rca',
        timestamps: true,
        indexes: [{ fields: ['incident_id'], unique: true }],
    }
);

module.exports = RCA;
