const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Player = sequelize.define('Player', {
  nama: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: { msg: 'Nama pemain sudah dipakai.' },
    validate: {
      notEmpty: { msg: 'Nama pemain tidak boleh kosong.' },
      len: { args: [2, 30], msg: 'Nama pemain harus 2 sampai 30 karakter.' }
    }
  }
});

module.exports = Player;
