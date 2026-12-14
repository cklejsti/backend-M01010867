const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: "./config.env" });
const { MongoClient, ObjectId } = require("mongodb");

// MongoDB connection (native driver)
const uri = process.env.MONGODB_PREFIX +
            process.env.MONGODB_USERNAME + ":" +
            process.env.MONGODB_PASSWORD +
            process.env.MONGODB_URL;
const client = new MongoClient(uri);
const db = client.db("afterschool");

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

// GET all lessons
app.get("/lessons", async function (request, response) {
  try {
    const lessons = await db.collection("lesson").find({}).toArray();
    response.json(lessons);
  } catch (err) {
    response.status(500).json({ error: err.message });
  }
});

// POST a new order
app.post("/orders", async function (request, response) {
  try {
    const result = await db.collection("order").insertOne(request.body);
    response.json(result);
  } catch (err) {
    response.status(500).json({ error: err.message });
  }
});

// PUT - update any attribute(s) of one lesson
app.put("/lessons/:id", async function (request, response) {
  try {
    const result = await db.collection("lesson").updateOne(
      { _id: new ObjectId(request.params.id) },
      { $set: request.body }
    );
    response.json(result);
  } catch (err) {
    response.status(500).json({ error: err.message });
  }
});

// CHALLENGE: enrolment - how many spaces of a lesson have been bought
app.get("/enrolment/:lessonid", async function (request, response) {
  try {
    const lessonId = request.params.lessonid;

    // find every order that contains this lesson
    const orders = await db.collection("order")
      .find({ "lessons.lessonId": lessonId })
      .toArray();

    // add up the spaces bought for this lesson across those orders
    let total = 0;
    for (const order of orders) {
      for (const item of order.lessons) {
        if (item.lessonId === lessonId) {
          total += item.spaces;
        }
      }
    }

    response.json({ lessonId: lessonId, enrolment: total });
  } catch (err) {
    response.status(500).json({ error: err.message });
  }
});

// Anything not matched above
app.use(function (request, response) {
  response.status(404).json({ error: "Route not found" });
});

// Connect to MongoDB, then start the server
const port = process.env.PORT || 3000;
client.connect()
  .then(function () {
    console.log("Connected to MongoDB");
    app.listen(port, function () {
      console.log("Server running on port " + port);
    });
  })
  .catch(function (err) {
    console.error("Could not connect to MongoDB:", err);
  });