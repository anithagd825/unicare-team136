const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    studentId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    program: {
      type: String,
      required: true,
      trim: true,
      default: 'B.Tech Computer Science',
    },
    semester: {
      type: Number,
      min: 1,
      max: 12,
      default: 1,
    },
    batch: {
      type: String,
      trim: true,
      default: '2024-2028',
    },
    academicDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    facultyAdvisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    hostelResident: {
      type: Boolean,
      default: false,
    },
    hostelBlock: {
      type: String,
      trim: true,
      default: '',
    },
    transportUser: {
      type: Boolean,
      default: false,
    },
    transportRoute: {
      type: String,
      trim: true,
      default: '',
    },
    scholarshipStatus: {
      type: String,
      enum: ['None', 'Merit Scholarship', 'Need-Based Aid', 'Pending Renewal'],
      default: 'None',
    },
    guardianName: {
      type: String,
      trim: true,
      default: '',
    },
    guardianPhone: {
      type: String,
      trim: true,
      default: '',
    },
    supportNotes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
