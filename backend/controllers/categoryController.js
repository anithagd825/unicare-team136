const Category = require('../models/Category');

exports.listCategories = async (req, res) => {
  const categories = await Category.find()
    .populate('defaultDepartment', 'name code')
    .sort({ name: 1 });
  res.json({ categories });
};

exports.createCategory = async (req, res) => {
  const category = await Category.create(req.body);
  const populated = await Category.findById(category._id).populate('defaultDepartment', 'name code');
  res.status(201).json({ message: 'Category created successfully.', category: populated });
};

exports.updateCategory = async (req, res) => {
  const { id } = req.params;
  const category = await Category.findByIdAndUpdate(id, req.body, { new: true, runValidators: true }).populate(
    'defaultDepartment',
    'name code'
  );
  if (!category) return res.status(404).json({ message: 'Category not found.' });
  res.json({ message: 'Category updated successfully.', category });
};
