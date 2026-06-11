const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()

const app  = express();
const port = `${process.env.PORT}`;
const uri  = `${process.env.MONGO_URI}`;

// ✅ Middleware MUST come before routes
app.use(cors({
  origin: process.env.FRONTEND_DOMAIN,
  credentials: true,
}));
app.use(express.json());

const client = new MongoClient(uri, {
  serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true }
});

async function run() {
  await client.connect();
  console.log('Connected to MongoDB');

  const db                   = client.db('adopt-a-pet-db');
  const petsCollection       = db.collection('pets');
  const petsRequestsCollection = db.collection('requests');

  // ── Pets ────────────────────────────────────────────────────────────────────

  app.get('/pets', async (req, res) => {
    try {
      const pets = await petsCollection.find({}).toArray();
      res.json(pets);
    } catch (err) {
      res.status(500).json({ message: 'Failed to fetch pets' });
    }
  });

  app.get('/pets/:id', async (req, res) => {
    try {
      const pet = await petsCollection.findOne({ _id: new ObjectId(req.params.id) });
      if (!pet) return res.status(404).json({ message: 'Pet not found' });
      res.json(pet);
    } catch {
      res.status(400).json({ message: 'Invalid ID format' });
    }
  });

  app.post('/add-pet', async (req, res) => {
    try {
      const result = await petsCollection.insertOne(req.body);
      res.status(201).json(result);
    } catch (err) {
      res.status(500).json({ message: 'Failed to add pet' });
    }
  });

  app.post('/requests', async (req, res) => {
    try {
      const existing = await petsRequestsCollection.findOne({ petId: req.body.petId });
      if (existing) return res.status(409).json({ message: 'Request already submitted for this pet.' });

      const result = await petsRequestsCollection.insertOne(req.body);
      res.status(201).json(result);
    } catch (err) {
      res.status(500).json({ message: 'Failed to submit request' });
    }
  });

  
  app.get('/requests', async (req, res) => {
    try {
      const filter = req.query.petId ? { petId: req.query.petId } : {};
      const requests = await petsRequestsCollection.find(filter).toArray();
      res.json(requests);
    } catch (err) {
      res.status(500).json({ message: 'Failed to fetch requests' });
    }
  });

  app.delete('/requests/:id', async (req, res) => {
    try {
      const result = await petsRequestsCollection.deleteOne({ _id: new ObjectId(req.params.id) });
      if (result.deletedCount === 0) return res.status(404).json({ message: 'Request not found' });
      res.json({ message: 'Request deleted' });
    } catch {
      res.status(400).json({ message: 'Invalid ID format' });
    }
  });


app.get('/pets/:id', async (req, res) => {
  try {
    const petId = req.params.id;

    const pet = await petsCollection.findOne({ _id: new ObjectId(petId) });
    if (!pet) return res.status(404).json({ error: "Pet not found" });

    const activeRequest = await petsRequestsCollection.findOne({ petId: petId.toString() });

    res.json({
      ...pet,
      hasActiveInquiry: !!activeRequest 
    });

  } catch (error) {
    console.error("Error fetching pet details:", error);
    res.status(500).json({ error: "Server error fetching pet details" });
  }
});


}


run().catch(console.error);

app.get('/', (req, res) => res.send('Welcome to the Adopt-a-Pet API!'));

app.listen(port, () => console.log(`Server running on port ${port}`));