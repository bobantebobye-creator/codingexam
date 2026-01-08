const { executePythonCode } = require("./codeExecutor");

(async () => {
  try {
    const output = await executePythonCode(
      "print('Hello from dynamic execution')"
    );
    console.log("RAW OUTPUT ")
    console.log(JSON.stringify(output));
  } catch (err) {
    console.error("Error:", err);
  }
})();