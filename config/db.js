const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB Atlas connected');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    // Retry after 5s instead of crashing (important for Render)
    setTimeout(connectDB, 5000);
  }
};

module.exports = connectDB;
