require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');

const hubs = [
  {
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Delhi North Hub',
    city: 'Delhi',
    pincode: '110001',
    isOperational: true,
  },
  {
    name: 'Chennai South Hub',
    city: 'Chennai',
    pincode: '600001',
    isOperational: false,
  },
];

const seedHubs = async () => {
  try {
    await connectDB();

    for (const hub of hubs) {
      // Insert only when this name + city does not already exist.
      await Hub.updateOne(
        { name: hub.name, city: hub.city },
        { $setOnInsert: hub },
        { upsert: true }
      );
    }

    const savedHubs = await Hub.find().select('name city pincode isOperational');
    console.log(`Seed complete. Hubs in collection: ${savedHubs.length}`);
    savedHubs.forEach((hub) => {
      console.log(`- ${hub.name}, ${hub.city} (${hub.pincode}) operational=${hub.isOperational}`);
    });
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  }
};

seedHubs();
