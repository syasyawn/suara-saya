/**
 * Shared PostgreSQL connection pool for the Suara Saya backend.
 */
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

module.exports = pool;