import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Set up axios interceptor for authentication
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const response = await axios.get(`${API}/me`);
        setUser(response.data);
      } catch (error) {
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  };

  const login = async (username, password) => {
    try {
      const response = await axios.post(`${API}/auth/login`, { username, password });
      const { access_token, user: userData } = response.data;
      
      localStorage.setItem('token', access_token);
      setUser(userData);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || 'Login failed' };
    }
  };

  const register = async (userData) => {
    try {
      await axios.post(`${API}/auth/register`, userData);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || 'Registration failed' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return showRegister ? (
      <RegisterForm onSwitchToLogin={() => setShowRegister(false)} onRegister={register} />
    ) : (
      <LoginForm onSwitchToRegister={() => setShowRegister(true)} onLogin={login} />
    );
  }

  return <Dashboard user={user} onLogout={logout} />;
};

const LoginForm = ({ onSwitchToRegister, onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await onLogin(username, password);
    
    if (!result.success) {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Project Management System
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">Sign in to your account</p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <input
              type="text"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <input
              type="password"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="text-indigo-600 hover:text-indigo-500"
            >
              Don't have an account? Register here
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const RegisterForm = ({ onSwitchToLogin, onRegister }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    role: 'client'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await onRegister(formData);
    
    if (result.success) {
      setSuccess(true);
      setTimeout(() => onSwitchToLogin(), 2000);
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded max-w-md">
          <p>Registration successful! Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">Create Account</h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <input
              type="text"
              name="username"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Username"
              value={formData.username}
              onChange={handleChange}
            />
            <input
              type="email"
              name="email"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
            />
            <input
              type="text"
              name="full_name"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Full Name"
              value={formData.full_name}
              onChange={handleChange}
            />
            <input
              type="password"
              name="password"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
            />
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="client">Client</option>
              <option value="implementation_engineer">Implementation Engineer</option>
              <option value="project_manager">Project Manager</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="text-indigo-600 hover:text-indigo-500"
            >
              Already have an account? Sign in
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Dashboard = ({ user, onLogout }) => {
  const [currentView, setCurrentView] = useState('dashboard');
  const [data, setData] = useState({
    projects: [],
    modules: [],
    users: [],
    stats: null
  });
  const [loading, setLoading] = useState(true);

  // Modal states for all features
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showCreateModule, setShowCreateModule] = useState(false);
  const [showCreateUser, setShowCreateUser] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const requests = [
        axios.get(`${API}/projects`),
        axios.get(`${API}/modules`),
        axios.get(`${API}/dashboard/stats`)
      ];

      if (user.role === 'project_manager') {
        requests.push(axios.get(`${API}/users`));
      }

      const responses = await Promise.all(requests);
      
      setData({
        projects: responses[0].data || [],
        modules: responses[1].data || [],
        stats: responses[2].data,
        users: responses[3]?.data || []
      });
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderNavigation = () => {
    const navItems = {
      project_manager: [
        { key: 'dashboard', label: 'Dashboard' },
        { key: 'projects', label: 'Projects' },
        { key: 'modules', label: 'Modules' },
        { key: 'users', label: 'Users' }
      ],
      implementation_engineer: [
        { key: 'dashboard', label: 'Dashboard' },
        { key: 'my-projects', label: 'My Projects' },
        { key: 'tasks', label: 'My Tasks' }
      ],
      client: [
        { key: 'dashboard', label: 'Dashboard' },
        { key: 'my-projects', label: 'My Projects' },
        { key: 'files', label: 'My Files' }
      ]
    };

    return (
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900">Project Management System</h1>
              <span className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                {user.role.replace('_', ' ').toUpperCase()}
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">{user.full_name}</span>
              <button
                onClick={onLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm"
              >
                Logout
              </button>
            </div>
          </div>
          
          <div className="flex space-x-8">
            {navItems[user.role]?.map((item) => (
              <button
                key={item.key}
                onClick={() => setCurrentView(item.key)}
                className={`pb-4 border-b-2 ${
                  currentView === item.key
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="text-xl text-gray-600">Loading...</div>
        </div>
      );
    }

    switch (currentView) {
      case 'dashboard':
        return <DashboardView user={user} data={data} setShowCreateProject={setShowCreateProject} setShowCreateModule={setShowCreateModule} setShowCreateUser={setShowCreateUser} setCurrentView={setCurrentView} />;
      case 'projects':
        return <ProjectsView user={user} data={data} onRefresh={fetchData} setShowCreateProject={setShowCreateProject} />;
      case 'modules':
        return <ModulesView user={user} data={data} onRefresh={fetchData} setShowCreateModule={setShowCreateModule} />;
      case 'users':
        return <UsersView user={user} data={data} onRefresh={fetchData} setShowCreateUser={setShowCreateUser} />;
      case 'my-projects':
        return <MyProjectsView user={user} data={data} onRefresh={fetchData} />;
      case 'tasks':
        return <TasksView user={user} data={data} onRefresh={fetchData} />;
      case 'files':
        return <FilesView user={user} data={data} onRefresh={fetchData} />;
      default:
        return <DashboardView user={user} data={data} setShowCreateProject={setShowCreateProject} setShowCreateModule={setShowCreateModule} setShowCreateUser={setShowCreateUser} setCurrentView={setCurrentView} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {renderNavigation()}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          {renderContent()}
        </div>
      </main>

      {/* Modals */}
      {showCreateProject && (
        <CreateProjectModal
          onClose={() => setShowCreateProject(false)}
          onRefresh={fetchData}
          modules={data.modules}
          users={data.users}
        />
      )}
      
      {showCreateModule && (
        <CreateModuleModal
          onClose={() => setShowCreateModule(false)}
          onRefresh={fetchData}
        />
      )}

      {showCreateUser && (
        <CreateUserModal
          onClose={() => setShowCreateUser(false)}
          onRefresh={fetchData}
        />
      )}
    </div>
  );
};

// Dashboard View - Updated with correct stats and functional buttons
const DashboardView = ({ user, data, setShowCreateProject, setShowCreateModule, setShowCreateUser, setCurrentView }) => {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">Welcome, {user.full_name}!</h2>
      
      {/* Project Manager Dashboard */}
      {user.role === 'project_manager' && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center text-white">📋</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Projects</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.total_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center text-white">✅</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">Completed Projects</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.completed_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center text-white">⏳</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">Pending Projects</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.pending_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center text-white">👥</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">Users</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.total_users || 0}</dd>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <button 
                  onClick={() => setShowCreateProject(true)}
                  className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  Create Project
                </button>
                <button 
                  onClick={() => setShowCreateModule(true)}
                  className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                >
                  Create Module
                </button>
                <button 
                  onClick={() => setCurrentView('users')}
                  className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700"
                >
                  Manage Users
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Client Dashboard */}
      {user.role === 'client' && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center text-white">📋</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">My Projects</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.total_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center text-white">✅</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">Completed</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.completed_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center text-white">⏳</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">In Progress</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.in_progress_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Project Details for Client */}
          {data.stats?.project_details && data.stats.project_details.length > 0 && (
            <div className="bg-white shadow rounded-lg">
              <div className="px-6 py-4">
                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">My Projects Details</h3>
                <div className="space-y-4">
                  {data.stats.project_details.map((project) => (
                    <div key={project.id} className="border-l-4 border-blue-500 pl-4 py-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-md font-semibold text-gray-900">{project.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">Manager: {project.manager}</p>
                          <p className="text-sm text-gray-600">Engineers: {project.engineers.join(', ') || 'Not Assigned'}</p>
                        </div>
                        <div className="text-right">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            project.status === 'completed' ? 'bg-green-100 text-green-800' :
                            project.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {project.status.replace('_', ' ')}
                          </span>
                          <p className="text-sm text-gray-600 mt-2">Progress: {project.progress.toFixed(0)}%</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button 
                  onClick={() => setCurrentView('my-projects')}
                  className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  View My Projects
                </button>
                <button 
                  onClick={() => setCurrentView('files')}
                  className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-yellow-600 hover:bg-yellow-700"
                >
                  Upload Files
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Implementation Engineer Dashboard */}
      {user.role === 'implementation_engineer' && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center text-white">📋</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">Assigned Projects</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.total_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center text-white">✅</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">Completed</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.completed_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center text-white">⏳</div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dt className="text-sm font-medium text-gray-500 truncate">In Progress</dt>
                    <dd className="text-lg font-medium text-gray-900">{data.stats?.in_progress_projects || 0}</dd>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button 
                  onClick={() => setCurrentView('my-projects')}
                  className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                >
                  My Projects
                </button>
                <button 
                  onClick={() => setCurrentView('tasks')}
                  className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  My Tasks
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// Projects View 
const ProjectsView = ({ user, data, onRefresh, setShowCreateProject }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-3xl font-bold text-gray-900">Projects</h2>
      {user.role === 'project_manager' && (
        <button 
          onClick={() => setShowCreateProject(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
        >
          Create Project
        </button>
      )}
    </div>

    {data.projects.length === 0 ? (
      <div className="text-center py-12">
        <h3 className="mt-2 text-sm font-medium text-gray-900">No projects found</h3>
        <p className="mt-1 text-sm text-gray-500">Get started by creating a new project.</p>
      </div>
    ) : (
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {data.projects.map((project) => (
            <li key={project.id}>
              <div className="px-4 py-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-medium text-gray-900">{project.name}</h3>
                    <p className="mt-1 text-sm text-gray-600">{project.description}</p>
                    <div className="mt-2 text-sm text-gray-500">
                      Client: {project.client_name || 'Not assigned'} | Modules: {project.modules?.length || 0}
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    project.status === 'implemented' ? 'bg-green-100 text-green-800' :
                    project.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                    project.status === 'on_hold' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {project.status?.replace('_', ' ') || 'Unknown'}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

// Modules View 
const ModulesView = ({ user, data, onRefresh, setShowCreateModule }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-3xl font-bold text-gray-900">Modules & Sub-modules</h2>
      {user.role === 'project_manager' && (
        <button 
          onClick={() => setShowCreateModule(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
        >
          Create Module
        </button>
      )}
    </div>

    {data.modules.length === 0 ? (
      <div className="text-center py-12">
        <h3 className="mt-2 text-sm font-medium text-gray-900">No modules found</h3>
        <p className="mt-1 text-sm text-gray-500">Get started by creating a new module.</p>
      </div>
    ) : (
      <div className="space-y-6">
        {data.modules.map((module) => (
          <div key={module.id} className="bg-white shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b">
              <h3 className="text-lg font-semibold text-gray-900">{module.name}</h3>
              <p className="text-sm text-gray-600">{module.description}</p>
            </div>
            
            <div className="px-6 py-4">
              <h4 className="text-md font-medium text-gray-900 mb-3">Sub-modules</h4>
              {module.sub_modules?.length > 0 ? (
                <div className="space-y-2">
                  {module.sub_modules.map((subModule, index) => (
                    <div key={subModule.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div className="flex-1">
                        <h5 className="font-medium text-gray-900">{subModule.name}</h5>
                        <p className="text-sm text-gray-600">{subModule.description}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded ${
                        subModule.status === 'completed' ? 'bg-green-100 text-green-800' :
                        subModule.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                        subModule.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {subModule.status?.replace('_', ' ') || 'Not Started'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No sub-modules yet</p>
              )}
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

// Users View 
const UsersView = ({ user, data, onRefresh, setShowCreateUser }) => {
  const [editingUser, setEditingUser] = useState(null);
  const [changingPassword, setChangingPassword] = useState(null);

  const handleDelete = async (userId, username) => {
    if (!window.confirm(`Are you sure you want to delete user "${username}"?`)) {
      return;
    }

    try {
      await axios.delete(`${API}/users/${userId}`);
      alert('User deleted successfully!');
      onRefresh();
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to delete user');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900">Users Management</h2>
        <button 
          onClick={() => setShowCreateUser(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
        >
          Add User
        </button>
      </div>

      {data.users.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by adding a new user.</p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {data.users.map((userItem) => (
              <li key={userItem.id}>
                <div className="px-4 py-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-medium text-gray-900">{userItem.full_name}</h3>
                      <p className="text-sm text-gray-600">{userItem.email}</p>
                      <p className="text-sm text-gray-500">Username: {userItem.username}</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        userItem.role === 'project_manager' ? 'bg-purple-100 text-purple-800' :
                        userItem.role === 'implementation_engineer' ? 'bg-blue-100 text-blue-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {userItem.role.replace('_', ' ')}
                      </span>
                      <button
                        onClick={() => setEditingUser(userItem)}
                        className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setChangingPassword(userItem)}
                        className="text-blue-600 hover:text-blue-900 text-sm font-medium"
                      >
                        Change Password
                      </button>
                      <button
                        onClick={() => handleDelete(userItem.id, userItem.username)}
                        className="text-red-600 hover:text-red-900 text-sm font-medium"
                        disabled={userItem.id === user.id}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onRefresh={onRefresh}
        />
      )}

      {/* Change Password Modal */}
      {changingPassword && (
        <ChangePasswordModal
          user={changingPassword}
          onClose={() => setChangingPassword(null)}
          onRefresh={onRefresh}
        />
      )}
    </div>
  );
};

// Placeholder views for other roles
// My Projects View with detailed module and task information
const MyProjectsView = ({ user, data, onRefresh }) => {
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectDetails, setProjectDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchProjectDetails = async (projectId) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/projects/${projectId}/details`);
      setProjectDetails(response.data);
    } catch (error) {
      console.error('Failed to fetch project details:', error);
      alert('Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  const handleProjectClick = async (project) => {
    setSelectedProject(project);
    await fetchProjectDetails(project.id);
  };

  const handleStatusUpdate = async (moduleId, subModuleId, status, remarks) => {
    try {
      await axios.put(`${API}/modules/${moduleId}/sub-modules/${subModuleId}/status`, {
        status,
        remarks
      });
      alert('Status updated successfully!');
      // Refresh project details
      await fetchProjectDetails(selectedProject.id);
      onRefresh();
    } catch (error) {
      alert('Failed to update status');
    }
  };

  if (selectedProject && projectDetails) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => {
              setSelectedProject(null);
              setProjectDetails(null);
            }}
            className="text-indigo-600 hover:text-indigo-800"
          >
            ← Back to Projects
          </button>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">{projectDetails.project.name}</h2>
          <p className="text-gray-600 mb-4">{projectDetails.project.description}</p>
          
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-sm text-gray-600">Project Manager</p>
              <p className="font-medium">{projectDetails.manager_name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Implementation Engineers</p>
              <p className="font-medium">{projectDetails.engineer_names.join(', ') || 'Not Assigned'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                projectDetails.project.status === 'completed' ? 'bg-green-100 text-green-800' :
                projectDetails.project.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {projectDetails.project.status.replace('_', ' ')}
              </span>
            </div>
            <div>
              <p className="text-sm text-gray-600">Overall Progress</p>
              <div className="flex items-center space-x-2">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-600 h-2 rounded-full" 
                    style={{width: `${projectDetails.overall_progress}%`}}
                  ></div>
                </div>
                <span className="font-medium">{projectDetails.overall_progress.toFixed(0)}%</span>
              </div>
            </div>
          </div>

          <h3 className="text-xl font-semibold text-gray-900 mb-4">Modules & Tasks</h3>
          
          {projectDetails.modules.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No modules assigned to this project yet.</p>
          ) : (
            <div className="space-y-6">
              {projectDetails.modules.map((module) => (
                <div key={module.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900">{module.name}</h4>
                      <p className="text-sm text-gray-600">{module.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Module Progress</p>
                      <p className="text-lg font-bold text-green-600">{module.progress.toFixed(0)}%</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {module.sub_modules.length === 0 ? (
                      <p className="text-sm text-gray-500">No tasks in this module</p>
                    ) : (
                      module.sub_modules.map((task) => (
                        <TaskItem 
                          key={task.id}
                          task={task}
                          moduleId={module.id}
                          onStatusUpdate={handleStatusUpdate}
                          onVerification={() => fetchProjectDetails(selectedProject.id)}
                          onAddComment={() => fetchProjectDetails(selectedProject.id)}
                          userRole={user.role}
                        />
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">My Projects</h2>
      
      {data.projects.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <h3 className="mt-2 text-sm font-medium text-gray-900">No projects assigned</h3>
          <p className="mt-1 text-sm text-gray-500">You don't have any projects assigned yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {data.projects.map((project) => (
            <div 
              key={project.id}
              onClick={() => handleProjectClick(project)}
              className="bg-white shadow rounded-lg p-6 cursor-pointer hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">{project.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{project.description}</p>
                  <div className="mt-3 flex items-center space-x-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      project.status === 'completed' ? 'bg-green-100 text-green-800' :
                      project.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {project.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                <div className="ml-4">
                  <button className="text-indigo-600 hover:text-indigo-800 font-medium">
                    View Details →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Task Item Component with status update and verification functionality
const TaskItem = ({ task, moduleId, onStatusUpdate, onVerification, userRole, onAddComment }) => {
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [showVerifyForm, setShowVerifyForm] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [status, setStatus] = useState(task.status);
  const [remarks, setRemarks] = useState(task.remarks || '');
  const [verificationRemarks, setVerificationRemarks] = useState('');
  const [comment, setComment] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  const handleUpdate = () => {
    onStatusUpdate(moduleId, task.id, status, remarks);
    setShowUpdateForm(false);
  };

  const handleVerify = async (verificationStatus) => {
    try {
      await axios.put(`${API}/modules/${moduleId}/sub-modules/${task.id}/verify`, {
        verification_status: verificationStatus,
        verification_remarks: verificationRemarks
      });
      alert(`Task ${verificationStatus} successfully!`);
      onVerification(); // Refresh project details
      setShowVerifyForm(false);
      setVerificationRemarks('');
    } catch (error) {
      alert('Failed to verify task');
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) return;
    try {
      await axios.post(`${API}/modules/${moduleId}/sub-modules/${task.id}/comments`, {
        text: comment
      });
      alert('Comment added successfully!');
      setComment('');
      setShowCommentForm(false);
      if (onAddComment) onAddComment();
    } catch (error) {
      alert('Failed to add comment');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      await axios.post(`${API}/upload?module_id=${moduleId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      alert('File uploaded successfully!');
      setShowFileUpload(false);
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to upload file');
    } finally {
      setUploadingFile(false);
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'pending': return 'bg-orange-100 text-orange-800';
      case 'yet_to_start': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getVerificationColor = (status) => {
    switch(status) {
      case 'verified': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-gray-50 rounded-md p-4">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <h5 className="font-medium text-gray-900">{task.name}</h5>
          <p className="text-sm text-gray-600 mt-1">{task.description}</p>
          {task.remarks && (
            <p className="text-sm text-gray-500 mt-2 italic">Remarks: {task.remarks}</p>
          )}
          
          {/* Show comments if available */}
          {task.comments && task.comments.length > 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-xs font-medium text-gray-700">Comments:</p>
              {task.comments.map((c, idx) => (
                <div key={idx} className="bg-white rounded p-2 text-xs">
                  <p className="text-gray-600">{c.text}</p>
                  <p className="text-gray-400 text-xs mt-1">- {c.created_by_name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="ml-4 flex flex-col items-end space-y-2">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
            {task.status.replace('_', ' ')}
          </span>
          
          {/* Verification Badge */}
          {task.verification_status && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getVerificationColor(task.verification_status)}`}>
              {task.verification_status === 'pending' ? 'Not Verified' : task.verification_status}
            </span>
          )}
          
          {/* Action Buttons */}
          <div className="flex flex-col space-y-1">
            {userRole === 'implementation_engineer' && (
              <button
                onClick={() => setShowUpdateForm(!showUpdateForm)}
                className="text-xs text-indigo-600 hover:text-indigo-800"
              >
                Update Status
              </button>
            )}
            
            {userRole === 'client' && task.status === 'completed' && task.verification_status === 'pending' && (
              <button
                onClick={() => setShowVerifyForm(!showVerifyForm)}
                className="text-xs text-green-600 hover:text-green-800"
              >
                Verify Task
              </button>
            )}
            
            <button
              onClick={() => setShowCommentForm(!showCommentForm)}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Add Comment
            </button>
            
            {userRole === 'client' && (
              <button
                onClick={() => setShowFileUpload(!showFileUpload)}
                className="text-xs text-purple-600 hover:text-purple-800"
              >
                Upload File
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Status Update Form */}
      {showUpdateForm && userRole === 'implementation_engineer' && (
        <div className="mt-4 border-t border-gray-200 pt-4">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="yet_to_start">Yet to Start</option>
                <option value="in_progress">In Progress</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows="3"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Add remarks about this task..."
              />
            </div>
            <div className="flex space-x-2">
              <button
                onClick={handleUpdate}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
              >
                Update
              </button>
              <button
                onClick={() => setShowUpdateForm(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verification Form */}
      {showVerifyForm && userRole === 'client' && (
        <div className="mt-4 border-t border-gray-200 pt-4">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Verification Remarks</label>
              <textarea
                value={verificationRemarks}
                onChange={(e) => setVerificationRemarks(e.target.value)}
                rows="3"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Add remarks about verification..."
              />
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handleVerify('verified')}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
              >
                Approve
              </button>
              <button
                onClick={() => handleVerify('rejected')}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
              >
                Reject
              </button>
              <button
                onClick={() => setShowVerifyForm(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comment Form */}
      {showCommentForm && (
        <div className="mt-4 border-t border-gray-200 pt-4">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Add Comment</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows="2"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Write your comment..."
              />
            </div>
            <div className="flex space-x-2">
              <button
                onClick={handleAddComment}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
              >
                Add Comment
              </button>
              <button
                onClick={() => setShowCommentForm(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Upload */}
      {showFileUpload && userRole === 'client' && (
        <div className="mt-4 border-t border-gray-200 pt-4">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Upload File</label>
              <input
                type="file"
                onChange={handleFileUpload}
                accept=".pdf,.xlsx,.xls,.jpg,.jpeg,.png,.docx,.doc"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                disabled={uploadingFile}
              />
              <p className="text-xs text-gray-500 mt-1">Supported: PDF, Excel, Word, Images (JPG, PNG)</p>
            </div>
            {uploadingFile && <p className="text-sm text-gray-500">Uploading...</p>}
            <button
              onClick={() => setShowFileUpload(false)}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Tasks View for Implementation Engineers
const TasksView = ({ user, data, onRefresh }) => {
  return (
    <MyProjectsView user={user} data={data} onRefresh={onRefresh} />
  );
};

const FilesView = ({ user, data, onRefresh }) => (
  <div className="space-y-6">
    <h2 className="text-3xl font-bold text-gray-900">My Files</h2>
    <div className="text-center py-12">
      <h3 className="mt-2 text-sm font-medium text-gray-900">Feature coming soon</h3>
      <p className="mt-1 text-sm text-gray-500">Your uploaded files will appear here.</p>
    </div>
  </div>
);

// Enhanced Create Project Modal with module allocation and engineer assignment
const CreateProjectModal = ({ onClose, onRefresh, modules, users }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    client_id: '',
    modules: [],
    assigned_engineers: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.post(`${API}/projects`, formData);
      alert('Project created successfully!');
      onRefresh();
      onClose();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  const clients = users.filter(u => u.role === 'client');
  const engineers = users.filter(u => u.role === 'implementation_engineer');

  const handleModuleToggle = (moduleId) => {
    setFormData(prev => ({
      ...prev,
      modules: prev.modules.includes(moduleId)
        ? prev.modules.filter(id => id !== moduleId)
        : [...prev.modules, moduleId]
    }));
  };

  const handleEngineerToggle = (engineerId) => {
    setFormData(prev => ({
      ...prev,
      assigned_engineers: prev.assigned_engineers.includes(engineerId)
        ? prev.assigned_engineers.filter(id => id !== engineerId)
        : [...prev.assigned_engineers, engineerId]
    }));
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Create New Project</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Project Name</label>
            <input
              type="text"
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              required
              rows="3"
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Client</label>
            <select
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.client_id}
              onChange={(e) => setFormData({...formData, client_id: e.target.value})}
            >
              <option value="">Select Client</option>
              {clients.map(user => (
                <option key={user.id} value={user.id}>{user.full_name} ({user.email})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Assign Modules</label>
            <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-md p-3 space-y-2">
              {modules.length === 0 ? (
                <p className="text-sm text-gray-500">No modules available. Create modules first.</p>
              ) : (
                modules.map(module => (
                  <label key={module.id} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.modules.includes(module.id)}
                      onChange={() => handleModuleToggle(module.id)}
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm">{module.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Assign Implementation Engineers</label>
            <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-md p-3 space-y-2">
              {engineers.length === 0 ? (
                <p className="text-sm text-gray-500">No implementation engineers available.</p>
              ) : (
                engineers.map(engineer => (
                  <label key={engineer.id} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.assigned_engineers.includes(engineer.id)}
                      onChange={() => handleEngineerToggle(engineer.id)}
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm">{engineer.full_name} ({engineer.email})</span>
                  </label>
                ))
              )}
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Working Create Module Modal
const CreateModuleModal = ({ onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    sub_modules: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addSubModule = () => {
    setFormData(prev => ({
      ...prev,
      sub_modules: [...prev.sub_modules, { name: '', description: '' }]
    }));
  };

  const removeSubModule = (index) => {
    setFormData(prev => ({
      ...prev,
      sub_modules: prev.sub_modules.filter((_, i) => i !== index)
    }));
  };

  const updateSubModule = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      sub_modules: prev.sub_modules.map((sub, i) => 
        i === index ? { ...sub, [field]: value } : sub
      )
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.post(`${API}/modules`, formData);
      alert('Module created successfully!');
      onRefresh();
      onClose();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to create module');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Module</h3>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Module Name</label>
            <input
              type="text"
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              required
              rows="3"
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>
          
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Sub-modules</label>
              <button
                type="button"
                onClick={addSubModule}
                className="text-sm bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded"
              >
                Add Sub-module
              </button>
            </div>
            
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {formData.sub_modules.map((subModule, index) => (
                <div key={index} className="border rounded-md p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Sub-module {index + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeSubModule(index)}
                      className="text-red-600 hover:text-red-900 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Sub-module name"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                      value={subModule.name}
                      onChange={(e) => updateSubModule(index, 'name', e.target.value)}
                      required
                    />
                    <textarea
                      placeholder="Sub-module description"
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                      value={subModule.description}
                      onChange={(e) => updateSubModule(index, 'description', e.target.value)}
                      required
                    />
                  </div>
                </div>
              ))}
              
              {formData.sub_modules.length === 0 && (
                <p className="text-gray-500 text-sm">No sub-modules added yet. Click "Add Sub-module" to create one.</p>
              )}
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Module'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Working Create User Modal
const CreateUserModal = ({ onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    role: 'client'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.post(`${API}/users`, formData);
      alert('User created successfully!');
      onRefresh();
      onClose();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Create New User</h3>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Username</label>
            <input
              type="text"
              name="username"
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.username}
              onChange={handleChange}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              name="email"
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.email}
              onChange={handleChange}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Full Name</label>
            <input
              type="text"
              name="full_name"
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.full_name}
              onChange={handleChange}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              name="password"
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.password}
              onChange={handleChange}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Role</label>
            <select
              name="role"
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.role}
              onChange={handleChange}
            >
              <option value="client">Client</option>
              <option value="implementation_engineer">Implementation Engineer</option>
              <option value="project_manager">Project Manager</option>
            </select>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit User Modal
const EditUserModal = ({ user, onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    is_active: user.is_active !== undefined ? user.is_active : true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.put(`${API}/users/${user.id}`, formData);
      alert('User updated successfully!');
      onRefresh();
      onClose();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Edit User</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Username</label>
            <input
              type="text"
              disabled
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm bg-gray-100 px-3 py-2 border"
              value={user.username}
            />
            <p className="mt-1 text-xs text-gray-500">Username cannot be changed</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Full Name</label>
            <input
              type="text"
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.full_name}
              onChange={(e) => setFormData({...formData, full_name: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Role</label>
            <select
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={formData.role}
              onChange={(e) => setFormData({...formData, role: e.target.value})}
            >
              <option value="client">Client</option>
              <option value="implementation_engineer">Implementation Engineer</option>
              <option value="project_manager">Project Manager</option>
            </select>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Update User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Change Password Modal
const ChangePasswordModal = ({ user, onClose, onRefresh }) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await axios.post(`${API}/users/${user.id}/change-password`, {
        new_password: newPassword
      });
      alert('Password changed successfully!');
      onRefresh();
      onClose();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Change Password</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">User</label>
            <input
              type="text"
              disabled
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm bg-gray-100 px-3 py-2 border"
              value={`${user.full_name} (${user.username})`}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Confirm Password</label>
            <input
              type="password"
              required
              minLength={6}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
            />
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default App;