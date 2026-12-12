const { getNextSequence } = require('../models/Counter');

async function generateCaseId() {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`case_${year}`);
  return `UC-${year}-${String(seq).padStart(4, '0')}`;
}

async function generateStudentId() {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`student_${year}`);
  return `STU-${year}-${String(seq).padStart(3, '0')}`;
}

module.exports = { generateCaseId, generateStudentId };
