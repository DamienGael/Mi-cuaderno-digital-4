const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'El título es requerido'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'La descripción es requerida']
  },
  dueDate: {
    type: Date,
    required: [true, 'La fecha de entrega es requerida']
  },
  points: {
    type: Number,
    default: 100,
    min: 0,
    max: 1000
  },
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true
  },
  professorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  professorName: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  submissions: [{
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    studentName: String,
    comment: {
      type: String,
      default: ''
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    filePath: String,
    fileName: String,
    graded: {
      type: Boolean,
      default: false
    },
    grade: {
      type: Number,
      min: 0,
      max: 100
    },
    feedback: String
  }]
});

const Task = mongoose.model('Task', taskSchema);
module.exports = Task;