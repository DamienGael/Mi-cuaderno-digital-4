const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'El nombre de la clase es requerido'],
    trim: true
  },
  subject: {
    type: String,
    required: [true, 'La materia es requerida'],
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  classCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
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
  students: [{
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    studentName: String,
    studentEmail: String,
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }]
});

const Class = mongoose.model('Class', classSchema);
module.exports = Class;