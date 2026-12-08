import dotenv from 'dotenv'

dotenv.config()

const env = {
    PORT: process.env.PORT || 3000,
    TIDB_HOST: process.env.TIDB_HOST,
    TIDB_PORT: process.env.TIDB_PORT,
    TIDB_USER: process.env.TIDB_USER,
    TIDB_PASSWORD: process.env.TIDB_PASSWORD,
    TIDB_DATABASE: process.env.TIDB_DATABASE,
    TIDB_ENABLE_SSL: process.env.TIDB_ENABLE_SSL,
    CLIENT_URL: process.env.CLIENT_URL,
    JWT_SECRET: process.env.JWT_SECRET 
}

export default env;