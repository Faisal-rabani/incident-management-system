const Incident = require( './Incident' );
const RCA = require( './RCA' );

// Associations
Incident.hasOne( RCA, { foreignKey: 'incident_id', as: 'rca' } );
RCA.belongsTo( Incident, { foreignKey: 'incident_id', as: 'incident' } );

module.exports = { Incident, RCA };
