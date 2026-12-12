const FAQ = require('../models/FAQ');
const SystemSetting = require('../models/SystemSetting');
const ContactMessage = require('../models/ContactMessage');

exports.listFaqs = async (req, res) => {
  const faqs = await FAQ.find({ isPublished: true }).populate('department', 'name code').sort({ createdAt: -1 });
  res.json({ faqs });
};

exports.createFaq = async (req, res) => {
  const faq = await FAQ.create(req.body);
  res.status(201).json({ faq });
};

exports.listSettings = async (req, res) => {
  const settings = await SystemSetting.find().sort({ key: 1 });
  res.json({ settings });
};

exports.upsertSetting = async (req, res) => {
  const { key, value, label, description } = req.body;
  const setting = await SystemSetting.findOneAndUpdate(
    { key },
    { key, value, label, description, updatedBy: req.user._id },
    { new: true, upsert: true }
  );
  res.json({ message: 'Setting saved.', setting });
};

exports.submitContact = async (req, res) => {
  const { name, email, subject, message } = req.body;
  const contact = await ContactMessage.create({ name, email, subject, message });
  res.status(201).json({ message: 'Thank you for contacting UniCare. Our support team will respond shortly.', contact });
};
