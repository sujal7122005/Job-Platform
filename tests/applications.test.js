process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.MONGODB_URI = 'mongodb://localhost:27017/job_application_portal_test';
process.env.MAX_FILE_SIZE_MB = '5';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { Readable } = require('stream');

jest.mock('../src/models/User', () => ({
  findById: jest.fn(),
}));

jest.mock('../src/models/Job', () => ({
  JOB_TYPES: ['full-time', 'part-time', 'internship', 'contract', 'remote'],
  Job: {
    findOne: jest.fn(),
  },
}));

jest.mock('../src/models/Application', () => ({
  APPLICATION_STATUSES: ['submitted', 'under_review', 'shortlisted', 'rejected', 'withdrawn'],
  Application: {
    findOne: jest.fn(),
    findOneAndDelete: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    create: jest.fn(),
  },
}));

jest.mock('../src/services/storage.service', () => ({
  uploadResumeBuffer: jest.fn(),
  deleteResumeByPublicId: jest.fn().mockResolvedValue(undefined),
  fetchResumeStream: jest.fn(),
}));

const User = require('../src/models/User');
const { Job } = require('../src/models/Job');
const { Application } = require('../src/models/Application');
const storageService = require('../src/services/storage.service');
const app = require('../src/app');

const CANDIDATE_ID = '507f1f77bcf86cd799439011';
const JOB_ID = '507f1f77bcf86cd799439021';
const APP_ID = '507f1f77bcf86cd799439031';

const authToken = jwt.sign(
  { sub: CANDIDATE_ID, email: 'sujal@example.com' },
  process.env.JWT_SECRET
);

const sampleResume = {
  url: 'https://res.cloudinary.com/demo/raw/upload/v1/job-portal/resumes/resume.pdf',
  publicId: 'job-portal/resumes/resume.pdf',
  originalName: 'sujal-resume.pdf',
  mimeType: 'application/pdf',
  size: 1024,
};

describe('Resume Upload & Job Application Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST /api/v1/users/resume uploads a PDF via Multer to Cloudinary and cleans up old resume', async () => {
    const userDoc = {
      _id: CANDIDATE_ID,
      email: 'sujal@example.com',
      resume: { publicId: 'job-portal/resumes/old-resume.pdf' },
      save: jest.fn().mockResolvedValue(true),
    };
    User.findById.mockResolvedValue(userDoc);
    storageService.uploadResumeBuffer.mockResolvedValue(sampleResume);

    const res = await request(app)
      .post('/api/v1/users/resume')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('resume', Buffer.from('%PDF-1.4 mock content'), {
        filename: 'sujal-resume.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.resume.url).toBe(sampleResume.url);
    expect(storageService.uploadResumeBuffer).toHaveBeenCalledTimes(1);
    expect(storageService.deleteResumeByPublicId).toHaveBeenCalledWith(
      'job-portal/resumes/old-resume.pdf'
    );
  });

  test('POST /api/v1/users/resume accepts .pdf when Postman sends application/octet-stream', async () => {
    const userDoc = {
      _id: CANDIDATE_ID,
      email: 'sujal@example.com',
      resume: null,
      save: jest.fn().mockResolvedValue(true),
    };
    User.findById.mockResolvedValue(userDoc);
    storageService.uploadResumeBuffer.mockResolvedValue(sampleResume);

    const res = await request(app)
      .post('/api/v1/users/resume')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('resume', Buffer.from('%PDF-1.4 mock content'), {
        filename: 'sujal-resume.pdf',
        contentType: 'application/octet-stream',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('POST /api/v1/users/resume rejects unsupported file types', async () => {
    User.findById.mockResolvedValue({ _id: CANDIDATE_ID, resume: null });

    const res = await request(app)
      .post('/api/v1/users/resume')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('resume', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(storageService.uploadResumeBuffer).not.toHaveBeenCalled();
  });

  test('GET /api/v1/users/resume?download=true streams resume with 200 and Content-Disposition', async () => {
    User.findById
      .mockResolvedValueOnce({ _id: CANDIDATE_ID })
      .mockReturnValueOnce({
        select: jest.fn().mockResolvedValue({ resume: sampleResume }),
      });

    storageService.fetchResumeStream.mockResolvedValue({
      stream: Readable.from([Buffer.from('%PDF-1.4 file bytes')]),
      contentType: 'application/pdf',
      contentLength: '19',
    });

    const res = await request(app)
      .get('/api/v1/users/resume?download=true')
      .set('Cookie', [`token=${authToken}`]);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['content-disposition']).toContain('attachment; filename="sujal-resume.pdf"');
  });

  test('POST /api/v1/applications requires a resume when candidate has none saved', async () => {
    User.findById.mockResolvedValue({ _id: CANDIDATE_ID, resume: null });
    Job.findOne.mockResolvedValue({ _id: JOB_ID, isActive: true });
    Application.findOne.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ jobId: JOB_ID, coverLetter: 'Excited to apply!' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/applications prevents duplicate applications with 409', async () => {
    User.findById.mockResolvedValue({ _id: CANDIDATE_ID, resume: sampleResume });
    Job.findOne.mockResolvedValue({ _id: JOB_ID, isActive: true });
    Application.findOne.mockResolvedValue({ _id: APP_ID });

    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ jobId: JOB_ID });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/applications submits application using saved Cloudinary resume', async () => {
    User.findById.mockResolvedValue({ _id: CANDIDATE_ID, resume: sampleResume });
    Job.findOne.mockResolvedValue({ _id: JOB_ID, isActive: true });
    Application.findOne.mockResolvedValue(null);

    const createdApp = {
      _id: APP_ID,
      candidate: CANDIDATE_ID,
      job: { _id: JOB_ID, title: 'Node.js Developer Intern', company: 'Potenz Technology' },
      resume: sampleResume,
      status: 'submitted',
      populate: jest.fn().mockResolvedValue(true),
    };
    Application.create.mockResolvedValue(createdApp);

    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ jobId: JOB_ID, coverLetter: 'Looking forward to contributing!' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.application.status).toBe('submitted');
  });

  test('GET /api/v1/applications lists candidate submitted applications', async () => {
    User.findById.mockResolvedValue({ _id: CANDIDATE_ID });

    const limitMock = jest.fn().mockResolvedValue([
      {
        _id: APP_ID,
        status: 'submitted',
        job: { _id: JOB_ID, title: 'Node.js Developer Intern', company: 'Potenz Technology' },
      },
    ]);
    const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
    const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
    const populateMock = jest.fn().mockReturnValue({ sort: sortMock });
    Application.find.mockReturnValue({ populate: populateMock });
    Application.countDocuments.mockResolvedValue(1);

    const res = await request(app)
      .get('/api/v1/applications')
      .set('Cookie', [`token=${authToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.data.applications).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
  });

  test('PATCH /api/v1/applications/:id/withdraw removes own application from database', async () => {
    User.findById.mockResolvedValue({ _id: CANDIDATE_ID });

    const deletedApp = {
      _id: APP_ID,
      candidate: CANDIDATE_ID,
      status: 'submitted',
    };
    Application.findOneAndDelete.mockReturnValue({
      populate: jest.fn().mockResolvedValue(deletedApp),
    });

    const res = await request(app)
      .patch(`/api/v1/applications/${APP_ID}/withdraw`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Application.findOneAndDelete).toHaveBeenCalledWith({
      _id: APP_ID,
      candidate: CANDIDATE_ID,
    });
  });
});
