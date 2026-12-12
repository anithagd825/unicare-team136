const Department = require('../models/Department');
const Case = require('../models/Case');
const User = require('../models/User');
const { OPEN_CASE_STATUSES } = require('../config/constants');

exports.listDepartments = async (req, res) => {
  const departments = await Department.find()
    .populate('headOfDepartment', 'name email')
    .sort({ name: 1 });

  // Attach live case counts per department (excluding confidential details)
  const counts = await Case.aggregate([
    {
      $group: {
        _id: '$primaryDepartment',
        totalCases: { $sum: 1 },
        openCases: {
          $sum: { $cond: [{ $in: ['$status', OPEN_CASE_STATUSES] }, 1, 0] },
        },
        resolvedCases: {
          $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
        },
      },
    },
  ]);

  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c]));
  const staffCounts = await User.aggregate([
    { $match: { isActive: true, department: { $ne: null }, role: { $ne: 'STUDENT' } } },
    { $group: { _id: '$department', staffCount: { $sum: 1 } } },
  ]);
  const staffMap = Object.fromEntries(staffCounts.map((s) => [String(s._id), s.staffCount]));

  const enriched = departments.map((d) => {
    const stat = countMap[String(d._id)] || { totalCases: 0, openCases: 0, resolvedCases: 0 };
    return {
      ...d.toObject(),
      metrics: {
        totalCases: stat.totalCases,
        openCases: stat.openCases,
        resolvedCases: stat.resolvedCases,
        staffCount: staffMap[String(d._id)] || 0,
      },
    };
  });

  res.json({ departments: enriched });
};

exports.createDepartment = async (req, res) => {
  const { name, code, description, headOfDepartment, categoriesHandled, contactEmail, slaHours, isConfidentialUnit } = req.body;
  const dept = await Department.create({
    name,
    code: code.toUpperCase(),
    description,
    headOfDepartment: headOfDepartment || null,
    categoriesHandled: categoriesHandled || [],
    contactEmail: contactEmail || '',
    slaHours: Number(slaHours) || 48,
    isConfidentialUnit: Boolean(isConfidentialUnit),
  });
  res.status(201).json({ message: 'Department created successfully.', department: dept });
};

exports.updateDepartment = async (req, res) => {
  const { id } = req.params;
  const dept = await Department.findByIdAndUpdate(id, req.body, { new: true, runValidators: true }).populate(
    'headOfDepartment',
    'name email'
  );
  if (!dept) return res.status(404).json({ message: 'Department not found.' });
  res.json({ message: 'Department updated successfully.', department: dept });
};
