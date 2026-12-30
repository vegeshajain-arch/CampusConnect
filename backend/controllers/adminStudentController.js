import User, { YEARS_OF_STUDY } from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/opportunityValidators.js';

/**
 * @desc    List registered student accounts for admin management view
 * @route   GET /api/admin/students
 * @access  Admin
 */
export const listStudents = asyncHandler(async (req, res) => {
  const pageRaw = req.query.page !== undefined ? Number(req.query.page) : 1;
  const limitRaw = req.query.limit !== undefined ? Number(req.query.limit) : 15;

  if (!Number.isInteger(pageRaw) || pageRaw < 1 || pageRaw > 10000) {
    res.status(400);
    throw new Error('Page must be a positive integer.');
  }
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 50) {
    res.status(400);
    throw new Error('Limit must be an integer between 1 and 50.');
  }

  const filter = { role: 'student' };

  if (typeof req.query.yearOfStudy === 'string' && req.query.yearOfStudy.trim()) {
    const yearValue = req.query.yearOfStudy.trim();
    if (yearValue === 'unspecified') {
      filter.$or = [
        { currentYearOfStudy: '' },
        { currentYearOfStudy: null },
        { currentYearOfStudy: { $exists: false } },
      ];
    } else if (YEARS_OF_STUDY.includes(yearValue)) {
      filter.currentYearOfStudy = yearValue;
    } else {
      res.status(400);
      throw new Error(
        `Invalid yearOfStudy filter. Must be one of: ${YEARS_OF_STUDY.join(', ')}, unspecified.`
      );
    }
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safe = escapeRegex(req.query.search.trim().slice(0, 100));
    const searchClause = [
      { name: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
      { branch: { $regex: safe, $options: 'i' } },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const skip = (pageRaw - 1) * limitRaw;

  const [students, total, yearBreakdownAgg] = await Promise.all([
    User.find(filter)
      .select('name email college course branch graduationYear currentYearOfStudy interests createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitRaw)
      .lean(),
    User.countDocuments(filter),
    User.aggregate([
      { $match: { role: 'student' } },
      {
        $group: {
          _id: { $ifNull: ['$currentYearOfStudy', ''] },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const breakdownMap = new Map(yearBreakdownAgg.map((row) => [row._id || '', row.count]));
  const yearBreakdown = YEARS_OF_STUDY.map((year) => ({
    year,
    count: breakdownMap.get(year) || 0,
  }));
  const unspecifiedCount = breakdownMap.get('') || 0;

  const totalPages = Math.ceil(total / limitRaw) || 1;

  res.status(200).json({
    success: true,
    students: students.map((s) => ({
      ...s,
      currentYearOfStudy: s.currentYearOfStudy || '',
    })),
    yearBreakdown,
    unspecifiedCount,
    pagination: {
      page: pageRaw,
      limit: limitRaw,
      total,
      totalPages,
      hasNextPage: pageRaw < totalPages,
      hasPrevPage: pageRaw > 1,
    },
  });
});
