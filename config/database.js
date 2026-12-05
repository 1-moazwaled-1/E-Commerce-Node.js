const mongoose = require("mongoose");

const dbConnection = () => {
  mongoose.connect(process.env.URL_DB).then((conn) => {
    console.log(`Connacted True ${conn.connection.host}`);
  });
  // .catch((err) => {
  //   console.error(`Database Error : ${err}`);
  //   process.exit(1);
  // });
};

module.exports = dbConnection;
