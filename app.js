const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const { sequelize } = require('./models');
const { PORT } = require('./config/game');
const playerRoutes = require('./routes/playerRoutes');
const simRoutes = require('./routes/simRoutes');

const app = express();

// Template engine EJS + template inheritance (views/layout.ejs)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

// Middleware: baca form HTML (urlencoded) dan body JSON dari fetch()
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/', playerRoutes);
app.use('/simulation', simRoutes);

// 404
app.use((req, res) => {
  res.status(404).render('error', { title: 'Tidak ditemukan', status: 404, pesan: 'Halaman tidak ditemukan.' });
});

// Penanganan error terpusat (Express 5 menangkap error dari handler async secara otomatis)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  const pesan = status === 500 ? 'Terjadi kesalahan pada server.' : err.message;
  if (req.is('json') || req.accepts(['html', 'json']) === 'json') {
    return res.status(status).json({ error: pesan });
  }
  res.status(status).render('error', { title: 'Terjadi kesalahan', status, pesan });
});

async function startServer() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log('✅ Database & tabel siap!');
    app.listen(PORT, () => console.log(`🚀 Server berjalan di http://localhost:${PORT}`));
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

if (require.main === module) startServer();

module.exports = app;
