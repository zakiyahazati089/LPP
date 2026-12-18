const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Satu baris = satu kali proyek dijalankan oleh seorang pemain
const SimulationLog = sequelize.define('SimulationLog', {
  level: { type: DataTypes.INTEGER, allowNull: false },
  namaLevel: { type: DataTypes.STRING, allowNull: false },
  mode: { type: DataTypes.STRING(4), allowNull: false },
  deadline: { type: DataTypes.FLOAT, allowNull: false },
  durasiSelesai: { type: DataTypes.FLOAT, allowNull: false },
  keterlambatan: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  biayaCrashing: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  pakaiKonsultan: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  skor: { type: DataTypes.FLOAT, allowNull: false },
  bintang: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  pelajaran: { type: DataTypes.TEXT },
  kejadian: { type: DataTypes.JSON, defaultValue: [] },
  rencanaCrash: { type: DataTypes.JSON, defaultValue: {} }
});

module.exports = SimulationLog;
