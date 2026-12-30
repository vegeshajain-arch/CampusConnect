import { YEARS_OF_STUDY } from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeString = (value) => (typeof value === 'string' ? value.trim() : '');

const normalizeInterests = (value) => {
  if (!Array.isArray(value)) return [];
  const unique = new Set(
    value
      .filter((item) => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean)
  );
  return Array.from(unique).slice(0, 20);
};

export const validateStudentRegistration = (body = {}) => {
  const errors = [];

  const name = normalizeString(body.name);
  const email = normalizeString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const college = normalizeString(body.college);
  const course = normalizeString(body.course);
  const branch = normalizeString(body.branch);
  const interests = normalizeInterests(body.interests);

  let graduationYear = null;
  if (body.graduationYear !== undefined && body.graduationYear !== null && body.graduationYear !== '') {
    const parsedYear = Number(body.graduationYear);
    if (!Number.isInteger(parsedYear) || parsedYear < 2020 || parsedYear > 2040) {
      errors.push('Graduation year must be a valid year between 2020 and 2040.');
    } else {
      graduationYear = parsedYear;
    }
  }

  let currentYearOfStudy = '';
  if (body.currentYearOfStudy !== undefined && body.currentYearOfStudy !== null && body.currentYearOfStudy !== '') {
    const yearValue = normalizeString(body.currentYearOfStudy);
    if (!YEARS_OF_STUDY.includes(yearValue)) {
      errors.push(`Current year of study must be one of: ${YEARS_OF_STUDY.join(', ')}.`);
    } else {
      currentYearOfStudy = yearValue;
    }
  }

  if (name.length < 2) {
    errors.push('Full name must be at least 2 characters.');
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push('Please provide a valid email address.');
  }
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      name,
      email,
      password,
      college,
      course,
      branch,
      graduationYear,
      currentYearOfStudy,
      interests,
    },
  };
};

export const validateLogin = (body = {}) => {
  const errors = [];
  const email = normalizeString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(email)) {
    errors.push('Please provide a valid email address.');
  }
  if (!password) {
    errors.push('Password is required.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: { email, password },
  };
};

export const validateProfileUpdate = (body = {}) => {
  const errors = [];
  const updates = {};

  if (body.name !== undefined) {
    const name = normalizeString(body.name);
    if (name.length < 2) {
      errors.push('Full name must be at least 2 characters.');
    } else if (name.length > 100) {
      errors.push('Full name cannot exceed 100 characters.');
    } else {
      updates.name = name;
    }
  }

  if (body.college !== undefined) {
    const college = normalizeString(body.college);
    if (college.length > 150) {
      errors.push('College name cannot exceed 150 characters.');
    } else {
      updates.college = college;
    }
  }

  if (body.course !== undefined) {
    const course = normalizeString(body.course);
    if (course.length > 100) {
      errors.push('Course cannot exceed 100 characters.');
    } else {
      updates.course = course;
    }
  }

  if (body.branch !== undefined) {
    const branch = normalizeString(body.branch);
    if (branch.length > 100) {
      errors.push('Branch cannot exceed 100 characters.');
    } else {
      updates.branch = branch;
    }
  }

  if (body.graduationYear !== undefined) {
    if (body.graduationYear === null || body.graduationYear === '') {
      updates.graduationYear = null;
    } else {
      const parsedYear = Number(body.graduationYear);
      if (!Number.isInteger(parsedYear) || parsedYear < 2020 || parsedYear > 2040) {
        errors.push('Graduation year must be a valid year between 2020 and 2040.');
      } else {
        updates.graduationYear = parsedYear;
      }
    }
  }

  if (body.currentYearOfStudy !== undefined) {
    if (body.currentYearOfStudy === null || body.currentYearOfStudy === '') {
      updates.currentYearOfStudy = '';
    } else {
      const yearValue = normalizeString(body.currentYearOfStudy);
      if (!YEARS_OF_STUDY.includes(yearValue)) {
        errors.push(`Current year of study must be one of: ${YEARS_OF_STUDY.join(', ')}.`);
      } else {
        updates.currentYearOfStudy = yearValue;
      }
    }
  }

  if (body.interests !== undefined) {
    if (!Array.isArray(body.interests)) {
      errors.push('Interests must be an array of strings.');
    } else {
      updates.interests = normalizeInterests(body.interests);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: updates,
  };
};
