const { hashPassword, comparePassword } = require("./password");

(async () => {
  const password = "test123";

  const hash = await hashPassword(password);
  console.log("Hash:", hash);

  const isMatch = await comparePassword("test123", hash);
  console.log("Password match:", isMatch);
})();