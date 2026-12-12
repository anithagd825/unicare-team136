const path = require('path');
const fs = require('fs');
const Document = require('../models/Document');
const Case = require('../models/Case');
const CaseHistory = require('../models/CaseHistory');
const { canViewCase } = require('../middleware/rbac');
const { ROLES } = require('../config/constants');
const { createNotification } = require('../services/notificationService');
const { uploadDir } = require('../middleware/upload');

exports.uploadDocuments = async (req, res) => {
  const { caseId } = req.params;
  const { documentType = 'supporting_evidence' } = req.body;

  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });

  const allowed = await canViewCase(req.user, caseDoc);
  if (!allowed) return res.status(403).json({ message: 'Not authorized to upload files to this case.' });

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: 'Please attach at least one valid file.' });
  }

  const createdDocs = await Document.insertMany(
    req.files.map((file) => ({
      case: caseDoc._id,
      uploadedBy: req.user._id,
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      url: `/api/documents/${file.filename}/file`,
      documentType,
      isConfidential: caseDoc.isConfidential,
    }))
  );

  await CaseHistory.create({
    case: caseDoc._id,
    actor: req.user._id,
    actorRole: req.user.role,
    department: req.user.department?._id || caseDoc.primaryDepartment,
    action: 'Documents Uploaded',
    newValue: `${createdDocs.length} file(s)`,
    details: createdDocs.map((d) => d.originalName).join(', '),
    visibility: caseDoc.isConfidential ? 'counsellor_only' : 'all_authorized',
  });

  res.status(201).json({ message: 'Documents uploaded successfully.', documents: createdDocs });
};

exports.listDocumentsForVerification = async (req, res) => {
  const filter = { isConfidential: false };
  if (req.query.verificationStatus) {
    filter.verificationStatus = req.query.verificationStatus;
  }

  const documents = await Document.find(filter)
    .populate({
      path: 'case',
      select: 'caseId title category status student',
      populate: { path: 'student', select: 'name email' },
    })
    .populate('uploadedBy', 'name email role')
    .populate('verifiedBy', 'name role')
    .sort({ createdAt: -1 });

  res.json({ documents });
};

exports.verifyDocument = async (req, res) => {
  const { id } = req.params;
  const { verificationStatus, verificationNotes = '' } = req.body;

  if (!['verified', 'rejected'].includes(verificationStatus)) {
    return res.status(400).json({ message: 'Status must be verified or rejected.' });
  }

  const doc = await Document.findById(id).populate('case');
  if (!doc) return res.status(404).json({ message: 'Document not found.' });
  if (doc.isConfidential && req.user.role !== ROLES.COUNSELLOR) {
    return res.status(403).json({ message: 'Cannot verify confidential counselling documents.' });
  }

  doc.verificationStatus = verificationStatus;
  doc.verifiedBy = req.user._id;
  doc.verifiedAt = new Date();
  doc.verificationNotes = verificationNotes;
  await doc.save();

  if (doc.case) {
    await CaseHistory.create({
      case: doc.case._id,
      actor: req.user._id,
      actorRole: req.user.role,
      department: req.user.department?._id || null,
      action: `Document ${verificationStatus === 'verified' ? 'Verified' : 'Rejected'}`,
      newValue: doc.originalName,
      details: verificationNotes || `Document ${doc.originalName} marked ${verificationStatus}.`,
      visibility: 'all_authorized',
    });

    await createNotification({
      recipient: doc.case.student,
      title: `Document ${verificationStatus}: ${doc.case.caseId}`,
      message: `${doc.originalName} was ${verificationStatus} by ${req.user.name}.`,
      type: 'case_updated',
      relatedCase: doc.case._id,
      actionUrl: `/cases/${doc.case._id}`,
    });
  }

  res.json({ message: `Document ${verificationStatus}.`, document: doc });
};

exports.downloadDocument = async (req, res) => {
  const { id } = req.params;
  const doc = await Document.findById(id).populate('case');
  if (!doc) return res.status(404).json({ message: 'Document not found.' });

  if (doc.case) {
    const allowed = await canViewCase(req.user, doc.case);
    if (!allowed) return res.status(403).json({ message: 'Access denied to this document.' });
  }

  const filePath = path.join(uploadDir, doc.storedName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'File no longer exists on server.' });
  }

  res.download(filePath, doc.originalName);
};
