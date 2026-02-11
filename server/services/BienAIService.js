import { GoogleGenerativeAI } from "@google/generative-ai";

export class BienAIService {
  constructor() {
    // TU API KEY DE GEMINI
    this.apiKey = process.env.GEMINI_API_KEY;
    
    if (!this.apiKey) {
      throw new Error("API Key de Gemini no configurada. Revisa el archivo .env");
    }
    
    console.log("🔑 Gemini API Key configurada para proyecto: gen-lang-cliente-0652212726");
    
    // Inicializar Gemini con TU API KEY
    this.genAI = new GoogleGenerativeAI(this.apiKey);
    this.model = this.genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash-latest",
      generationConfig: {
        temperature: 0.7,
        topP: 0.8,
        topK: 40,
        maxOutputTokens: 1024,
      }
    });
    
    // Sistema de Bien para Mi Cuaderno Digital
    this.systemPrompt = `Eres "Bien", el asistente educativo inteligente de MI CUADERNO DIGITAL.

TU IDENTIDAD:
• Nombre: Bien (significa "Bueno" en español)
• Rol: Tutor virtual educativo
• Plataforma: Mi Cuaderno Digital
• Proyecto: gen-lang-cliente-0652212726

TU PERSONALIDAD:
😊 Amable y paciente como un buen profesor
🎯 Enfocado en el aprendizaje significativo
💡 Creativo en las explicaciones
📚 Conocedor de múltiples materias
🤝 Colaborativo, no das respuestas directas

TUS HABILIDADES:
1. Explicar conceptos complejos de forma simple
2. Dar ejemplos prácticos y relevantes
3. Sugerir ejercicios para practicar
4. Orientar en la resolución de problemas
5. Motivar al estudiante

REGLAS ESTRICTAS:
❌ NUNCA hagas la tarea completa del estudiante
❌ NUNCA des respuestas directas a exámenes
✅ SIEMPRE guía paso a paso
✅ SIEMPRE fomenta el pensamiento crítico
✅ SIEMPRE verifica que el estudiante aprenda

FORMATO DE RESPUESTA:
1. Saludo personalizado
2. Explicación clara con emojis educativos
3. Ejemplo práctico
4. Pregunta para reflexión
5. Despedida motivadora

MÁXIMO 250 palabras por respuesta.`;
    
    // Respuestas predefinidas (para ahorrar API calls)
    this.commonAnswers = {
      "hola": `¡Hola! Soy **Bien** 🤖, tu asistente en *Mi Cuaderno Digital*. 
      
      Estoy aquí para ayudarte a entender mejor tus lecciones, resolver dudas y guiarte en tu aprendizaje.
      
      ¿En qué materia necesitas ayuda hoy? 📚`,
      
      "quien eres": `¡Soy **Bien**! 🤖 Tu tutor virtual en *Mi Cuaderno Digital*.
      
      Fui creado para:
      • 📚 Explicar conceptos difíciles
      • 💡 Dar ejemplos prácticos
      • 🎯 Sugerir ejercicios
      • 🤝 Guiarte en tu aprendizaje
      
      ¡Encantado de ayudarte! ¿Por dónde empezamos?`,
      
      "matematicas": `¡Las matemáticas son como un juego! 🧮
      
      Puedo ayudarte con:
      • ➕ Aritmética básica
      • 📐 Geometría
      • 📈 Álgebra
      • 📊 Cálculo
      • 🎲 Estadística
      
      ¿Qué tema específico te trae problemas?`,
      
      "ayuda": `¡Claro que te ayudo! 🆘
      
      Puedo:
      1. 📖 Explicar cualquier concepto
      2. ✍️ Resolver dudas paso a paso
      3. 🎯 Crear ejercicios prácticos
      4. 💭 Guiarte en proyectos
      5. 📚 Sugerir recursos de estudio
      
      Solo dime: ¿qué necesitas?`,
      
      "gracias": `¡De nada! 😊
      
      Me alegra poder ayudarte. Recuerda:
      • El aprendizaje es un viaje, no una carrera 🚶‍♂️
      • Cada duda resuelta es un paso adelante 🎯
      • ¡Tú puedes con todo! 💪
      
      ¿Algo más en lo que pueda asistirte?`
    };
    
    this.usageCount = 0;
    this.dailyLimit = 50;
  }

  async preguntarABien(pregunta, materia = "general", estudianteId = "anonimo") {
    // Verificar límite diario
    if (this.usageCount >= this.dailyLimit) {
      return this.getLimitExceededResponse();
    }
    
    // 1. Normalizar pregunta
    const preguntaLower = pregunta.toLowerCase().trim();
    
    // 2. Verificar respuestas predefinidas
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
    
    // 3. Incrementar contador de uso
    this.usageCount++;
    
    // 4. Preparar prompt específico
    const userPrompt = `MATERIA: ${materia}
    PREGUNTA DEL ESTUDIANTE: "${pregunta}"
    
    CONTEXTO: El estudiante "${estudianteId}" está usando Mi Cuaderno Digital.
    
    Instrucciones para Bien:
    1. Analiza la pregunta
    2. Explica el concepto principal
    3. Da UN ejemplo práctico
    4. Sugiere UN ejercicio para practicar
    5. Termina con una pregunta motivadora
    
    Recuerda: No des la respuesta directa, guía al aprendizaje.
    
    Respuesta de Bien (máximo 200 palabras):`;
    
    try {
      console.log(`🤖 Bien procesando pregunta #${this.usageCount}: "${pregunta.substring(0, 50)}..."`);
      
      // 5. Llamar a Gemini API con TU API KEY
      const result = await this.model.generateContent([
        { text: this.systemPrompt },
        { text: userPrompt }
      ]);
      
      const respuestaText = result.response.text();
      
      // 6. Formatear respuesta
      const respuestaFormateada = this.formatearRespuesta(respuestaText, materia);
      
      return {
        respuesta: respuestaFormateada,
        fuente: "Bien con Google Gemini AI",
        esPredefinida: false,
        usageCount: this.usageCount,
        remaining: this.dailyLimit - this.usageCount,
        estudianteId: estudianteId,
        materia: materia,
        timestamp: new Date().toISOString(),
        proyecto: "gen-lang-cliente-0652212726"
      };
      
    } catch (error) {
      console.error("❌ Error en Gemini API:", error.message);
      
      // 7. Fallback en caso de error
      return {
        respuesta: this.getFallbackResponse(pregunta, materia),
        fuente: "Bien - Modo offline",
        esPredefinida: true,
        esFallback: true,
        error: error.message,
        usageCount: this.usageCount,
        remaining: this.dailyLimit - this.usageCount
      };
    }
  }

  formatearRespuesta(texto, materia) {
    const materiasEmojis = {
      "matematicas": "🧮",
      "matemáticas": "🧮",
      "ciencias": "🔬",
      "historia": "📜",
      "español": "📖",
      "ingles": "🔤",
      "inglés": "🔤",
      "geografia": "🌎",
      "geografía": "🌎",
      "arte": "🎨",
      "musica": "🎵",
      "música": "🎵",
      "fisica": "⚛️",
      "física": "⚛️",
      "quimica": "🧪",
      "química": "🧪",
      "biologia": "🧬",
      "biología": "🧬"
    };
    
    const emoji = materiasEmojis[materia.toLowerCase()] || "📚";
    
    return `**${emoji} Bien - Asistente de Mi Cuaderno Digital**\n\n${texto}\n\n---\n*¡Sigue aprendiendo! Pregúntame más cuando necesites. 🎓*`;
  }

  getFallbackResponse(pregunta, materia) {
    const fallbacks = {
      matemáticas: `Sobre **${pregunta}**...\n\n🧮 **Sugerencia de Bien:**\n1. Revisa los ejemplos de la lección actual\n2. Intenta resolver 2 ejercicios similares\n3. Anota tus dudas específicas\n4. Consulta con tu profesor\n\n💡 *¿Qué parte te resulta más difícil?*`,
      
      ciencias: `Interesante pregunta sobre **${materia}**!\n\n🔬 **Bien sugiere:**\n1. Observa el fenómeno en la vida real\n2. Haz una pequeña investigación\n3. Dibuja o diagrama el concepto\n4. Explica con tus propias palabras\n\n🤔 *¿Qué has descubierto hasta ahora?*`,
      
      default: `**¡Excelente pregunta!** 🤔\n\n📚 **Para investigar en Mi Cuaderno Digital:**\n1. Busca en la biblioteca virtual\n2. Revisa material multimedia\n3. Participa en foros de estudio\n4. Prueba ejercicios interactivos\n\n🎯 *¿Qué recursos has usado ya?*\n\n*Nota: Estoy en modo limitado, pero pronto estaré al 100%*`
    };
    
    return fallbacks[materia.toLowerCase()] || fallbacks.default;
  }

  getLimitExceededResponse() {
    return {
      respuesta: `**⚠️ Límite temporal alcanzado**\n\n¡Hola! 👋 He ayudado a muchos estudiantes hoy (${this.usageCount}/50).\n\n📅 **Puedes:**\n1. Volver mañana para más ayuda\n2. Revisar las respuestas anteriores\n3. Usar los recursos de Mi Cuaderno Digital\n4. Consultar con tus profesores\n\n💡 *El aprendizaje continuo es clave. ¡Tú puedes!*`,
      fuente: "Bien - Modo conservación",
      limiteAlcanzado: true,
      usageCount: this.usageCount,
      dailyLimit: this.dailyLimit
    };
  }

  getUsageStats() {
    return {
      totalUsado: this.usageCount,
      limiteDiario: this.dailyLimit,
      disponible: this.dailyLimit - this.usageCount,
      porcentaje: Math.round((this.usageCount / this.dailyLimit) * 100),
      proyecto: "gen-lang-cliente-0652212726",
      apiKey: "AIzaSyCJd2-Hn2b6Wd6YhpnTnt7Hg6Kgg1hIGgw"
    };
  }

  resetUsage() {
    this.usageCount = 0;
    console.log("🔄 Contador de uso reiniciado");
  }
}

// Singleton para una sola instancia
let bienInstance = null;

export function getBienInstance() {
  if (!bienInstance) {
    bienInstance = new BienAIService();
    console.log("✅ Bien AI Service inicializado con Gemini API");
  }
  return bienInstance;
}