const connectToMongo=require('./common/database')
require('dotenv').config({ path: '../.env' });
const express = require("express");
const cors = require("cors");
// require("dotenv").config();


connectToMongo();
const app = express();
const PORT = 5001;

//request allow any domain
app.use(cors({ origin: "*" }));

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({extended: true,  limit: "50mb" }));
app.use('/api/auth',require('./routes/auth'))

//listen for request
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
