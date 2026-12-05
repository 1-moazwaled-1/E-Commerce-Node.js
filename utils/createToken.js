const jwt = require("jsonwebtoken");

const createToken = (paylod) => {
  return jwt.sign({ userId: paylod }, process.env.SECRET_KEY, {
    expiresIn: process.env.EXPIRES_IN,
  });
};

module.exports = createToken;
