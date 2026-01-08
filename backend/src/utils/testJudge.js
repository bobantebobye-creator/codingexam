const { judgePythonSubmission } = require("./judge");

(async () => {
  const studentCode = `
def run(input_data):
    nums, target = input_data.strip().split("\\n")
    nums = list(map(int, nums.split()))
    target = int(target)

    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return f"{i} {j}"
`;

  const testcases = [
    {
      input: "2 7 11 15\n9",
      expected_output: "0 1",
    },
    {
      input: "3 2 4\n6",
      expected_output: "1 2",
    },
  ];

  const result = await judgePythonSubmission(studentCode, testcases);
  console.log(JSON.stringify(result, null, 2));
})();