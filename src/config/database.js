const { Sequelize } = require('sequelize');
require('dotenv').config();

// Use SSL for managed/serverless Postgres (e.g. Neon). Enabled automatically
// when a DATABASE_URL is used, or explicitly via DB_SSL=true.
const useSsl =
  process.env.DB_SSL === 'true' || !!process.env.DATABASE_URL;

const commonOptions = {
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  pool: {
    max: 10,
    min: 2,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    timestamps: true,
    underscored: true,
  },
  ...(useSsl && {
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false, // Neon uses a trusted cert; relax for portability
      },
    },
  }),
};

// Prefer a single connection string (Neon gives you one) and fall back to the
// discrete DB_* vars used by the local Docker Postgres.
const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, commonOptions)
  : new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASSWORD,
      {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        ...commonOptions,
      }
    );

// Test connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established successfully.');
  } catch (error) {
    console.error('Unable to connect to database:', error.message);
    process.exit(1);
  }
};

module.exports = { sequelize, testConnection };
