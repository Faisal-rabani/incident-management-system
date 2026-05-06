const { Sequelize } = require('sequelize');
const mongoose = require('mongoose');
const logger = require('../utils/logger');

// ─── MySQL (Sequelize) ────────────────────────────────────────────────────────
const sequelize = new Sequelize(
  process.env.MYSQL_DATABASE || 'ims_db',
  process.env.MYSQL_USER || 'ims_user',
  process.env.MYSQL_PASSWORD || 'ims_password',
  {
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT) || 3306,
    dialect: 'mysql',
    logging: false,
    pool: {
      max: 20,
      min: 5,
      acquire: 30000,
      idle: 10000,
    },
    retry: {
      max: 5,
    },
  }
);

async function connectMySQL(retries = 10, delay = 3000) {
  for (let i = 0; i < retries; i++) {
    try {
      await sequelize.authenticate();
      logger.info('MySQL connected successfully');
      return;
    } catch (err) {
      logger.warn(`MySQL connection attempt ${i + 1}/${retries} failed: ${err.message}`);
      if (i < retries - 1) await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw new Error('MySQL connection failed after maximum retries');
}

// ─── MongoDB (Mongoose) ───────────────────────────────────────────────────────
async function connectMongoDB(retries = 10, delay = 3000) {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/ims_signals';
  for (let i = 0; i < retries; i++) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 20,
      });
      logger.info('MongoDB connected successfully');
      return;
    } catch (err) {
      logger.warn(`MongoDB connection attempt ${i + 1}/${retries} failed: ${err.message}`);
      if (i < retries - 1) await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw new Error('MongoDB connection failed after maximum retries');
}

module.exports = { sequelize, connectMySQL, connectMongoDB };
