process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.MONGODB_URI = 'mongodb://localhost:27017/job_application_portal_test';

const request = require('supertest');

jest.mock('../src/models/Job', () => ({
  JOB_TYPES: ['full-time', 'part-time', 'internship', 'contract', 'remote'],
  Job: {
    find: jest.fn(),
    countDocuments: jest.fn(),
    findOne: jest.fn(),
  },
}));

const { Job } = require('../src/models/Job');
const app = require('../src/app');

describe('Jobs Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/v1/jobs returns paginated active jobs', async () => {
    const sampleJobs = [
      {
        _id: '507f1f77bcf86cd799439021',
        title: 'Node.js Developer Intern',
        company: 'Potenz Technology',
        location: 'Ahmedabad, India',
        jobType: 'internship',
        isActive: true,
      },
    ];

    const limitMock = jest.fn().mockResolvedValue(sampleJobs);
    const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
    const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
    Job.find.mockReturnValue({ sort: sortMock });
    Job.countDocuments.mockResolvedValue(1);

    const res = await request(app).get('/api/v1/jobs?search=Node.js&page=1&limit=10');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.jobs).toHaveLength(1);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });
  });

  test('GET /api/v1/jobs/:id validates ObjectId format and handles missing jobs', async () => {
    const invalidRes = await request(app).get('/api/v1/jobs/not-a-valid-id');
    expect(invalidRes.status).toBe(400);

    Job.findOne.mockResolvedValue(null);
    const notFoundRes = await request(app).get('/api/v1/jobs/507f1f77bcf86cd799439021');
    expect(notFoundRes.status).toBe(404);

    Job.findOne.mockResolvedValue({
      _id: '507f1f77bcf86cd799439021',
      title: 'Node.js Developer Intern',
      company: 'Potenz Technology',
    });
    const okRes = await request(app).get('/api/v1/jobs/507f1f77bcf86cd799439021');
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.job.title).toBe('Node.js Developer Intern');
  });
});
