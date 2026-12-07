require('dotenv').config();
process.env.USE_MEMORY_DB = String(process.env.DEMO_USE_MONGO_URI !== 'true');
process.env.SEED_DEMO_DATA = 'true';
require('../server').startServer();
