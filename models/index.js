const sequelize = require('../config/database');
const Player = require('./Player');
const SimulationLog = require('./SimulationLog');

// Relasi One-to-Many: satu Player memiliki banyak SimulationLog
Player.hasMany(SimulationLog, { foreignKey: 'PlayerId', onDelete: 'CASCADE' });
SimulationLog.belongsTo(Player, { foreignKey: 'PlayerId' });

module.exports = { sequelize, Player, SimulationLog };
