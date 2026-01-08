const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");

const executePythonCode = (code) => {
  return new Promise((resolve, reject) => {
    const tempDir = path.join(__dirname, "../../../temp");

    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }

    const filePath = path.join(tempDir, "main.py");

    fs.writeFileSync(filePath, code);

    const command = `docker run --rm -v "${tempDir}:/app" python:3.10-slim python3 /app/main.py`;

    exec(command, { timeout: 3000 }, (error, stdout, stderr) => {
      if (error) {
        reject(stderr || error.message);
      } else {
        resolve(stdout);
      }
    });
  });
};

module.exports = {
  executePythonCode,
};
