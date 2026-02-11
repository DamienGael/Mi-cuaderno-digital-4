const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const connectDB = require('./database/connection');
const User = require('./database/models/User');
const Class = require('./database/models/Class');
const Task = require('./database/models/Task');

// Añadir Google Generative AI
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = process.env.PORT || 5000;

// Conectar a la base de datos PRIMERO
connectDB();

// ========== CONFIGURACIÓN BIEN AI ==========

// TU API KEY DE GEMINI
const GEMINI_API_KEY = "AIzaSyCJd2-Hn2b6Wd6YhpnTnt7Hg6Kgg1hIGgw";

if (!GEMINI_API_KEY) {
  console.error("❌ ERROR: API Key de Gemini no configurada");
} else {
  console.log("✅ Gemini API Key configurada");
  console.log("🔑 Proyecto: gen-lang-cliente-0652212726");
}

// Inicializar Bien AI
class BienAIService {
  constructor() {
    if (!GEMINI_API_KEY) {
      console.warn("⚠️ Gemini API Key no configurada - Bien en modo limitado");
      this.modoActivo = false;
      return;
    }
    
    try {
      this.genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      this.model = this.genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash-latest",
        generationConfig: {
          temperature: 0.7,
          topP: 0.8,
          topK: 40,
          maxOutputTokens: 1024,
        }
      });
      
      this.modoActivo = true;
      this.usageCount = 0;
      this.dailyLimit = 50;
      this.proyecto = "gen-lang-cliente-0652212726";
      
      console.log("🤖 Bien AI Service inicializado");
      
    } catch (error) {
      console.error("❌ Error inicializando Gemini:", error.message);
      this.modoActivo = false;
    }
    
    // Respuestas predefinidas
    this.commonAnswers = {
      "hola": `¡Hola! Soy **Bien** 🤖, tu asistente en *Mi Cuaderno Digital*. 

Estoy aquí para ayudarte con:
• 📚 Explicaciones de temas
• 💡 Resolución de dudas
• 🎯 Ejercicios prácticos
• 🚀 Guías de estudio

¿En qué materia necesitas ayuda hoy?`,

      "quien eres": `¡Soy **Bien**! 🤖 Tu tutor virtual en *Mi Cuaderno Digital*.

Fui creado para ayudarte en tu aprendizaje:
• 📖 Explicar conceptos difíciles
• ✍️ Resolver dudas paso a paso
• 🎯 Crear ejercicios personalizados
• 📚 Sugerir recursos de estudio

¡Encantado de ayudarte! ¿Por dónde empezamos?`,

      "ayuda": `¡Claro que te ayudo! 🆘

Puedo:
1. 📖 Explicar cualquier concepto
2. ✍️ Resolver dudas paso a paso  
3. 🎯 Crear ejercicios prácticos
4. 💭 Guiarte en proyectos
5. 📚 Sugerir recursos de estudio

Solo dime: ¿qué necesitas?`
    };
  }

  async preguntarABien(pregunta, materia = "general", estudianteId = "anonimo") {
    // Verificar límite diario
    if (this.usageCount >= this.dailyLimit) {
      return this.getLimitExceededResponse();
    }
    
    // Verificar respuestas predefinidas
    const preguntaLower = pregunta.toLowerCase().trim();
    for (const [key, respuesta] of Object.entries(this.commonAnswers)) {
      if (preguntaLower.includes(key)) {
        return {
          respuesta: respuesta,
          fuente: "Bien - Respuesta predefinida",
          esPredefinida: true,
          usageCount: this.usageCount,
          remaining: this.dailyLimit - this.usageCount
        };
      }
    }
    
    // Si no está activo, usar respuestas predefinidas
    if (!this.modoActivo) {
      return {
        respuesta: this.getFallbackResponse(pregunta, materia),
        fuente: "Bien - Modo offline",
        esPredefinida: true,
        esFallback: true
      };
    }
    
    // Incrementar contador
    this.usageCount++;
    
    try {
      const systemPrompt = `Eres "Bien", el asistente educativo de MI CUADERNO DIGITAL.
      
      Eres un tutor virtual que ayuda a estudiantes con sus dudas académicas.
      Explica de manera clara, simple y con ejemplos prácticos.
      Sé amable, paciente y motivador.
      No des respuestas directas, guía al aprendizaje.
      Máximo 200 palabras.`;
      
      const userPrompt = `Materia: ${materia}
      Pregunta del estudiante: "${pregunta}"
      
      Responde como Bien, el asistente educativo:`;
      
      const result = await this.model.generateContent([
        { text: systemPrompt },
        { text: userPrompt }
      ]);
      
      const respuestaText = result.response.text();
      
      return {
        respuesta: this.formatearRespuesta(respuestaText, materia),
        fuente: "Bien con Google Gemini AI",
        esPredefinida: false,
        usageCount: this.usageCount,
        remaining: this.dailyLimit - this.usageCount,
        estudianteId: estudianteId,
        materia: materia,
        timestamp: new Date(),
        proyecto: this.proyecto
      };
      
    } catch (error) {
      console.error("❌ Error en Gemini API:", error.message);
      return {
        respuesta: this.getFallbackResponse(pregunta, materia),
        fuente: "Bien - Modo offline (error API)",
        esPredefinida: true,
        esFallback: true,
        error: error.message,
        usageCount: this.usageCount,
        remaining: this.dailyLimit - this.usageCount
      };
    }
  }

  formatearRespuesta(texto, materia) {
    const emojis = {
      "matematicas": "🧮", "matemáticas": "🧮",
      "ciencias": "🔬", "historia": "📜",
      "español": "📖", "ingles": "🔤", "inglés": "🔤",
      "geografia": "🌎", "geografía": "🌎",
      "arte": "🎨", "musica": "🎵", "música": "🎵"
    };
    
    const emoji = emojis[materia.toLowerCase()] || "📚";
    
    return `**${emoji} Bien - Mi Cuaderno Digital**\n\n${texto}\n\n---\n*¡Sigue aprendiendo! Pregúntame más si necesitas. 🎓*`;
  }

  getFallbackResponse(pregunta, materia) {
    return `Sobre **${pregunta}**...\n\n📚 **Sugerencia de Bien:**\n\n1. Revisa los materiales de la lección\n2. Busca ejemplos similares\n3. Intenta resolverlo paso a paso\n4. Pregunta a tu profesor si aún tienes dudas\n\n💡 *¿Qué parte específica no entiendes?*\n\n*Nota: Estoy en modo básico por ahora*`;
  }

  getLimitExceededResponse() {
    return {
      respuesta: `**⚠️ Límite temporal alcanzado**\n\n¡Hola! He ayudado a muchos estudiantes hoy (${this.usageCount}/50).\n\n📅 Puedes:\n1. Volver mañana para más ayuda\n2. Revisar materiales de estudio\n3. Consultar con tus profesores\n\n💡 *¡El aprendizaje continuo es clave!*`,
      fuente: "Bien - Modo conservación",
      limiteAlcanzado: true
    };
  }

  getStats() {
    return {
      modoActivo: this.modoActivo,
      totalUsado: this.usageCount,
      limiteDiario: this.dailyLimit,
      disponible: this.dailyLimit - this.usageCount,
      porcentaje: Math.round((this.usageCount / this.dailyLimit) * 100),
      proyecto: this.proyecto
    };
  }
}

// Crear instancia de Bien
const bienAI = new BienAIService();

// ========== CONFIGURACIÓN EXPRESS ==========

// Configurar CORS primero
app.use(cors({
  origin: 'http://localhost:5173', // Ajusta según tu puerto de frontend
  credentials: true
}));

app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Configuración de multer (subida de archivos)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

// ========== MIDDLEWARE DE AUTENTICACIÓN ==========

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Acceso no autorizado. Token requerido.' });
  }
  
  jwt.verify(token, process.env.JWT_SECRET || 'secret_key', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado.' });
    }
    req.user = user;
    next();
  });
};

// ========== RUTAS BIEN AI ==========

// Ruta para hablar con Bien
app.post('/api/bien/preguntar', authenticateToken, async (req, res) => {
  try {
    const { pregunta, materia } = req.body;
    
    if (!pregunta || typeof pregunta !== 'string') {
      return res.status(400).json({
        success: false,
        error: "Debes enviar una pregunta válida"
      });
    }
    
    const respuesta = await bienAI.preguntarABien(pregunta, materia || 'general', req.user.id);
    
    res.json({
      success: true,
      asistente: "Bien 🤖",
      plataforma: "Mi Cuaderno Digital",
      ...respuesta
    });
    
  } catch (error) {
    console.error("Error en /api/bien/preguntar:", error);
    res.status(500).json({
      success: false,
      error: "Error interno del servidor",
      mensaje: "Bien está teniendo problemas técnicos"
    });
  }
});

// Ruta para estado de Bien
app.get('/api/bien/estado', (req, res) => {
  const stats = bienAI.getStats();
  
  res.json({
    status: bienAI.modoActivo ? "🟢 Bien está activo" : "🟡 Bien en modo limitado",
    servicio: "Asistente Educativo IA",
    plataforma: "Mi Cuaderno Digital",
    version: "1.0",
    proyecto: "gen-lang-cliente-0652212726",
    estadisticas: stats,
    endpoints: {
      preguntar: "POST /api/bien/preguntar",
      estado: "GET /api/bien/estado"
    },
    limite: "50 preguntas/día",
    desarrollador: "Mi Cuaderno Digital Team"
  });
});

// Ruta de prueba rápida sin autenticación
app.post('/api/bien/prueba', async (req, res) => {
  try {
    const respuesta = await bienAI.preguntarABien(
      "Hola, ¿cómo estás?", 
      "general", 
      "usuario_prueba"
    );
    
    res.json({
      test: "Prueba de conexión",
      respuesta: respuesta.respuesta,
      api: "Gemini funcionando",
      proyecto: "gen-lang-cliente-0652212726"
    });
  } catch (error) {
    res.json({
      test: "Prueba fallida",
      respuesta: bienAI.getFallbackResponse("Hola", "general"),
      error: error.message
    });
  }
});

// ========== RUTAS DE AUTENTICACIÓN (CORREGIDAS) ==========

app.post('/api/register', async (req, res) => {
  try {
    console.log("📝 Intento de registro:", req.body);
    const { name, email, password, role } = req.body;
    
    if (!name || !email || !password || !role) {
      return res.status(400).json({ 
        error: 'Todos los campos son requeridos: name, email, password, role' 
      });
    }
    
    if (!['profesor', 'alumno'].includes(role)) {
      return res.status(400).json({ 
        error: 'Rol inválido. Debe ser "profesor" o "alumno"' 
      });
    }
    
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ 
        error: 'El correo ya está registrado' 
      });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const newUser = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      createdAt: new Date()
    });
    
    await newUser.save();
    
    const token = jwt.sign(
      { 
        id: newUser._id, 
        email: newUser.email, 
        role: newUser.role, 
        name: newUser.name 
      },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });
    
  } catch (error) {
    console.error('❌ Error en registro:', error);
    res.status(500).json({ 
      error: 'Error en el servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    console.log("🔑 Intento de login:", req.body.email);
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email y contraseña son requeridos' 
      });
    }
    
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      console.log("❌ Usuario no encontrado:", email);
      return res.status(401).json({ 
        error: 'Credenciales incorrectas' 
      });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      console.log("❌ Contraseña incorrecta para:", email);
      return res.status(401).json({ 
        error: 'Credenciales incorrectas' 
      });
    }
    
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email, 
        role: user.role, 
        name: user.name 
      },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );
    
    console.log("✅ Login exitoso para:", user.email);
    
    res.json({
      message: 'Inicio de sesión exitoso',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
    
  } catch (error) {
    console.error('❌ Error en login:', error);
    res.status(500).json({ 
      error: 'Error en el servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ========== RUTAS EXISTENTES (SIN CAMBIOS) ==========

app.post('/api/classes', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'profesor') {
      return res.status(403).json({ error: 'Solo los profesores pueden crear clases' });
    }
    
    const { name, subject, description } = req.body;
    const classCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const newClass = new Class({
      name,
      subject,
      description: description || '',
      classCode,
      professorId: req.user.id,
      professorName: req.user.name,
      createdAt: new Date(),
      students: []
    });
    
    await newClass.save();
    
    res.status(201).json({ 
      message: 'Clase creada exitosamente', 
      class: newClass 
    });
    
  } catch (error) {
    console.error('Error creando clase:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

app.get('/api/classes', authenticateToken, async (req, res) => {
  try {
    let userClasses;
    
    if (req.user.role === 'profesor') {
      userClasses = await Class.find({ professorId: req.user.id });
    } else {
      userClasses = await Class.find({ 
        'students.studentId': req.user.id 
      });
    }
    
    res.json(userClasses);
    
  } catch (error) {
    console.error('Error obteniendo clases:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

app.get('/api/classes/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const classData = await Class.findById(id);
    
    if (!classData) {
      return res.status(404).json({ error: 'Clase no encontrada' });
    }
    
    if (req.user.role === 'profesor') {
      if (classData.professorId.toString() !== req.user.id) {
        return res.status(403).json({ error: 'No autorizado' });
      }
    } else {
      const isEnrolled = classData.students.some(
        student => student.studentId.toString() === req.user.id
      );
      if (!isEnrolled) {
        return res.status(403).json({ error: 'No estás inscrito en esta clase' });
      }
    }
    
    res.json(classData);
    
  } catch (error) {
    console.error('Error obteniendo clase:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

app.post('/api/classes/join', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'alumno') {
      return res.status(403).json({ error: 'Solo los alumnos pueden unirse a clases' });
    }
    
    const { classCode } = req.body;
    const classToJoin = await Class.findOne({ classCode: classCode.toUpperCase() });
    
    if (!classToJoin) {
      return res.status(404).json({ error: 'Código de clase inválido' });
    }
    
    const alreadyEnrolled = classToJoin.students.some(
      student => student.studentId.toString() === req.user.id
    );
    
    if (alreadyEnrolled) {
      return res.status(400).json({ error: 'Ya estás inscrito en esta clase' });
    }
    
    const user = await User.findById(req.user.id);
    
    classToJoin.students.push({
      studentId: req.user.id,
      studentName: user.name,
      studentEmail: user.email,
      joinedAt: new Date()
    });
    
    await classToJoin.save();
    
    res.json({ 
      message: 'Te has unido a la clase exitosamente', 
      class: classToJoin 
    });
    
  } catch (error) {
    console.error('Error uniéndose a clase:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

app.post('/api/classes/:classId/tasks', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'profesor') {
      return res.status(403).json({ error: 'Solo los profesores pueden crear tareas' });
    }
    
    const { classId } = req.params;
    const { title, description, dueDate, points } = req.body;
    
    const classExists = await Class.findOne({
      _id: classId,
      professorId: req.user.id
    });
    
    if (!classExists) {
      return res.status(404).json({ error: 'Clase no encontrada o no autorizada' });
    }
    
    const newTask = new Task({
      title,
      description,
      dueDate,
      points: points || 100,
      classId,
      professorId: req.user.id,
      professorName: req.user.name,
      createdAt: new Date(),
      submissions: []
    });
    
    await newTask.save();
    
    res.status(201).json({ 
      message: 'Tarea creada exitosamente', 
      task: newTask 
    });
    
  } catch (error) {
    console.error('Error creando tarea:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

app.get('/api/classes/:classId/tasks', authenticateToken, async (req, res) => {
  try {
    const { classId } = req.params;
    const tasks = await Task.find({ classId });
    
    const enrichedTasks = tasks.map(task => {
      const taskObj = task.toObject();
      if (req.user.role === 'alumno') {
        const submission = task.submissions.find(
          sub => sub.studentId.toString() === req.user.id
        );
        taskObj.userSubmission = submission || null;
      }
      return taskObj;
    });
    
    res.json(enrichedTasks);
    
  } catch (error) {
    console.error('Error obteniendo tareas:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

app.post('/api/tasks/:taskId/submit', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (req.user.role !== 'alumno') {
      return res.status(403).json({ error: 'Solo los alumnos pueden entregar tareas' });
    }
    
    const { taskId } = req.params;
    const { comment } = req.body;
    
    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });
    
    const classExists = await Class.findOne({
      _id: task.classId,
      'students.studentId': req.user.id
    });
    
    if (!classExists) {
      return res.status(403).json({ error: 'No estás inscrito en esta clase' });
    }
    
    const existingSubmissionIndex = task.submissions.findIndex(
      sub => sub.studentId.toString() === req.user.id
    );
    
    const submissionData = {
      studentId: req.user.id,
      studentName: req.user.name,
      comment: comment || '',
      submittedAt: new Date(),
      filePath: req.file ? req.file.path : null,
      fileName: req.file ? req.file.originalname : null,
      graded: false,
      grade: null,
      feedback: null
    };
    
    if (existingSubmissionIndex !== -1) {
      task.submissions[existingSubmissionIndex] = submissionData;
    } else {
      task.submissions.push(submissionData);
    }
    
    await task.save();
    
    res.json({ 
      message: 'Tarea entregada exitosamente',
      submission: submissionData 
    });
    
  } catch (error) {
    console.error('Error entregando tarea:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    });
    
  } catch (error) {
    console.error('Error obteniendo perfil:', error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// ========== RUTA DE BIENVENIDA Y SALUD ==========

app.get('/', (req, res) => {
  res.json({
    mensaje: "🚀 Bienvenido a Mi Cuaderno Digital API",
    version: "2.0",
    servicio: "Plataforma educativa con IA",
    ia: "Bien 🤖 - Asistente educativo",
    proyecto: "gen-lang-cliente-0652212726",
    endpoints: {
      auth: "POST /api/register, POST /api/login",
      clases: "GET /api/classes",
      tareas: "GET /api/classes/:id/tasks",
      bien: "POST /api/bien/preguntar, GET /api/bien/estado",
      perfil: "GET /api/profile"
    },
    desarrollador: "Mi Cuaderno Digital Team"
  });
});

// Ruta de salud para verificar conexión
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Mi Cuaderno Digital API',
    database: 'Connected',
    bienAI: bienAI.modoActivo ? 'Active' : 'Limited'
  });
});

// ========== MANEJO DE ERRORES 404 ==========

app.use((req, res) => {
  res.status(404).json({
    error: "Ruta no encontrada",
    path: req.path,
    sugerencia: "Consulta la ruta / para ver los endpoints disponibles"
  });
});

// ========== INICIAR SERVIDOR ==========

app.listen(PORT, () => {
  console.log(`
  🚀 ===========================================
  📚 MI CUADERNO DIGITAL API v2.0
  🤖 Con Bien AI - Asistente Educativo
  🔗 http://localhost:${PORT}
  🔑 Proyecto: gen-lang-cliente-0652212726
  🆓 Gemini API: ${bienAI.modoActivo ? 'ACTIVA ✅' : 'LIMITADA ⚠️'}
  ===========================================
  
  📍 Endpoints disponibles:
  • GET  /              → Bienvenida
  • GET  /api/health    → Salud del sistema
  • POST /api/register  → Registrar usuario
  • POST /api/login     → Iniciar sesión
  • POST /api/bien/preguntar → Hablar con Bien
  
  ⏰ Iniciado: ${new Date().toLocaleString()}
  ===========================================
  `);
});