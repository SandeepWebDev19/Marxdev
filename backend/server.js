const express = require("express");
const cors = require("cors");
require("dotenv").config();
require("./common/database")();

const app = express();

//request allow any domain
app.use(cors({ origin: "*" }));

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb" }));

//listen for request
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

//Mount Routes
app.use("/api/auth", require("./routes/auth"));
