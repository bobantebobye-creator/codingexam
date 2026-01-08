const fs = require("fs").promises;
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

// ================= MAIN ENTRY POINT =================
async function parseDocument(filePath, fileType) {
  try {
    if (fileType === "json") {
      const content = await fs.readFile(filePath, "utf8");
      const jsonData = JSON.parse(content);
      const format = detectJSONFormat(jsonData);
      return parseJSON(jsonData, format);
    } else if (fileType === "pdf") {
      return await parsePDF(filePath);
    } else if (fileType === "docx") {
      return await parseDOCX(filePath);
    } else {
      throw new Error("Unsupported file type");
    }
  } catch (error) {
    throw new Error(`Failed to parse document: ${error.message}`);
  }
}

// ================= JSON FORMAT DETECTION =================
function detectJSONFormat(jsonData) {
  // LeetCode style: has "problems" array at root
  if (Array.isArray(jsonData.problems)) {
    return "leetcode";
  }

  // HackerRank style: has "challenges" array or object
  if (jsonData.challenges || jsonData.challenge_name) {
    return "hackerrank";
  }

  // Custom style: has "exam" or "contest" wrapper
  if (jsonData.exam || jsonData.contest) {
    return "custom";
  }

  // Simple array at root
  if (Array.isArray(jsonData)) {
    return "simple-array";
  }

  // Default to custom if has any recognizable structure
  return "custom";
}

// ================= JSON PARSING =================
function parseJSON(jsonData, format) {
  let title = "Untitled Exam";
  let problems = [];

  if (format === "leetcode") {
    title = jsonData.title || jsonData.contest_name || "Untitled Exam";
    problems = jsonData.problems.map((p) => ({
      title: p.title || p.name || "Untitled Problem",
      description: p.description || p.problem_statement || "",
      constraints: p.constraints || "",
      testcases: parseTestcases(p.testcases || p.test_cases || []),
    }));
  } else if (format === "hackerrank") {
    title = jsonData.challenge_name || jsonData.title || "Untitled Exam";
    const challenges = Array.isArray(jsonData.challenges)
      ? jsonData.challenges
      : jsonData.challenges
      ? Object.values(jsonData.challenges)
      : [];

    problems = challenges.map((c) => ({
      title: c.name || c.title || "Untitled Problem",
      description: c.problem_statement || c.description || "",
      constraints: c.constraints || "",
      testcases: parseTestcases(c.test_cases || c.testcases || []),
    }));
  } else if (format === "custom") {
    const data = jsonData.exam || jsonData.contest || jsonData;
    title = data.title || "Untitled Exam";
    const problemsArray = data.problems || [];
    problems = problemsArray.map((p) => ({
      title: p.title || p.name || "Untitled Problem",
      description: p.description || p.problem_statement || "",
      constraints: p.constraints || "",
      testcases: parseTestcases(p.testcases || p.test_cases || []),
    }));
  } else if (format === "simple-array") {
    problems = jsonData.map((p) => ({
      title: p.title || p.name || "Untitled Problem",
      description: p.description || p.problem_statement || "",
      constraints: p.constraints || "",
      testcases: parseTestcases(p.testcases || p.test_cases || []),
    }));
  }

  return {
    title,
    problems,
  };
}

function parseTestcases(testcases) {
  if (!Array.isArray(testcases) || testcases.length === 0) {
    return [
      {
        input: "",
        expected_output: "",
        is_hidden: false,
      },
    ];
  }

  return testcases.map((tc, index) => ({
    input: tc.input || tc.sample_input || "",
    expected_output:
      tc.expected_output || tc.output || tc.sample_output || "",
    is_hidden: tc.is_hidden !== undefined ? tc.is_hidden : tc.hidden || false,
  }));
}

// ================= PDF PARSING =================
async function parsePDF(filePath) {
  try {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdfParse(dataBuffer);
    const text = data.text;

    return parseTextContent(text);
  } catch (error) {
    throw new Error(`Unable to parse PDF structure: ${error.message}`);
  }
}

// ================= DOCX PARSING =================
async function parseDOCX(filePath) {
  try {
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value;

    return parseTextContent(text);
  } catch (error) {
    throw new Error(`Unable to parse DOCX structure: ${error.message}`);
  }
}

// ================= TEXT CONTENT PARSING =================
function parseTextContent(text) {
  const lines = text.split("\n").map((line) => line.trim());
  const problems = [];
  let currentProblem = null;
  let currentSection = null;
  let examTitle = "Untitled Exam";

  // Try to extract exam title from first few lines
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    if (
      line &&
      (line.toLowerCase().includes("exam") ||
        line.toLowerCase().includes("contest") ||
        line.toLowerCase().includes("test")) &&
      line.length < 100
    ) {
      examTitle = line;
      break;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip empty lines
    if (!line) continue;

    // Detect problem start (Problem 1, Question 1, 1., etc.)
    const problemMatch = line.match(
      /^(?:Problem|Question|Q\.?)\s*(\d+)|^(\d+)\.\s*(.+)/i
    );
    if (problemMatch) {
      // Save previous problem if exists
      if (currentProblem) {
        problems.push(currentProblem);
      }

      // Start new problem
      currentProblem = {
        title:
          problemMatch[3] || line.replace(/^(?:Problem|Question|Q\.?)\s*\d+:?\s*/i, "") || `Problem ${problems.length + 1}`,
        description: "",
        constraints: "",
        testcases: [],
      };
      currentSection = "description";
      continue;
    }

    // Detect sections
    if (line.match(/^(Input|Sample Input|Test Input):/i)) {
      currentSection = "input";
      continue;
    }
    if (line.match(/^(Output|Expected Output|Sample Output):/i)) {
      currentSection = "output";
      continue;
    }
    if (line.match(/^(Constraints?|Limits?):/i)) {
      currentSection = "constraints";
      continue;
    }
    if (line.match(/^(Description|Problem Statement):/i)) {
      currentSection = "description";
      continue;
    }

    // Add content to current section
    if (currentProblem) {
      if (currentSection === "description") {
        currentProblem.description += (currentProblem.description ? " " : "") + line;
      } else if (currentSection === "constraints") {
        currentProblem.constraints += (currentProblem.constraints ? " " : "") + line;
      } else if (currentSection === "input") {
        // Start new testcase if needed
        if (
          currentProblem.testcases.length === 0 ||
          currentProblem.testcases[currentProblem.testcases.length - 1]
            .expected_output
        ) {
          currentProblem.testcases.push({
            input: line,
            expected_output: "",
            is_hidden: currentProblem.testcases.length > 0, // First is sample, rest are hidden
          });
        } else {
          currentProblem.testcases[
            currentProblem.testcases.length - 1
          ].input += "\n" + line;
        }
      } else if (currentSection === "output") {
        if (currentProblem.testcases.length > 0) {
          const lastTestcase =
            currentProblem.testcases[currentProblem.testcases.length - 1];
          lastTestcase.expected_output += (lastTestcase.expected_output ? "\n" : "") + line;
        }
      }
    }
  }

  // Save last problem
  if (currentProblem) {
    problems.push(currentProblem);
  }

  // Validate
  if (problems.length === 0) {
    throw new Error("No problems detected in document");
  }

  // Ensure each problem has at least one testcase
  problems.forEach((problem) => {
    if (problem.testcases.length === 0) {
      problem.testcases.push({
        input: "",
        expected_output: "",
        is_hidden: false,
      });
    }
  });

  return {
    title: examTitle,
    problems,
  };
}

module.exports = {
  parseDocument,
};
