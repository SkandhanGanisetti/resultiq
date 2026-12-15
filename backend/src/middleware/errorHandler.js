import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || undefined;

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired. Please log in again';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (err.code === '23505') {
    // PostgreSQL unique violation
    statusCode = 409;
    const constraint = err.constraint || '';
    if (constraint.includes('enrollment_no')) {
      message = 'A student with this enrollment number already exists';
    } else if (constraint.includes('students_email')) {
      message = 'A student with this email already exists';
    } else if (constraint.includes('users_username')) {
      message = 'A login account with this username already exists';
    } else if (constraint.includes('departments_name')) {
      message = 'A department with this name already exists';
    } else if (constraint.includes('departments_code')) {
      message = 'A department with this code already exists';
    } else if (constraint.includes('subjects_code')) {
      message = 'A subject with this code already exists';
    } else if (constraint.includes('exams_name')) {
      message = 'An exam with this name, academic year and semester already exists';
    } else if (constraint.includes('exam_subjects_exam_id_subject_id')) {
      message = 'This subject is already added to the exam';
    } else {
      message = 'A record with this value already exists';
    }
  } else if (err.code === '23503' || err.code === '23001') {
    // PostgreSQL foreign key / restrict violation
    statusCode = 409;
    message = 'This record is linked to other data, or refers to something that does not exist';
  } else if (err.code === '23514') {
    // PostgreSQL check violation (for example marks above the maximum)
    statusCode = 400;
    message = 'One of the values is not allowed (check marks, ranges and dates)';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON in request body';
  }

  if (statusCode >= 500) {
    console.error(err);
    if (env.nodeEnv === 'production') message = 'Internal server error';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(env.nodeEnv !== 'production' && statusCode >= 500 && { stack: err.stack }),
  });
};
