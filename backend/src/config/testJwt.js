require("dotenv").config();
const { generateToken, verifyToken } = require("./jwt");

const token = generateToken({ id: 1, role: "student" });
console.log("Token:", token);

const decoded = verifyToken(token);
console.log("Decoded:", decoded);
