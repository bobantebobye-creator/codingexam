require("dotenv").config();
const pool = require("./db");
const { hashPassword } = require("./password");

(async () => {
  const username = "admin";
  const password = "admin123";

  const password_hash = await hashPassword(password);

  await pool.query(
    "INSERT INTO admins (username, password_hash) VALUES ($1, $2)",
    [username, password_hash]
  );

  console.log("Admin created successfully");
  pool.end();
})();