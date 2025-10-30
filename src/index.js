require("dotenv").config();

const express = require("express");
const router = require("./routes/router");

const app = express();
const port = process.env.SERVER_PORT || 5000;

app.use(express.json());

app.use("/chaos", router);

app.get("/", (req, res) => {
  res.json({
    message: "chaos-practice API. Try GET /chaos",
    environment: "development",
    autoRestart: "enabled via nodemon",
  });
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
