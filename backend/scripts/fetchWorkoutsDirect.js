const { MongoClient } = require("mongodb");

const uri =
  "mongodb+srv://yosh:123@cluster0.d9icreh.mongodb.net/fittracker?retryWrites=true&w=majority";

(async () => {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    console.log("Connected to MongoDB Atlas");

    const db = client.db("fittracker");
    const coll = db.collection("workouts");

    const docs = await coll.find({}).toArray();

    if (!docs || docs.length === 0) {
      console.log("No workouts found in fittracker.workouts");
    } else {
      console.log(`Found ${docs.length} workout(s):`);
      console.log(JSON.stringify(docs, null, 2));
    }
  } catch (err) {
    console.error("Error querying MongoDB:", err);
  } finally {
    await client.close();
    process.exit(0);
  }
})();

