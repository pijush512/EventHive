import dotenv from "dotenv";
import app from "./app";
import { pool } from "./config/db";

dotenv.config();

const port = process.env.PORT || 5000;

const main = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("database connected successfully!");

    app.listen(port, () => {
      console.log(`EventHive server is running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to connect to database:", error);
    process.exit(1);
  }
};

main();
