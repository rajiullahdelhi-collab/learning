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
        console.error('Auth check failed:', error);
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
    files: [],
    stats: null
  });

  // Modal states
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showCreateModule, setShowCreateModule] = useState(false);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editingModule, setEditingModule] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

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
        projects: responses[0].data,
        modules: responses[1].data,
        stats: responses[2].data,
        users: responses[3]?.data || []
      });

      // Fetch files for client
      if (user.role === 'client') {
        const allFiles = [];
        for (const project of responses[0].data) {
          try {
            const filesRes = await axios.get(`${API}/files/${project.id}`);
            allFiles.push(...filesRes.data.map(file => ({ ...file, projectName: project.name })));
          } catch (error) {
            console.error(`Failed to fetch files for project ${project.id}:`, error);
          }
        }
        setData(prev => ({ ...prev, files: allFiles }));
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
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
    switch (currentView) {
      case 'dashboard':
        return <DashboardView user={user} data={data} />;
      case 'projects':
        return <ProjectsView user={user} data={data} onRefresh={fetchData} setShowCreateProject={setShowCreateProject} setSelectedProject={setSelectedProject} />;
      case 'modules':
        return <ModulesView user={user} data={data} onRefresh={fetchData} setShowCreateModule={setShowCreateModule} setEditingModule={setEditingModule} />;
      case 'users':
        return <UsersView user={user} data={data} onRefresh={fetchData} setShowCreateUser={setShowCreateUser} setEditingUser={setEditingUser} />;
      case 'my-projects':
        return <MyProjectsView user={user} data={data} onRefresh={fetchData} setShowFileUpload={setShowFileUpload} setSelectedProject={setSelectedProject} />;
      case 'tasks':
        return <TasksView user={user} data={data} onRefresh={fetchData} />;
      case 'files':
        return <FilesView user={user} data={data} onRefresh={fetchData} setShowFileUpload={setShowFileUpload} />;
      default:
        return <DashboardView user={user} data={data} />;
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
          users={data.users.filter(u => u.role === 'client')}
          engineers={data.users.filter(u => u.role === 'implementation_engineer')}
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

      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onRefresh={fetchData}
        />
      )}

      {editingModule && (
        <EditModuleModal
          module={editingModule}
          onClose={() => setEditingModule(null)}
          onRefresh={fetchData}
        />
      )}

      {showFileUpload && (
        <FileUploadModal
          onClose={() => {
            setShowFileUpload(false);
            setSelectedProject(null);
          }}
          onRefresh={fetchData}
          projects={data.projects}
          modules={data.modules}
          selectedProject={selectedProject}
        />
      )}

      {selectedProject && (
        <ProjectDetailModal
          project={selectedProject}
          modules={data.modules}
          users={data.users}
          onClose={() => setSelectedProject(null)}
          onRefresh={fetchData}
          currentUser={user}
        />
      )}
    </div>
  );
};

// Dashboard View
const DashboardView = ({ user, data }) => (
  <div className="space-y-6">
    <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
    
    {/* Stats Cards */}
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center text-white">📋</div>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dt className="text-sm font-medium text-gray-500 truncate">Projects</dt>
              <dd className="text-lg font-medium text-gray-900">{data.projects?.length || 0}</dd>
            </div>
          </div>
        </div>
      </div>

      {user.role !== 'client' && (
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center text-white">⚙️</div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dt className="text-sm font-medium text-gray-500 truncate">Modules</dt>
                <dd className="text-lg font-medium text-gray-900">{data.modules?.length || 0}</dd>
              </div>
            </div>
          </div>
        </div>
      )}

      {user.role === 'project_manager' && (
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center text-white">👥</div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dt className="text-sm font-medium text-gray-500 truncate">Users</dt>
                <dd className="text-lg font-medium text-gray-900">{data.users?.length || 0}</dd>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* Recent Activity */}
    <div className="bg-white shadow rounded-lg">
      <div className="px-6 py-4">
        <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Recent Activity</h3>
        <div className="space-y-3">
          {data.projects?.slice(0, 5).map((project, index) => (
            <div key={project.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <div>
                <h4 className="font-medium text-gray-900">{project.name}</h4>
                <p className="text-sm text-gray-500">{project.description}</p>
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
          ))}
          {(!data.projects || data.projects.length === 0) && (
            <p className="text-gray-500 text-center py-4">No projects yet</p>
          )}
        </div>
      </div>
    </div>
  </div>
);

// Projects View
const ProjectsView = ({ user, data, onRefresh, setShowCreateProject, setSelectedProject }) => (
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

    <div className="bg-white shadow overflow-hidden sm:rounded-md">
      {(!data.projects || data.projects.length === 0) ? (
        <div className="text-center py-12">
          <h3 className="mt-2 text-sm font-medium text-gray-900">No projects</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by creating a new project.</p>
        </div>
      ) : (
        <ul className="divide-y divide-gray-200">
          {data.projects.map((project) => (
            <li key={project.id}>
              <div className="px-4 py-4 hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedProject(project)}>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-medium text-gray-900">{project.name}</h3>
                    <p className="mt-1 text-sm text-gray-600">{project.description}</p>
                    <div className="mt-2 text-sm text-gray-500">
                      Client: {project.client_name} | Modules: {project.modules?.length || 0} | Tasks: {project.subtasks?.length || 0}
                    </div>
                    {project.assigned_engineers?.length > 0 && (
                      <div className="mt-1 text-sm text-gray-500">
                        Engineers: {project.assigned_engineers.length}
                      </div>
                    )}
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
      )}
    </div>
  </div>
);

// Create Project Modal
const CreateProjectModal = ({ onClose, onRefresh, modules, users, engineers }) => {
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
      onRefresh();
      onClose();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  const handleModuleChange = (moduleId, checked) => {
    if (checked) {
      setFormData(prev => ({ ...prev, modules: [...prev.modules, moduleId] }));
    } else {
      setFormData(prev => ({ ...prev, modules: prev.modules.filter(id => id !== moduleId) }));
    }
  };

  const handleEngineerChange = (engineerId, checked) => {
    if (checked) {
      setFormData(prev => ({ ...prev, assigned_engineers: [...prev.assigned_engineers, engineerId] }));
    } else {
      setFormData(prev => ({ ...prev, assigned_engineers: prev.assigned_engineers.filter(id => id !== engineerId) }));
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Project</h3>
        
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
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              required
              rows="3"
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Client</label>
            <select
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              value={formData.client_id}
              onChange={(e) => setFormData({...formData, client_id: e.target.value})}
            >
              <option value="">Select Client</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>{user.full_name} ({user.email})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Assign Implementation Engineers</label>
            <div className="space-y-2 max-h-32 overflow-y-auto border rounded-md p-2">
              {engineers.map(engineer => (
                <label key={engineer.id} className="flex items-center">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-indigo-600 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                    checked={formData.assigned_engineers.includes(engineer.id)}
                    onChange={(e) => handleEngineerChange(engineer.id, e.target.checked)}
                  />
                  <span className="ml-2 text-sm text-gray-700">{engineer.full_name} ({engineer.email})</span>
                </label>
              ))}
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Modules</label>
            <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-2">
              {modules.map(module => (
                <label key={module.id} className="flex items-center">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-indigo-600 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                    checked={formData.modules.includes(module.id)}
                    onChange={(e) => handleModuleChange(module.id, e.target.checked)}
                  />
                  <span className="ml-2 text-sm text-gray-700">{module.name}</span>
                </label>
              ))}
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Other components will be added in the next part due to length limits...

// Placeholder components for remaining views
const ModulesView = ({ user, data, onRefresh, setShowCreateModule, setEditingModule }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-3xl font-bold text-gray-900">Modules</h2>
      {user.role === 'project_manager' && (
        <button 
          onClick={() => setShowCreateModule(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
        >
          Create Module
        </button>
      )}
    </div>
    
    <div className="text-center py-12">
      <p className="text-gray-500">Modules management coming soon...</p>
    </div>
  </div>
);

const UsersView = ({ user, data, onRefresh, setShowCreateUser, setEditingUser }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-3xl font-bold text-gray-900">Users</h2>
      <button 
        onClick={() => setShowCreateUser(true)}
        className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
      >
        Add User
      </button>
    </div>
    
    <div className="text-center py-12">
      <p className="text-gray-500">User management coming soon...</p>
    </div>
  </div>
);

const MyProjectsView = ({ user, data, onRefresh, setShowFileUpload, setSelectedProject }) => (
  <div className="space-y-6">
    <h2 className="text-3xl font-bold text-gray-900">My Projects</h2>
    <div className="text-center py-12">
      <p className="text-gray-500">My projects view coming soon...</p>
    </div>
  </div>
);

const TasksView = ({ user, data, onRefresh }) => (
  <div className="space-y-6">
    <h2 className="text-3xl font-bold text-gray-900">My Tasks</h2>
    <div className="text-center py-12">
      <p className="text-gray-500">Tasks view coming soon...</p>
    </div>
  </div>
);

const FilesView = ({ user, data, onRefresh, setShowFileUpload }) => (
  <div className="space-y-6">
    <h2 className="text-3xl font-bold text-gray-900">My Files</h2>
    <div className="text-center py-12">
      <p className="text-gray-500">Files view coming soon...</p>
    </div>
  </div>
);

// Placeholder modal components
const CreateModuleModal = ({ onClose, onRefresh }) => (
  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
    <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Create Module</h3>
      <p className="text-gray-500">Module creation coming soon...</p>
      <div className="mt-4">
        <button onClick={onClose} className="py-2 px-4 bg-gray-300 rounded-md">Close</button>
      </div>
    </div>
  </div>
);

const CreateUserModal = ({ onClose, onRefresh }) => (
  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
    <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Create User</h3>
      <p className="text-gray-500">User creation coming soon...</p>
      <div className="mt-4">
        <button onClick={onClose} className="py-2 px-4 bg-gray-300 rounded-md">Close</button>
      </div>
    </div>
  </div>
);

const EditUserModal = ({ user, onClose, onRefresh }) => (
  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
    <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Edit User</h3>
      <p className="text-gray-500">User editing coming soon...</p>
      <div className="mt-4">
        <button onClick={onClose} className="py-2 px-4 bg-gray-300 rounded-md">Close</button>
      </div>
    </div>
  </div>
);

const EditModuleModal = ({ module, onClose, onRefresh }) => (
  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
    <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Edit Module</h3>
      <p className="text-gray-500">Module editing coming soon...</p>
      <div className="mt-4">
        <button onClick={onClose} className="py-2 px-4 bg-gray-300 rounded-md">Close</button>
      </div>
    </div>
  </div>
);

const FileUploadModal = ({ onClose, onRefresh, projects, modules, selectedProject }) => (
  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
    <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Upload File</h3>
      <p className="text-gray-500">File upload coming soon...</p>
      <div className="mt-4">
        <button onClick={onClose} className="py-2 px-4 bg-gray-300 rounded-md">Close</button>
      </div>
    </div>
  </div>
);

const ProjectDetailModal = ({ project, modules, users, onClose, onRefresh, currentUser }) => (
  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
    <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium text-gray-900">Project Details</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <span className="text-2xl">&times;</span>
        </button>
      </div>
      
      <div className="space-y-4">
        <div>
          <h4 className="font-medium text-gray-900">{project.name}</h4>
          <p className="text-gray-600">{project.description}</p>
          <p className="text-sm text-gray-500">Client: {project.client_name}</p>
        </div>
        
        <div className="border-t pt-4">
          <p className="text-gray-500">Detailed project management interface coming soon...</p>
        </div>
      </div>
    </div>
  </div>
);

export default App;