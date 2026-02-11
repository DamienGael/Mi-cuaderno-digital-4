import React, { createContext, useState, useContext, useEffect, useRef } from 'react'
import { Routes, Route, Navigate, Link, useNavigate, useLocation, useParams } from 'react-router-dom'
import axios from 'axios'

axios.defaults.baseURL = 'http://localhost:5000';

const AuthContext = createContext()

const useAuth = () => useContext(AuthContext)

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      setUser(JSON.parse(userData))
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      const response = await axios.post('/api/login', { email, password })
      const { token, user } = response.data
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
      setUser(user)
      return { success: true }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Error en el inicio de sesion' 
      }
    }
  }

  const register = async (userData) => {
    try {
      const response = await axios.post('/api/register', userData)
      const { token, user } = response.data
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
      setUser(user)
      return { success: true }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Error en el registro' 
      }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    delete axios.defaults.headers.common['Authorization']
    setUser(null)
  }

  const value = {
    user,
    login,
    register,
    logout,
    loading
  }

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" />
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />
  return children
}

// ========== COMPONENTE BIEN ASSISTANT ==========

const BienAssistant = () => {
  const { user } = useAuth()
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [serviceStatus, setServiceStatus] = useState(null)
  const chatRef = useRef(null)

  useEffect(() => {
    if (user) {
      setMessages([
        {
          id: 1,
          text: `¡Hola ${user.name}! Soy **Bien** 🤖, tu asistente en **Mi Cuaderno Digital**. ¿En qué puedo ayudarte hoy?`,
          isBien: true,
          time: new Date()
        }
      ])
      
      checkServiceStatus()
    }
  }, [user])

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight
    }
  }, [messages])

  const checkServiceStatus = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/bien/estado')
      const data = await response.json()
      setServiceStatus(data)
    } catch (error) {
      console.log('Servicio Bien no disponible')
    }
  }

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
    
    // Usa la URL relativa ahora que configuramos baseURL
    const response = await axios.post('/api/bien/preguntar', {
      pregunta: userQuestion,
      materia: 'general'
    }, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = response.data;

    if (data.success) {
      const bienMessage = {
        id: Date.now() + 1,
        text: data.respuesta,
        isBien: true,
        time: new Date()
      };
      setMessages(prev => [...prev, bienMessage]);
    } else {
      const errorMessage = {
        id: Date.now() + 1,
        text: `❌ ${data.error || 'Error en la respuesta'}`,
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
      text: "🔌 Error de conexión. Verifica que el servidor esté corriendo en http://localhost:5000",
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
      e.preventDefault()
      sendQuestion()
    }
  }

  const clearChat = () => {
    setMessages([
      {
        id: 1,
        text: `¡Hola ${user?.name || 'estudiante'}! Soy **Bien** 🤖, tu asistente en **Mi Cuaderno Digital**. ¿En qué puedo ayudarte hoy?`,
        isBien: true,
        time: new Date()
      }
    ])
  }

  // Estilos inline para Bien Assistant
  const styles = {
    assistant: {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: 1000
    },
    floatingBtn: {
      width: '60px',
      height: '60px',
      borderRadius: '50%',
      background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
      border: 'none',
      color: 'white',
      cursor: 'pointer',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
      transition: 'all 0.3s ease'
    },
    chatPanel: {
      position: 'absolute',
      bottom: '70px',
      right: '0',
      width: '400px',
      maxWidth: '90vw',
      background: 'white',
      borderRadius: '12px',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.15)',
      overflow: 'hidden'
    },
    header: {
      background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
      color: 'white',
      padding: '15px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    messages: {
      height: '350px',
      overflowY: 'auto',
      padding: '20px',
      background: '#f8fafc'
    },
    message: {
      marginBottom: '15px',
      maxWidth: '85%'
    },
    userMessage: {
      marginLeft: 'auto'
    },
    bienMessage: {
      marginRight: 'auto'
    },
    messageContent: {
      padding: '12px 16px',
      borderRadius: '18px',
      lineHeight: '1.5',
      wordWrap: 'break-word'
    },
    inputContainer: {
      padding: '15px',
      background: 'white',
      borderTop: '1px solid #e2e8f0'
    }
  }

  return (
    <div style={styles.assistant}>
      {/* Botón flotante */}
      <button 
        style={styles.floatingBtn}
        onClick={() => setShowChat(!showChat)}
        title="Hablar con Bien"
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
      >
        <span style={{ fontSize: '24px', marginBottom: '2px' }}>🤖</span>
        <span style={{
          position: 'absolute',
          top: '-5px',
          right: '-5px',
          background: '#ef4444',
          color: 'white',
          fontSize: '12px',
          padding: '2px 8px',
          borderRadius: '10px',
          fontWeight: 'bold'
        }}>
          Bien
        </span>
      </button>

      {/* Chat panel */}
      {showChat && (
        <div style={styles.chatPanel}>
          {/* Header */}
          <div style={styles.header}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                fontSize: '24px',
                background: 'rgba(255, 255, 255, 0.2)',
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                🤖
              </div>
              <div>
                <h3 style={{ margin: '0', fontSize: '16px' }}>Bien - Asistente IA</h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', opacity: '0.9' }}>
                  Mi Cuaderno Digital • {serviceStatus?.estadisticas?.disponible || '?'} preguntas
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                onClick={clearChat}
                title="Limpiar chat"
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: 'none',
                  color: 'white',
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                🗑️
              </button>
              <button 
                onClick={() => setShowChat(false)}
                title="Cerrar"
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: 'none',
                  color: 'white',
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Messages */}
          <div style={styles.messages} ref={chatRef}>
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                style={{
                  ...styles.message,
                  ...(msg.isBien ? styles.bienMessage : styles.userMessage),
                  ...(msg.isError ? { animation: 'shake 0.5s' } : {})
                }}
              >
                <div style={{
                  ...styles.messageContent,
                  background: msg.isBien ? 'white' : '#4f46e5',
                  color: msg.isBien ? '#1e293b' : 'white',
                  border: msg.isBien ? '1px solid #e2e8f0' : 'none',
                  ...(msg.isError ? { background: '#fee2e2', color: '#991b1b' } : {})
                }}>
                  {msg.text.split('\n').map((line, i) => (
                    <React.Fragment key={i}>
                      {line}
                      {i < msg.text.split('\n').length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '11px',
                  color: '#64748b',
                  padding: '4px 8px 0 8px'
                }}>
                  <span>{msg.isBien ? 'Bien' : 'Tú'}</span>
                  <span>{msg.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            ))}
            
            {loading && (
              <div style={{ ...styles.message, ...styles.bienMessage }}>
                <div style={{ 
                  ...styles.messageContent, 
                  background: 'transparent', 
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      background: '#4f46e5',
                      borderRadius: '50%',
                      animation: 'typing 1.4s infinite ease-in-out'
                    }}></span>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      background: '#4f46e5',
                      borderRadius: '50%',
                      animation: 'typing 1.4s infinite ease-in-out 0.2s'
                    }}></span>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      background: '#4f46e5',
                      borderRadius: '50%',
                      animation: 'typing 1.4s infinite ease-in-out 0.4s'
                    }}></span>
                  </div>
                  <span>Bien está pensando...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div style={styles.inputContainer}>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Pregunta sobre educación..."
                disabled={loading}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  border: '2px solid #e2e8f0',
                  borderRadius: '24px',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border 0.3s'
                }}
              />
              <button 
                onClick={sendQuestion} 
                disabled={loading || !question.trim()}
                style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '18px',
                  transition: 'transform 0.3s',
                  opacity: loading || !question.trim() ? 0.5 : 1
                }}
              >
                {loading ? '...' : '➤'}
              </button>
            </div>
            
            <div style={{ textAlign: 'center', fontSize: '11px', color: '#64748b', opacity: 0.8 }}>
              <small>
                🤖 Bien AI • Proyecto: gen-lang-cliente-0652212726 • 
                {serviceStatus?.estadisticas ? ` ${serviceStatus.estadisticas.disponible} preguntas disponibles` : ' Cargando...'}
              </small>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ========== COMPONENTES EXISTENTES ==========

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const result = await login(email, password)
    if (result.success) {
      navigate('/')
    } else {
      setError(result.error)
    }
    setLoading(false)
  }

  return (
    <div className="login-background">
      <div className="container" style={{ maxWidth: '400px' }}>
        <div className="card">
          <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>Iniciar Sesion</h2>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Email</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="input" 
                required 
              />
            </div>
            <div style={{ marginBottom: '30px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Contraseña</label>
              <input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                className="input" 
                required 
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Iniciando sesion...' : 'Iniciar Sesion'}
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: '20px' }}>
            <p style={{ color: 'white' }}>¿No tienes cuenta? <Link to="/register" style={{ color: '#2563eb', fontWeight: 'bold' }}>Registrate</Link></p>
          </div>
        </div>
      </div>
    </div>
  )
}

const Register = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState('alumno')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password !== confirmPassword) return setError('Las contraseñas no coinciden')
    if (password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres')
    setLoading(true)
    const result = await register({ name, email, password, role })
    if (result.success) {
      navigate('/')
    } else {
      setError(result.error)
    }
    setLoading(false)
  }

  return (
    <div className="login-background">
      <div className="container" style={{ maxWidth: '400px' }}>
        <div className="card">
          <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>Crear Cuenta</h2>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Nombre Completo</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input" required />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" required />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Contraseña</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" required />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Confirmar Contraseña</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input" required />
            </div>
            <div style={{ marginBottom: '30px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Tipo de Usuario</label>
              <div style={{ display: 'flex', gap: '20px', marginTop: '10px' }}>
                <label>
                  <input type="radio" value="alumno" checked={role === 'alumno'} onChange={(e) => setRole(e.target.value)} /> Alumno
                </label>
                <label>
                  <input type="radio" value="profesor" checked={role === 'profesor'} onChange={(e) => setRole(e.target.value)} /> Profesor
                </label>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: '20px' }}>
            <p style={{ color: 'white' }}>¿Ya tienes cuenta? <Link to="/login" style={{ color: '#2563eb', fontWeight: 'bold' }}>Inicia sesion</Link></p>
          </div>
        </div>
      </div>
    </div>
  )
}

const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (!user) return null

  return (
    <nav className="navbar">
      <div className="container navbar-content">
        <Link to="/" className="logo">Mi Cuaderno Digital</Link>
        <div className="nav-links">
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>Inicio</Link>
          <Link to="/classes" className={`nav-link ${location.pathname === '/classes' ? 'active' : ''}`}>Clases</Link>
          {user.role === 'profesor' && (
            <Link to="/create-class" className={`nav-link ${location.pathname === '/create-class' ? 'active' : ''}`}>Crear Clase</Link>
          )}
          <span style={{ color: 'rgba(255, 255, 255, 0.8)' }}>{user.name} ({user.role})</span>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '8px 16px' }}>Cerrar Sesion</button>
        </div>
      </div>
    </nav>
  )
}

const Dashboard = () => {
  const { user } = useAuth()
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchClasses()
  }, [])

  const fetchClasses = async () => {
    try {
      const response = await axios.get('/api/classes')
      setClasses(response.data)
    } catch (error) {
      console.error('Error fetching classes:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="loading"><div className="loading-spinner"></div></div>

  return (
    <div className="dashboard-background">
      <div className="container" style={{ marginTop: '30px' }}>
        <h1 style={{ marginBottom: '30px' }}>Bienvenido, {user.name}!</h1>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px', marginBottom: '40px' }}>
          {classes.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
              <h3 style={{ marginBottom: '10px' }}>No tienes clases</h3>
              <p style={{ marginBottom: '20px', color: 'rgba(255, 255, 255, 0.7)' }}>
                {user.role === 'profesor' 
                  ? 'Crea tu primera clase para comenzar' 
                  : 'Unete a una clase usando un codigo de invitacion'}
              </p>
              {user.role === 'profesor' ? (
                <Link to="/create-class" className="btn btn-primary">Crear Clase</Link>
              ) : (
                <Link to="/join-class" className="btn btn-primary">Unirse a Clase</Link>
              )}
            </div>
          ) : (
            classes.map(cls => (
              <div key={cls._id || cls.id} className="card">
                <h3 style={{ marginBottom: '10px' }}>{cls.name}</h3>
                <p style={{ color: 'rgba(255, 255, 255, 0.7)', marginBottom: '10px' }}>{cls.subject}</p>
                <p style={{ marginBottom: '20px', color: 'rgba(255, 255, 255, 0.6)' }}>{cls.description || 'Sin descripcion'}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.5)' }}>Profesor: {cls.professorName}</span>
                  <Link to={`/classes/${cls._id || cls.id}`} className="btn btn-primary" style={{ padding: '8px 16px' }}>
                    Entrar
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {user.role === 'alumno' && classes.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: '30px' }}>
            <Link to="/join-class" className="btn btn-secondary">Unirse a otra clase</Link>
          </div>
        )}
      </div>
    </div>
  )
}

const CreateClass = () => {
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const response = await axios.post('/api/classes', { name, subject, description })
      setSuccess(`Clase creada exitosamente. Codigo: ${response.data.class.classCode}`)
      setTimeout(() => navigate('/'), 2000)
    } catch (error) {
      setError(error.response?.data?.error || 'Error al crear la clase')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dashboard-background">
      <div className="container" style={{ maxWidth: '600px', marginTop: '30px' }}>
        <h1 style={{ marginBottom: '30px' }}>Crear Nueva Clase</h1>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}
        <form onSubmit={handleSubmit} className="card">
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Nombre de la Clase</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input" required />
          </div>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Materia</label>
            <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className="input" required />
          </div>
          <div style={{ marginBottom: '30px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Descripcion</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input" rows="4" required />
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" onClick={() => navigate('/')} className="btn btn-secondary">Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creando...' : 'Crear Clase'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const JoinClass = () => {
  const [classCode, setClassCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      await axios.post('/api/classes/join', { classCode })
      setSuccess('Te has unido a la clase exitosamente')
      setTimeout(() => navigate('/'), 2000)
    } catch (error) {
      setError(error.response?.data?.error || 'Error al unirse a la clase')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dashboard-background">
      <div className="container" style={{ maxWidth: '400px', marginTop: '50px' }}>
        <h1 style={{ textAlign: 'center', marginBottom: '30px' }}>Unirse a Clase</h1>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}
        <div className="card">
          <p style={{ marginBottom: '20px', textAlign: 'center' }}>
            Pide el codigo de la clase a tu profesor e ingresalo aqui
          </p>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Codigo de la Clase</label>
              <input 
                type="text" 
                value={classCode} 
                onChange={(e) => setClassCode(e.target.value.toUpperCase())} 
                className="input" 
                placeholder="Ej: ABC123" 
                required 
                style={{ textTransform: 'uppercase' }}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Uniendose...' : 'Unirse a la Clase'}
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: '20px' }}>
            <button onClick={() => navigate('/')} className="btn btn-secondary">Cancelar</button>
          </div>
        </div>
      </div>
    </div>
  )
}

const ClassDetail = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const [classData, setClassData] = useState(null)
  const [tasks, setTasks] = useState([])
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [taskDueDate, setTaskDueDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [submittingTask, setSubmittingTask] = useState(false)
  const [showSubmissions, setShowSubmissions] = useState(null)
  const [grades, setGrades] = useState({})
  const [feedbacks, setFeedbacks] = useState({})
  const navigate = useNavigate()

  useEffect(() => {
    if (id) {
      fetchClassData()
    }
  }, [id])

  const fetchClassData = async () => {
    console.log('Fetching class data for ID:', id)
    
    try {
      console.log('1. Getting class info...')
      const classResponse = await axios.get(`/api/classes/${id}`)
      console.log('Class response:', classResponse.data)
      
      console.log('2. Getting tasks...')
      const tasksResponse = await axios.get(`/api/classes/${id}/tasks`)
      console.log('Tasks response:', tasksResponse.data)
      
      const foundClass = classResponse.data
      if (!foundClass) {
        console.log('No class found')
        navigate('/')
        return
      }
      
      setClassData(foundClass)
      setTasks(tasksResponse.data || [])
      
      console.log('Data loaded successfully')
      console.log('Class:', foundClass)
      console.log('Tasks count:', tasksResponse.data?.length || 0)
    } catch (error) {
      console.error('Error details:', error)
      console.error('Error response:', error.response)
      if (error.response?.status === 404 || error.response?.status === 403) {
        alert('Error: ' + (error.response?.data?.error || 'No tienes acceso'))
        navigate('/')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTask = async (e) => {
    e.preventDefault()
    setSubmittingTask(true)
    try {
      await axios.post(`/api/classes/${id}/tasks`, {
        title: taskTitle,
        description: taskDescription,
        dueDate: taskDueDate,
        points: 100
      })
      setTaskTitle('')
      setTaskDescription('')
      setTaskDueDate('')
      setShowTaskForm(false)
      fetchClassData()
      alert('Tarea creada exitosamente')
    } catch (error) {
      alert(error.response?.data?.error || 'Error al crear la tarea')
    } finally {
      setSubmittingTask(false)
    }
  }

  const handleSubmitTask = async (taskId) => {
    const fileInput = document.createElement('input')
    fileInput.type = 'file'
    fileInput.accept = '.pdf,.doc,.docx,.txt,.jpg,.jpeg,.png'
    fileInput.onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return
      
      const comment = prompt('Comentario (opcional):') || ''
      
      const formData = new FormData()
      formData.append('file', file)
      formData.append('comment', comment)
      
      try {
        await axios.post(`/api/tasks/${taskId}/submit`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        })
        alert('Tarea entregada exitosamente')
        fetchClassData()
      } catch (error) {
        alert(error.response?.data?.error || 'Error al entregar la tarea')
      }
    }
    fileInput.click()
  }

  const handleGradeChange = (submissionId, value) => {
    setGrades(prev => ({
      ...prev,
      [submissionId]: parseInt(value) || 0
    }))
  }

  const handleFeedbackChange = (submissionId, value) => {
    setFeedbacks(prev => ({
      ...prev,
      [submissionId]: value
    }))
  }

  const handleGradeSubmit = async (taskId, submissionId) => {
    const grade = grades[submissionId]
    const feedback = feedbacks[submissionId] || ''
    
    if (grade === undefined || grade < 0 || grade > 100) {
      alert('Ingresa una calificacion valida (0-100)')
      return
    }
    
    try {
      const task = tasks.find(t => t.id === taskId)
      const taskIndex = tasks.findIndex(t => t.id === taskId)
      
      if (task && task.submissions) {
        const submissionIndex = task.submissions.findIndex(s => s._id === submissionId)
        if (submissionIndex !== -1) {
          const updatedTasks = [...tasks]
          updatedTasks[taskIndex].submissions[submissionIndex] = {
            ...updatedTasks[taskIndex].submissions[submissionIndex],
            graded: true,
            grade: grade,
            feedback: feedback
          }
          setTasks(updatedTasks)
          alert(`Calificacion asignada: ${grade}/100`)
        }
      }
    } catch (error) {
      console.error('Error calificando:', error)
      alert('Error al calificar')
    }
  }

  const handleEditClass = () => {
    const newName = prompt('Nuevo nombre de la clase:', classData.name)
    const newSubject = prompt('Nueva materia:', classData.subject)
    const newDescription = prompt('Nueva descripcion:', classData.description)
    
    if (newName || newSubject || newDescription) {
      alert('Funcionalidad de edicion lista')
    }
  }

  if (loading) return <div className="loading"><div className="loading-spinner"></div></div>
  if (!classData) return null

  return (
    <div className="dashboard-background">
      <div className="container" style={{ marginTop: '30px', paddingBottom: '40px' }}>
        <div className="card" style={{ marginBottom: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h1>{classData.name}</h1>
              <p style={{ color: 'rgba(255, 255, 255, 0.7)', marginBottom: '10px' }}>{classData.subject}</p>
              <p style={{ marginBottom: '15px' }}>{classData.description || 'Sin descripcion'}</p>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              {user.role === 'profesor' && (
                <button onClick={handleEditClass} className="btn btn-secondary">
                  Editar Clase
                </button>
              )}
              <button onClick={() => navigate('/')} className="btn btn-secondary">
                Volver
              </button>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
            <div>
              <span style={{ color: '#9ca3af', fontSize: '14px' }}>Codigo: </span>
              <strong style={{ color: 'white', fontSize: '16px' }}>{classData.classCode}</strong>
            </div>
            {user.role === 'profesor' && (
              <div>
                <span style={{ color: '#9ca3af', fontSize: '14px' }}>Estudiantes: </span>
                <strong style={{ color: 'white', fontSize: '16px' }}>{classData.students?.length || 0}</strong>
              </div>
            )}
            <div>
              <span style={{ color: '#9ca3af', fontSize: '14px' }}>Tareas: </span>
              <strong style={{ color: 'white', fontSize: '16px' }}>{tasks.length}</strong>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2>Tareas</h2>
            {user.role === 'profesor' && (
              <button onClick={() => setShowTaskForm(true)} className="btn btn-primary">
                Crear Tarea
              </button>
            )}
          </div>

          {showTaskForm && (
            <div style={{ marginBottom: '30px', padding: '25px', backgroundColor: 'rgba(255, 255, 255, 0.05)', borderRadius: '12px' }}>
              <h3 style={{ marginBottom: '20px', color: 'white' }}>Crear Nueva Tarea</h3>
              <form onSubmit={handleCreateTask}>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: 'white' }}>Titulo</label>
                  <input type="text" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} className="input" required />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: 'white' }}>Descripcion</label>
                  <textarea value={taskDescription} onChange={(e) => setTaskDescription(e.target.value)} className="input" rows="4" required />
                </div>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: 'white' }}>Fecha de Entrega</label>
                  <input type="date" value={taskDueDate} onChange={(e) => setTaskDueDate(e.target.value)} className="input" required min={new Date().toISOString().split('T')[0]} />
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" onClick={() => setShowTaskForm(false)} className="btn btn-secondary">Cancelar</button>
                  <button type="submit" className="btn btn-primary" disabled={submittingTask}>
                    {submittingTask ? 'Creando...' : 'Crear Tarea'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {tasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '50px' }}>
              <p style={{ fontSize: '18px', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '10px' }}>
                {user.role === 'profesor' 
                  ? 'Aun no has creado tareas para esta clase' 
                  : 'No hay tareas asignadas por el momento'}
              </p>
              <p style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                {user.role === 'profesor' 
                  ? 'Crea tu primera tarea usando el boton de arriba' 
                  : 'El profesor agregara tareas pronto'}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Titulo</th>
                    <th>Descripcion</th>
                    <th>Fecha Limite</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => (
                    <tr key={task.id}>
                      <td style={{ minWidth: '150px' }}>
                        <strong>{task.title}</strong>
                      </td>
                      <td style={{ maxWidth: '300px' }}>
                        <div style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.7)' }}>
                          {task.description.substring(0, 100)}{task.description.length > 100 ? '...' : ''}
                        </div>
                      </td>
                      <td style={{ minWidth: '120px' }}>
                        {new Date(task.dueDate).toLocaleDateString()}
                      </td>
                      <td style={{ minWidth: '120px' }}>
                        {user.role === 'alumno' ? (
                          task.userSubmission ? (
                            <span className="badge badge-success">Entregada</span>
                          ) : (
                            <span className="badge badge-warning">Pendiente</span>
                          )
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            <span className="badge badge-info">
                              {task.submissions?.length || 0} entregas
                            </span>
                            {task.submissions?.length > 0 && (
                              <button 
                                onClick={() => setShowSubmissions(showSubmissions === task.id ? null : task.id)}
                                className="btn btn-secondary"
                                style={{ padding: '3px 8px', fontSize: '12px' }}
                              >
                                {showSubmissions === task.id ? 'Ocultar' : 'Ver'}
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      <td style={{ minWidth: '150px' }}>
                        {user.role === 'alumno' ? (
                          !task.userSubmission ? (
                            <button 
                              onClick={() => handleSubmitTask(task.id)} 
                              className="btn btn-success" 
                              style={{ padding: '8px 16px', fontSize: '14px' }}
                            >
                              Entregar
                            </button>
                          ) : (
                            <span style={{ color: '#34d399', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                              Entregado el {new Date(task.userSubmission.submittedAt).toLocaleDateString()}
                            </span>
                          )
                        ) : (
                          <div style={{ display: 'flex', gap: '5px' }}>
                            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                              Editar
                            </button>
                            <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: '12px' }}>
                              Eliminar
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {user.role === 'profesor' && tasks.map(task => 
            showSubmissions === task.id && task.submissions?.length > 0 && (
              <div key={`submissions-${task.id}`} style={{ marginTop: '30px', padding: '20px', backgroundColor: 'rgba(0, 0, 0, 0.3)', borderRadius: '10px' }}>
                <h3 style={{ marginBottom: '15px', color: 'white' }}>
                  Entregas para: {task.title}
                </h3>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table" style={{ backgroundColor: 'rgba(0, 0, 0, 0.2)' }}>
                    <thead>
                      <tr>
                        <th>Estudiante</th>
                        <th>Fecha de Entrega</th>
                        <th>Archivo</th>
                        <th>Comentario</th>
                        <th>Calificacion</th>
                        <th>Feedback</th>
                        <th>Accion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {task.submissions.map((submission, idx) => (
                        <tr key={idx}>
                          <td>{submission.studentName}</td>
                          <td>{new Date(submission.submittedAt).toLocaleString()}</td>
                          <td>
                            {submission.fileName ? (
                              <button 
                                onClick={() => window.open(`http://localhost:5000/${submission.filePath}`, '_blank')}
                                className="btn btn-secondary"
                                style={{ padding: '4px 8px', fontSize: '12px' }}
                              >
                                Ver
                              </button>
                            ) : 'Sin archivo'}
                          </td>
                          <td>{submission.comment || 'Sin comentario'}</td>
                          <td style={{ minWidth: '120px' }}>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              defaultValue={submission.grade || ''}
                              onChange={(e) => handleGradeChange(submission._id || idx, e.target.value)}
                              className="input"
                              style={{ width: '80px', padding: '6px', background: 'rgba(255, 255, 255, 0.1)', color: 'white' }}
                              placeholder="0-100"
                            />
                          </td>
                          <td>
                            <textarea
                              defaultValue={submission.feedback || ''}
                              onChange={(e) => handleFeedbackChange(submission._id || idx, e.target.value)}
                              className="input"
                              rows="2"
                              style={{ width: '200px', padding: '6px', background: 'rgba(255, 255, 255, 0.1)', color: 'white' }}
                              placeholder="Feedback"
                            />
                          </td>
                          <td>
                            <button
                              onClick={() => handleGradeSubmit(task.id, submission._id || idx)}
                              className="btn btn-primary"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              Calificar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          )}
        </div>

        {user.role === 'profesor' && classData.students && classData.students.length > 0 && (
          <div className="card">
            <h2 style={{ marginBottom: '20px' }}>Estudiantes Inscritos ({classData.students.length})</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Fecha de Ingreso</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {classData.students.map((student, index) => (
                  <tr key={index}>
                    <td>{student.studentName}</td>
                    <td>{student.studentEmail}</td>
                    <td>{new Date(student.joinedAt).toLocaleDateString()}</td>
                    <td>
                      <button 
                        className="btn btn-danger" 
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                        onClick={() => {
                          if (window.confirm('¿Eliminar a este estudiante de la clase?')) {
                            alert('Funcionalidad de eliminacion lista')
                          }
                        }}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/classes" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/create-class" element={<ProtectedRoute allowedRoles={['profesor']}><CreateClass /></ProtectedRoute>} />
        <Route path="/join-class" element={<ProtectedRoute allowedRoles={['alumno']}><JoinClass /></ProtectedRoute>} />
        <Route path="/classes/:id" element={<ProtectedRoute><ClassDetail /></ProtectedRoute>} />
      </Routes>
      {/* BIEN ASSISTANT - Aparece en todas las páginas cuando el usuario está autenticado */}
      <BienAssistant />
    </AuthProvider>
  )
}

export default App