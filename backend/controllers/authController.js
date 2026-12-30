import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import { generateToken } from '../utils/token.js';
import {
  validateStudentRegistration,
  validateLogin,
  validateProfileUpdate,
} from '../utils/validators.js';

/**
 * @desc    Register a new student account (never allows admin role)
 * @route   POST /api/auth/register
 * @access  Public
 */
export const registerStudent = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateStudentRegistration(req.body);

  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    res.status(409);
    throw new Error('An account with this email address already exists.');
  }

  // Security rule: public registration ALWAYS creates a student account.
  const user = await User.create({
    name: data.name,
    email: data.email,
    password: data.password,
    role: 'student',
    college: data.college,
    course: data.course,
    branch: data.branch,
    graduationYear: data.graduationYear,
    currentYearOfStudy: data.currentYearOfStudy,
    interests: data.interests,
  });

  const token = generateToken(user);

  res.status(201).json({
    success: true,
    message: 'Student account created successfully.',
    token,
    user: user.toJSON(),
  });
});

/**
 * @desc    Authenticate user (student or admin) and issue JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateLogin(req.body);

  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  const user = await User.findOne({ email: data.email }).select('+password');
  if (!user) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }

  const isPasswordMatch = await user.comparePassword(data.password);
  if (!isPasswordMatch) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }

  const token = generateToken(user);

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: user.toJSON(),
  });
});

/**
 * @desc    Logout current user (stateless JWT acknowledgement)
 * @route   POST /api/auth/logout
 * @access  Public
 */
export const logout = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully. Please clear your client token.',
  });
});

/**
 * @desc    Get currently authenticated user
 * @route   GET /api/auth/me (and GET /api/users/me)
 * @access  Private
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
});

/**
 * @desc    Update authenticated user's profile fields (blocks role/email/password)
 * @route   PUT /api/auth/profile (and PUT /api/users/me)
 * @access  Private
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateProfileUpdate(req.body);

  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  if (Object.keys(data).length === 0) {
    res.status(400);
    throw new Error('No valid profile fields provided to update.');
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: data },
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    res.status(404);
    throw new Error('User account not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: updatedUser.toJSON(),
  });
});
