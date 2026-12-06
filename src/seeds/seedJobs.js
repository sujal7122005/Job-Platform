const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { Job } = require('../models/Job');

const SAMPLE_JOBS = [
  {
    title: 'Node.js Developer Intern',
    company: 'Potenz Technology',
    location: 'Ahmedabad, India',
    jobType: 'internship',
    salaryRange: '₹12,000 - ₹18,000 / month',
    description:
      'Build RESTful APIs using Node.js, Express.js, and MongoDB. Collaborate with senior backend engineers on authentication, file handling, and database modeling.',
    requirements: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Git'],
    isActive: true,
  },
  {
    title: 'Backend Engineer (Node.js)',
    company: 'CloudStack Labs',
    location: 'Remote',
    jobType: 'remote',
    salaryRange: '₹6,00,000 - ₹9,00,000 / year',
    description:
      'Design and scale backend microservices, implement JWT authentication, and optimize MongoDB queries for high-traffic web applications.',
    requirements: ['Node.js', 'Express.js', 'MongoDB', 'Redis', 'Docker'],
    isActive: true,
  },
  {
    title: 'Junior Full Stack Developer',
    company: 'NexaSoft Solutions',
    location: 'Bengaluru, India',
    jobType: 'full-time',
    salaryRange: '₹5,00,000 - ₹7,50,000 / year',
    description:
      'Work across the MERN stack to deliver customer-facing portals, API integrations, and automated test suites.',
    requirements: ['JavaScript', 'Node.js', 'React', 'MongoDB', 'REST APIs'],
    isActive: true,
  },
  {
    title: 'Express.js API Developer',
    company: 'FinEdge Systems',
    location: 'Mumbai, India',
    jobType: 'full-time',
    salaryRange: '₹7,00,000 - ₹10,00,000 / year',
    description:
      'Develop secure financial data APIs with strict input validation, rate limiting, and audit logging.',
    requirements: ['Node.js', 'Express.js', 'PostgreSQL', 'MongoDB', 'Security'],
    isActive: true,
  },
  {
    title: 'Software Engineering Intern',
    company: 'BrightWave Tech',
    location: 'Pune, India',
    jobType: 'internship',
    salaryRange: '₹15,000 - ₹20,000 / month',
    description:
      'Assist the platform team in building internal developer tools, automated seed scripts, and API documentation.',
    requirements: ['JavaScript', 'Node.js', 'Git', 'Postman'],
    isActive: true,
  },
  {
    title: 'Backend Developer (Part-Time)',
    company: 'ScaleUp Studio',
    location: 'Remote',
    jobType: 'part-time',
    salaryRange: '₹25,000 - ₹35,000 / month',
    description:
      'Maintain and extend Express.js REST endpoints, cloud media uploads, and automated Jest integration tests.',
    requirements: ['Node.js', 'Express.js', 'Cloudinary', 'Jest'],
    isActive: true,
  },
  {
    title: 'API Integration Specialist',
    company: 'DataBridge Analytics',
    location: 'Hyderabad, India',
    jobType: 'contract',
    salaryRange: '₹45,000 - ₹65,000 / month',
    description:
      'Build reliable third-party webhook processors, REST connectors, and data synchronization services in Node.js.',
    requirements: ['Node.js', 'REST APIs', 'Webhooks', 'MongoDB'],
    isActive: true,
  },
  {
    title: 'MERN Stack Trainee',
    company: 'CodeCraft Digital',
    location: 'Surat, India',
    jobType: 'internship',
    salaryRange: '₹10,000 - ₹15,000 / month',
    description:
      'Learn production Node.js workflows while contributing to real client dashboards and REST APIs.',
    requirements: ['HTML/CSS', 'JavaScript', 'Node.js', 'MongoDB'],
    isActive: true,
  },
];

async function seedJobs() {
  await connectDB(env.mongodbUri);

  const operations = SAMPLE_JOBS.map((job) => ({
    updateOne: {
      filter: { title: job.title, company: job.company },
      update: { $setOnInsert: job },
      upsert: true,
    },
  }));

  const result = await Job.bulkWrite(operations);
  console.log(
    `Seed complete: ${result.upsertedCount} new jobs inserted, ${SAMPLE_JOBS.length - result.upsertedCount} already existed.`
  );
}

seedJobs()
  .then(() => disconnectDB())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error('Failed to seed sample jobs:', err);
    await disconnectDB();
    process.exit(1);
  });
