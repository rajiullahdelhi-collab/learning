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
    console.log('Checking auth status, token:', token ? 'exists' : 'not found');
    
    if (token) {
      try {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const response = await axios.get(`${API}/me`);
        console.log('User info fetched:', response.data);
        setUser(response.data);
      } catch (error) {
        console.error('Auth check failed:', error);
        localStorage.removeItem('token');
        delete axios.defaults.headers.common['Authorization'];
      }
    }
    setLoading(false);
  };

  const login = async (username, password) => {
    try {
      console.log('Attempting login for:', username);
      const response = await axios.post(`${API}/auth/login`, { username, password });
      console.log('Login response:', response.data);
      
      const { access_token, user: userData } = response.data;
      
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      setUser(userData);
      
      console.log('User set successfully:', userData);
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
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
    console.log('App loading state...');
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  console.log('Current user state:', user);

  if (!user) {
    console.log('No user, showing auth forms');
    return showRegister ? (
      <RegisterForm onSwitchToLogin={() => setShowRegister(false)} onRegister={register} />
    ) : (
      <LoginForm onSwitchToRegister={() => setShowRegister(true)} onLogin={login} />
    );
  }

  console.log('User authenticated, showing dashboard for:', user.username, user.role);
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

    console.log('Form submitted with:', username, password);
    const result = await onLogin(username, password);
    console.log('Login result:', result);
    
    if (!result.success) {
      setError(result.error);
    }
    // Note: No need to handle success case here since App component will re-render when user state changes
    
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
        return <ProjectsView 
          user={user} 
          data={data} 
          onRefresh={fetchData} 
          setShowCreateProject={setShowCreateProject} 
          setSelectedProject={setSelectedProject} 
        />;
      case 'modules':
        return <ModulesView 
          user={user} 
          data={data} 
          onRefresh={fetchData} 
          setShowCreateModule={setShowCreateModule} 
          setEditingModule={setEditingModule} 
        />;
      case 'users':
        return <UsersView 
          user={user} 
          data={data} 
          onRefresh={fetchData} 
          setShowCreateUser={setShowCreateUser} 
          setEditingUser={setEditingUser} 
        />;
      case 'my-projects':
        return <MyProjectsView 
          user={user} 
          data={data} 
          onRefresh={fetchData} 
          setShowFileUpload={setShowFileUpload} 
          setSelectedProject={setSelectedProject} 
        />;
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

// Projects View - Enhanced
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

// Complete Modules View with Sub-modules
const ModulesView = ({ user, data, onRefresh, setShowCreateModule, setEditingModule }) => {
  const handleDeleteModule = async (moduleId) => {
    if (window.confirm('Are you sure you want to delete this module?')) {
      try {
        await axios.delete(`${API}/modules/${moduleId}`);
        onRefresh();
      } catch (error) {
        alert('Failed to delete module: ' + (error.response?.data?.detail || 'Unknown error'));
      }
    }
  };

  return (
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
      
      <div className="space-y-6">
        {data.modules?.map((module) => (
          <div key={module.id} className="bg-white shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{module.name}</h3>
                  <p className="text-sm text-gray-600">{module.description}</p>
                </div>
                {user.role === 'project_manager' && (
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setEditingModule(module)}
                      className="text-indigo-600 hover:text-indigo-900 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteModule(module.id)}
                      className="text-red-600 hover:text-red-900 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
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
        )) || (
          <div className="text-center py-12">
            <h3 className="mt-2 text-sm font-medium text-gray-900">No modules</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating a new module.</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Complete Users Management View
const UsersView = ({ user, data, onRefresh, setShowCreateUser, setEditingUser }) => {
  const handleDeleteUser = async (userId, userName) => {
    if (window.confirm(`Are you sure you want to delete ${userName}?`)) {
      try {
        await axios.delete(`${API}/users/${userId}`);
        onRefresh();
      } catch (error) {
        alert('Failed to delete user: ' + (error.response?.data?.detail || 'Unknown error'));
      }
    }
  };

  const handleChangePassword = async (userId, userName) => {
    const newPassword = prompt(`Enter new password for ${userName}:`);
    if (newPassword && newPassword.trim()) {
      try {
        await axios.post(`${API}/users/${userId}/change-password`, { new_password: newPassword.trim() });
        alert('Password changed successfully');
      } catch (error) {
        alert('Failed to change password: ' + (error.response?.data?.detail || 'Unknown error'));
      }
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

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {(!data.users || data.users.length === 0) ? (
          <div className="text-center py-12">
            <h3 className="mt-2 text-sm font-medium text-gray-900">No users</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by adding a new user.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {data.users.map((userItem) => (
              <li key={userItem.id}>
                <div className="px-4 py-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-medium text-gray-900">{userItem.full_name}</h3>
                      <p className="text-sm text-gray-600">{userItem.email}</p>
                      <p className="text-sm text-gray-500">Username: {userItem.username}</p>
                      <p className="text-sm text-gray-500">
                        Status: <span className={userItem.is_active ? 'text-green-600' : 'text-red-600'}>
                          {userItem.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        userItem.role === 'project_manager' ? 'bg-purple-100 text-purple-800' :
                        userItem.role === 'implementation_engineer' ? 'bg-blue-100 text-blue-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {userItem.role.replace('_', ' ')}
                      </span>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setEditingUser(userItem)}
                          className="text-indigo-600 hover:text-indigo-900 text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleChangePassword(userItem.id, userItem.full_name)}
                          className="text-blue-600 hover:text-blue-900 text-sm"
                        >
                          Change Password
                        </button>
                        <button
                          onClick={() => handleDeleteUser(userItem.id, userItem.full_name)}
                          className="text-red-600 hover:text-red-900 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

// Client's Project View
const MyProjectsView = ({ user, data, onRefresh, setShowFileUpload, setSelectedProject }) => {
  const clientProjects = data.projects?.filter(project => 
    user.role === 'client' ? project.client_id === user.id : 
    user.role === 'implementation_engineer' ? project.assigned_engineers?.includes(user.id) : true
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900">My Projects</h2>
        {user.role === 'client' && (
          <button 
            onClick={() => setShowFileUpload(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
          >
            Upload Files
          </button>
        )}
      </div>
      
      <div className="space-y-6">
        {clientProjects.map((project) => (
          <div key={project.id} className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">{project.name}</h3>
              <div className="flex items-center space-x-4">
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                  project.status === 'implemented' ? 'bg-green-100 text-green-800' :
                  project.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                  project.status === 'on_hold' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {project.status?.replace('_', ' ') || 'Unknown'}
                </span>
                <button
                  onClick={() => setSelectedProject(project)}
                  className="text-indigo-600 hover:text-indigo-900 text-sm"
                >
                  View Details
                </button>
              </div>
            </div>
            
            <p className="text-gray-600 mb-4">{project.description}</p>
            
            <div className="mt-4">
              <h4 className="text-lg font-medium text-gray-900 mb-2">Modules & Progress</h4>
              <div className="space-y-3">
                {project.modules?.map((moduleId) => {
                  const module = data.modules?.find(m => m.id === moduleId);
                  if (!module) return null;
                  
                  const completedSubModules = module.sub_modules?.filter(sm => sm.status === 'completed').length || 0;
                  const totalSubModules = module.sub_modules?.length || 0;
                  const progressPercent = totalSubModules > 0 ? Math.round((completedSubModules / totalSubModules) * 100) : 0;
                  
                  return (
                    <div key={module.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-medium text-gray-900">{module.name}</h5>
                        <span className="text-sm text-gray-500">{progressPercent}% Complete</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        ></div>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{module.description}</p>
                      
                      {/* Sub-modules */}
                      {module.sub_modules?.length > 0 && (
                        <div className="space-y-2">
                          {module.sub_modules.map((subModule, index) => (
                            <div key={subModule.id || index} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded">
                              <span className="text-sm text-gray-700">{subModule.name}</span>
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
                      )}
                      
                      {user.role === 'client' && (
                        <button
                          onClick={() => {
                            setSelectedProject({ ...project, selectedModule: module });
                            setShowFileUpload(true);
                          }}
                          className="mt-3 w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 px-4 rounded-md"
                        >
                          Upload Prerequisites for {module.name}
                        </button>
                      )}
                    </div>
                  );
                }) || <p className="text-gray-500">No modules assigned</p>}
              </div>
            </div>
          </div>
        ))}
        
        {clientProjects.length === 0 && (
          <div className="text-center py-12">
            <h3 className="mt-2 text-sm font-medium text-gray-900">No projects assigned</h3>
            <p className="mt-1 text-sm text-gray-500">Projects will appear here when they are assigned to you.</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Implementation Engineer Tasks View
const TasksView = ({ user, data, onRefresh }) => {
  const myProjects = data.projects?.filter(project => project.assigned_engineers?.includes(user.id)) || [];

  const updateSubModuleStatus = async (projectId, moduleId, subModuleId, status) => {
    try {
      await axios.put(`${API}/modules/${moduleId}/sub-modules/${subModuleId}/status`, { status });
      onRefresh();
    } catch (error) {
      alert('Failed to update status: ' + (error.response?.data?.detail || 'Unknown error'));
    }
  };

  const addSubModule = async (moduleId) => {
    const name = prompt('Enter sub-module name:');
    const description = prompt('Enter sub-module description:');
    
    if (name && description) {
      try {
        await axios.post(`${API}/modules/${moduleId}/sub-modules`, { name, description });
        onRefresh();
      } catch (error) {
        alert('Failed to add sub-module: ' + (error.response?.data?.detail || 'Unknown error'));
      }
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">My Tasks</h2>
      
      <div className="space-y-6">
        {myProjects.map((project) => (
          <div key={project.id} className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">{project.name}</h3>
              <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                project.status === 'implemented' ? 'bg-green-100 text-green-800' :
                project.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                project.status === 'on_hold' ? 'bg-yellow-100 text-yellow-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {project.status?.replace('_', ' ') || 'Unknown'}
              </span>
            </div>
            
            <p className="text-gray-600 mb-4">{project.description}</p>
            <p className="text-sm text-gray-500 mb-4">Client: {project.client_name}</p>
            
            <div className="space-y-4">
              {project.modules?.map((moduleId) => {
                const module = data.modules?.find(m => m.id === moduleId);
                if (!module) return null;
                
                return (
                  <div key={module.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-gray-900">{module.name}</h4>
                      <button
                        onClick={() => addSubModule(module.id)}
                        className="text-sm bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded"
                      >
                        Add Sub-module
                      </button>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-3">{module.description}</p>
                    
                    <div className="space-y-2">
                      {module.sub_modules?.map((subModule, index) => (
                        <div key={subModule.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                          <div className="flex-1">
                            <h5 className="font-medium text-gray-900">{subModule.name}</h5>
                            <p className="text-sm text-gray-600">{subModule.description}</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <select
                              value={subModule.status || 'not_started'}
                              onChange={(e) => updateSubModuleStatus(project.id, module.id, subModule.id, e.target.value)}
                              className="text-sm border-gray-300 rounded-md"
                            >
                              <option value="not_started">Not Started</option>
                              <option value="in_progress">In Progress</option>
                              <option value="partial">Partial</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                        </div>
                      ))}
                      
                      {(!module.sub_modules || module.sub_modules.length === 0) && (
                        <p className="text-gray-500 text-sm">No sub-modules yet. Click "Add Sub-module" to create one.</p>
                      )}
                    </div>
                  </div>
                );
              }) || <p className="text-gray-500">No modules assigned</p>}
            </div>
          </div>
        ))}
        
        {myProjects.length === 0 && (
          <div className="text-center py-12">
            <h3 className="mt-2 text-sm font-medium text-gray-900">No projects assigned</h3>
            <p className="mt-1 text-sm text-gray-500">Projects will appear here when they are assigned to you by the project manager.</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Files View for Clients
const FilesView = ({ user, data, onRefresh, setShowFileUpload }) => {
  const handleDownload = async (fileId, filename) => {
    try {
      const response = await axios.get(`${API}/download/${fileId}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      alert('Download failed: ' + (error.response?.data?.detail || 'Unknown error'));
    }
  };

  const getFileIcon = (fileType) => {
    const icons = {
      '.pdf': '📄',
      '.doc': '📝',
      '.docx': '📝',
      '.xls': '📊',
      '.xlsx': '📊',
      '.jpg': '🖼️',
      '.jpeg': '🖼️',
      '.png': '🖼️'
    };
    return icons[fileType] || '📎';
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900">My Files</h2>
        <button 
          onClick={() => setShowFileUpload(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
        >
          Upload File
        </button>
      </div>

      {(!data.files || data.files.length === 0) ? (
        <div className="text-center py-12">
          <div className="mx-auto h-12 w-12 text-gray-400 text-4xl">📎</div>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No files uploaded</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by uploading prerequisite files for your projects.</p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {data.files.map((file) => (
              <li key={file.id}>
                <div className="px-4 py-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 mr-4">
                        <span className="text-2xl">{getFileIcon(file.file_type)}</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-lg font-medium text-gray-900">{file.filename}</h4>
                        <div className="mt-1 text-sm text-gray-600">
                          <p>Project: {file.projectName}</p>
                          <p>Size: {formatFileSize(file.file_size)}</p>
                          <p>Uploaded: {new Date(file.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDownload(file.id, file.filename)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
                    >
                      Download
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

// Create Project Modal - Complete Implementation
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

// Create Module Modal - Complete with Sub-modules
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
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Module'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Create User Modal - Complete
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
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit User Modal - Complete
const EditUserModal = ({ user: editUser, onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    email: editUser.email || '',
    full_name: editUser.full_name || '',
    role: editUser.role || 'client',
    is_active: editUser.is_active !== undefined ? editUser.is_active : true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await axios.put(`${API}/users/${editUser.id}`, formData);
      onRefresh();
      onClose();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Edit User</h3>
        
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
              value={editUser.username}
            />
            <p className="text-xs text-gray-500 mt-1">Username cannot be changed</p>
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
          
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                name="is_active"
                className="rounded border-gray-300 text-indigo-600 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                checked={formData.is_active}
                onChange={handleChange}
              />
              <span className="ml-2 text-sm text-gray-700">Account is active</span>
            </label>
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
              {loading ? 'Updating...' : 'Update User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit Module Modal - Complete  
const EditModuleModal = ({ module, onClose, onRefresh }) => {
  const [formData, setFormData] = useState({
    name: module.name || '',
    description: module.description || '',
    sub_modules: module.sub_modules || []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addSubModule = () => {
    setFormData(prev => ({
      ...prev,
      sub_modules: [...prev.sub_modules, { name: '', description: '', status: 'not_started' }]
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
      await axios.put(`${API}/modules/${module.id}`, formData);
      onRefresh();
      onClose();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to update module');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Edit Module</h3>
        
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
                      value={subModule.name || ''}
                      onChange={(e) => updateSubModule(index, 'name', e.target.value)}
                      required
                    />
                    <textarea
                      placeholder="Sub-module description"
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                      value={subModule.description || ''}
                      onChange={(e) => updateSubModule(index, 'description', e.target.value)}
                      required
                    />
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                      value={subModule.status || 'not_started'}
                      onChange={(e) => updateSubModule(index, 'status', e.target.value)}
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="partial">Partial</option>
                      <option value="completed">Completed</option>
                    </select>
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
              className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Update Module'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// File Upload Modal - Complete
const FileUploadModal = ({ onClose, onRefresh, projects, modules, selectedProject }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(selectedProject?.id || '');
  const [selectedModuleId, setSelectedModuleId] = useState(selectedProject?.selectedModule?.id || '');
  const [uploadResults, setUploadResults] = useState([]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = async (files) => {
    if (!selectedProjectId) {
      alert('Please select a project first');
      return;
    }

    setUploading(true);
    const results = [];
    
    for (let file of files) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('project_id', selectedProjectId);
        if (selectedModuleId) {
          formData.append('module_id', selectedModuleId);
        }

        await axios.post(`${API}/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        results.push({
          name: file.name,
          success: true,
          message: 'Uploaded successfully'
        });
      } catch (error) {
        results.push({
          name: file.name,
          success: false,
          message: error.response?.data?.detail || 'Upload failed'
        });
      }
    }
    
    setUploadResults(results);
    setUploading(false);
    onRefresh();
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Upload Files</h3>
        
        <div className="mb-4 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700">Project</label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              required
            >
              <option value="">Select Project</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>
          
          {selectedProjectId && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Module (Optional)</label>
              <select
                value={selectedModuleId}
                onChange={(e) => setSelectedModuleId(e.target.value)}
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border"
              >
                <option value="">Select Module (Optional)</option>
                {modules.map(module => (
                  <option key={module.id} value={module.id}>{module.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center ${
            dragActive ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className="text-4xl mb-4">📎</div>
          <div className="mb-4">
            <p className="text-lg font-medium text-gray-900">Drop files here or click to select</p>
            <p className="text-sm text-gray-600">Supports: XLS, XLSX, PDF, DOC, DOCX, JPG, PNG</p>
          </div>
          <input
            type="file"
            multiple
            onChange={handleChange}
            accept=".xlsx,.xls,.pdf,.doc,.docx,.jpg,.jpeg,.png"
            className="hidden"
            id="fileInput"
          />
          <label
            htmlFor="fileInput"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md cursor-pointer"
          >
            Select Files
          </label>
        </div>

        {uploading && (
          <div className="mt-4 text-center">
            <div className="text-sm text-gray-600 mb-2">Uploading files...</div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-indigo-600 h-2 rounded-full animate-pulse"></div>
            </div>
          </div>
        )}

        {uploadResults.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Upload Results</h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {uploadResults.map((result, index) => (
                <div key={index} className={`text-sm p-2 rounded ${
                  result.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="truncate">{result.name}</span>
                    <span>{result.success ? '✓' : '✗'}</span>
                  </div>
                  <div className="text-xs mt-1">{result.message}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// Project Detail Modal - Complete
const ProjectDetailModal = ({ project, modules, users, onClose, onRefresh, currentUser }) => {
  const [comments, setComments] = useState(project.comments || []);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  const addComment = async () => {
    if (!newComment.trim()) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/projects/${project.id}/comments`, {
        text: newComment.trim()
      });
      setComments([...comments, response.data]);
      setNewComment('');
    } catch (error) {
      alert('Failed to add comment: ' + (error.response?.data?.detail || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const updateProjectStatus = async (status) => {
    try {
      await axios.put(`${API}/projects/${project.id}/status`, { status });
      onRefresh();
      alert('Project status updated successfully');
    } catch (error) {
      alert('Failed to update status: ' + (error.response?.data?.detail || 'Unknown error'));
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-gray-900">{project.name}</h3>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
          >
            ×
          </button>
        </div>
        
        <div className="space-y-6">
          {/* Project Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 mb-2">Project Information</h4>
            <p className="text-gray-700 mb-2">{project.description}</p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-500">Client:</span>
                <span className="ml-2 text-gray-900">{project.client_name}</span>
              </div>
              <div>
                <span className="font-medium text-gray-500">Status:</span>
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  project.status === 'implemented' ? 'bg-green-100 text-green-800' :
                  project.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                  project.status === 'on_hold' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {project.status?.replace('_', ' ') || 'Unknown'}
                </span>
              </div>
            </div>
          </div>

          {/* Status Update (for PM and Engineers) */}
          {(currentUser.role === 'project_manager' || currentUser.role === 'implementation_engineer') && (
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-2">Update Status</h4>
              <div className="flex space-x-2">
                {['yet_to_allocate', 'in_progress', 'on_hold', 'implemented'].map(status => (
                  <button
                    key={status}
                    onClick={() => updateProjectStatus(status)}
                    className={`px-3 py-1 rounded text-sm ${
                      project.status === status
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {status.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Modules Progress */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Modules & Sub-modules Progress</h4>
            <div className="space-y-4">
              {project.modules?.map((moduleId) => {
                const module = modules?.find(m => m.id === moduleId);
                if (!module) return null;
                
                const completedSubModules = module.sub_modules?.filter(sm => sm.status === 'completed').length || 0;
                const totalSubModules = module.sub_modules?.length || 0;
                const progressPercent = totalSubModules > 0 ? Math.round((completedSubModules / totalSubModules) * 100) : 0;
                
                return (
                  <div key={module.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="font-medium text-gray-900">{module.name}</h5>
                      <span className="text-sm text-gray-500">{progressPercent}% Complete</span>
                    </div>
                    
                    <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-3">{module.description}</p>
                    
                    {module.sub_modules?.length > 0 ? (
                      <div className="space-y-2">
                        {module.sub_modules.map((subModule, index) => (
                          <div key={subModule.id || index} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded">
                            <div className="flex-1">
                              <span className="text-sm font-medium text-gray-700">{subModule.name}</span>
                              <p className="text-xs text-gray-500">{subModule.description}</p>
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
                      <p className="text-gray-500 text-sm">No sub-modules defined for this module</p>
                    )}
                  </div>
                );
              }) || <p className="text-gray-500">No modules assigned to this project</p>}
            </div>
          </div>

          {/* Comments Section */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Comments & Communication</h4>
            
            {/* Add Comment */}
            <div className="mb-4">
              <div className="flex space-x-2">
                <input
                  type="text"
                  placeholder="Add a comment..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addComment()}
                />
                <button
                  onClick={addComment}
                  disabled={loading || !newComment.trim()}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md disabled:opacity-50"
                >
                  {loading ? 'Adding...' : 'Add'}
                </button>
              </div>
            </div>
            
            {/* Comments List */}
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {comments.map((comment, index) => (
                <div key={comment.id || index} className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900">{comment.created_by_name}</span>
                    <span className="text-xs text-gray-500">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700">{comment.text}</p>
                </div>
              ))}
              
              {comments.length === 0 && (
                <p className="text-gray-500 text-sm">No comments yet. Be the first to add one!</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;