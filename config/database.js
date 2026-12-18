const path = require('path');
const { Sequelize } = require('sequelize');

// SQLite: database berupa satu file, tidak perlu instalasi server database.
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: process.env.DB_FILE || path.join(__dirname, '..', 'database.sqlite'),
  logging: false
});

module.exports = sequelize;
