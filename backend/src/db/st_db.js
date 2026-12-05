
import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

if (!process.env.DB_URL) {
    throw new Error("DB_URL environment variable is missing.");
}

const connectDb = new Pool({
    connectionString: process.env.DB_URL
});

connectDb.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error:", error);
});

export default connectDb;
