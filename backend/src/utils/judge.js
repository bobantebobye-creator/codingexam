const { executePythonCode } = require("./codeExecutor");

// normalize output (VERY IMPORTANT)
const normalize = (str) => str.trim().replace(/\r\n/g, "\n");

const judgePythonSubmission = async (code, testcases) => {
  let passed = 0;
  const results = [];

  for (let i = 0; i < testcases.length; i++) {
    const { input, expected_output } = testcases[i];

    // wrap code to read input
    const wrappedCode = `
input_data = """${input}"""
print(run(input_data))
`;

    try {
      const output = await executePythonCode(code + wrappedCode);

      const isCorrect =
        normalize(output) === normalize(expected_output);

      if (isCorrect) passed++;

      results.push({
        testcase: i + 1,
        passed: isCorrect,
        output: normalize(output),
        expected: normalize(expected_output),
      });
    } catch (err) {
      results.push({
        testcase: i + 1,
        passed: false,
        error: err.toString(),
      });
    }
  }

  return {
    total: testcases.length,
    passed,
    score: Math.round((passed / testcases.length) * 100),
    results,
  };
};

module.exports = {
  judgePythonSubmission,
};