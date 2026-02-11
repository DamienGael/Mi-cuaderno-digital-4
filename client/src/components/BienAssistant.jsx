import React, { useState, useEffect, useRef } from 'react';
import './BienAssistant.css';

const BienAssistant = ({ user, currentSubject }) => {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [serviceStatus, setServiceStatus] = useState(null);
  const chatRef = useRef(null);

  // Mensaje de bienvenida
  useEffect(() => {
    setMessages([
      {
        id: 1,
        text: `¡Hola${user ? ` ${user.name}` : ''}! Soy **Bien** 🤖, tu asistente en **Mi Cuaderno Digital**. ¿En qué puedo ayudarte hoy?`,
        isBien: true,
        time: new Date()
      }
    ]);
    
    // Verificar estado del servicio
    checkServiceStatus();
  }, [user]);

  // Auto-scroll
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  const checkServiceStatus = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/bien/estado');
      const data = await response.json();
      setServiceStatus(data);
    } catch (error) {
      console.log('Servicio Bien no disponible');
    }
  };

  const sendQuestion = async () => {
    if (!question.trim() || loading) return;

    const userQuestion = question.trim();
    const userMessage = {
      id: Date.now(),
      text: userQuestion,
      isBien: false,
      time: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setQuestion('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:5000/api/bien/preguntar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          pregunta: userQuestion,
          materia: currentSubject || 'general'
        })
      });

      const data = await response.json();

      if (data.success) {
        const bienMessage = {
          id: Date.now() + 1,
          text: data.respuesta,
          isBien: true,
          source: data.fuente,
          time: new Date()
        };
        setMessages(prev => [...prev, bienMessage]);
      } else {
        const errorMessage = {
          id: Date.now() + 1,
          text: "❌ Lo siento, no puedo responder en este momento. Intenta más tarde.",
          isBien: true,
          isError: true,
          time: new Date()
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: "🔌 Error de conexión. Verifica tu internet e intenta nuevamente.",
        isBien: true,
        isError: true,
        time: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    }

    setLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendQuestion();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: 1,
        text: `¡Hola${user ? ` ${user.name}` : ''}! Soy **Bien** 🤖, tu asistente en **Mi Cuaderno Digital**. ¿En qué puedo ayudarte hoy?`,
        isBien: true,
        time: new Date()
      }
    ]);
  };

  return (
    <div className={`bien-assistant ${showChat ? 'show' : ''}`}>
      {/* Botón flotante */}
      <button 
        className="bien-floating-btn"
        onClick={() => setShowChat(!showChat)}
        title="Hablar con Bien"
      >
        <span className="bien-icon">🤖</span>
        <span className="bien-badge">Bien</span>
      </button>

      {/* Chat panel */}
      {showChat && (
        <div className="bien-chat-panel">
          {/* Header */}
          <div className="bien-header">
            <div className="bien-title">
              <div className="bien-avatar">🤖</div>
              <div>
                <h3>Bien - Asistente IA</h3>
                <p>Mi Cuaderno Digital • {serviceStatus?.estadisticas?.disponible || '?'} preguntas disponibles</p>
              </div>
            </div>
            <div className="bien-actions">
              <button onClick={clearChat} title="Limpiar chat">🗑️</button>
              <button onClick={() => setShowChat(false)} title="Cerrar">✕</button>
            </div>
          </div>

          {/* Messages */}
          <div className="bien-messages" ref={chatRef}>
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`bien-message ${msg.isBien ? 'bien' : 'user'} ${msg.isError ? 'error' : ''}`}
              >
                <div className="message-content">
                  {msg.text.split('\n').map((line, i) => (
                    <React.Fragment key={i}>
                      {line}
                      {i < msg.text.split('\n').length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </div>
                <div className="message-meta">
                  <span>{msg.isBien ? 'Bien' : 'Tú'}</span>
                  <span>{msg.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="bien-message bien loading">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <span>Bien está pensando...</span>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="bien-input-container">
            <div className="input-wrapper">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={`Pregunta sobre ${currentSubject || 'educación'}...`}
                disabled={loading}
              />
              <button 
                onClick={sendQuestion} 
                disabled={loading || !question.trim()}
                className="send-btn"
              >
                {loading ? '...' : '➤'}
              </button>
            </div>
            
            <div className="bien-info">
              <small>
                🤖 Bien AI • Proyecto: gen-lang-cliente-0652212726 • 
                {serviceStatus?.estadisticas ? ` ${serviceStatus.estadisticas.disponible} preguntas disponibles` : ' Cargando...'}
              </small>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BienAssistant;