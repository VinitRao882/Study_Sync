const mongoose = require('mongoose');
const User = require('./models/User');
const Reliability = require('./models/Reliability');
require('dotenv').config();

async function cleanDummyPersonnel() {
  const localURI = 'mongodb://127.0.0.1:27017/studysync';
  await mongoose.connect(localURI);

  const dummyEmails = [
    'alex.j@university.edu',
    'sarah.j@university.edu',
    'david.c@university.edu',
    'maya.p@university.edu',
    'elena.r@university.edu',
    'jordan.s@university.edu',
    'tyler.m@university.edu'
  ];

  const dummyUsers = await User.find({ email: { $in: dummyEmails } });
  const dummyIds = dummyUsers.map(u => u._id);

  await Reliability.deleteMany({ user: { $in: dummyIds } });
  const result = await User.deleteMany({ _id: { $in: dummyIds } });

  console.log(`Deleted ${result.deletedCount} dummy personnel records.`);

  const remaining = await User.find({}).populate('reliability');
  console.log('Active Real Users:');
  remaining.forEach(u => {
    console.log(` - ${u.name} (${u.email}) | Score: ${u.reliability?.score || 70} | Subject: ${u.subject}`);
  });

  process.exit(0);
}

cleanDummyPersonnel();
