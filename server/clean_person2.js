const mongoose = require('mongoose');
require('dotenv').config();

async function clean() {
  const uri = process.env.MONGODB_URI && !process.env.MONGODB_URI.includes('xxxxx')
    ? process.env.MONGODB_URI
    : 'mongodb://127.0.0.1:27017/studysync';
  await mongoose.connect(uri);
  const User = require('./models/User');
  const Reliability = require('./models/Reliability');
  const Session = require('./models/Session');

  const p2Users = await User.find({
    $or: [
      { name: { $regex: 'Person 2', $options: 'i' } },
      { email: { $regex: 'person2', $options: 'i' } }
    ]
  });

  console.log('Found Person 2 users:', p2Users.map(u => ({ id: u._id, name: u.name, email: u.email })));

  for (const u of p2Users) {
    await Reliability.deleteMany({ user: u._id });
    await Session.deleteMany({ participants: u._id });
    await User.findByIdAndDelete(u._id);
    console.log(`Deleted user: ${u.name} (${u._id})`);
  }

  const remaining = await User.find({}, 'name email');
  console.log('Remaining users in database:');
  remaining.forEach(r => console.log(`- ${r.name} (${r.email})`));

  await mongoose.disconnect();
}

clean().catch(console.error);
