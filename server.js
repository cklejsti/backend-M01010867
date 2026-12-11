const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// Middleware 1: logger
app.use(function (request, response, next) {
  const time = new Date().toISOString();
  console.log("[" + time + "] " + request.method + " " + request.url);
  if (request.method === "POST" || request.method === "PUT") {
    console.log("  Body: " + JSON.stringify(request.body));
  }
  next();
});

// Middleware 2: static lesson images
const imagePath = path.resolve(__dirname, "images");
app.use("/images", express.static(imagePath));
app.use("/images", function (request, response) {
  response.status(404).json({ error: "Image not found: " + request.url });
});

// Anything not matched above
app.use(function (request, response) {
  response.status(404).json({ error: "Route not found" });
});

const port = process.env.PORT || 3000;
app.listen(port, function () {
  console.log("Server running on port " + port);
});