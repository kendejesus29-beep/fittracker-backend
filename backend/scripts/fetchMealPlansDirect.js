const { MongoClient } = require('mongodb');

const uri = 'mongodb+srv://yosh:123@cluster0.d9icreh.mongodb.net/fittracker?retryWrites=true&w=majority';

(async () => {
  const client = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  try {
    await client.connect();
    console.log('Connected to MongoDB Atlas');
    const db = client.db('fittracker');
    const coll = db.collection('mealplans');
    const docs = await coll.find({}).toArray();
    if (!docs || docs.length === 0) {
      console.log('No documents found in fittracker.mealplans');
    } else {
      console.log(`Found ${docs.length} document(s):`);
      console.log(JSON.stringify(docs, null, 2));
    }
  } catch (err) {
    console.error('Error querying MongoDB:', err);
  } finally {
    await client.close();
    process.exit(0);
  }
})();
