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
        return <ProjectsView user={user} data={data} onRefresh={fetchData} />;
      case 'modules':
        return <ModulesView user={user} data={data} onRefresh={fetchData} />;
      case 'users':
        return <UsersView user={user} data={data} onRefresh={fetchData} />;
      case 'my-projects':
        return <MyProjectsView user={user} data={data} onRefresh={fetchData} />;
      case 'tasks':
        return <TasksView user={user} data={data} onRefresh={fetchData} />;
      case 'files':
        return <FilesView user={user} data={data} onRefresh={fetchData} />;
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
    </div>
  );
};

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

const ProjectsView = ({ user, data, onRefresh }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-3xl font-bold text-gray-900">Projects</h2>
      {user.role === 'project_manager' && (
        <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md">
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
              <div className="px-4 py-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-medium text-gray-900">{project.name}</h3>
                    <p className="mt-1 text-sm text-gray-600">{project.description}</p>
                    <div className="mt-2 text-sm text-gray-500">
                      Modules: {project.modules?.length || 0} | Subtasks: {project.subtasks?.length || 0}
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
      )}
    </div>
  </div>
);

const ModulesView = ({ user, data, onRefresh }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-3xl font-bold text-gray-900">Modules</h2>
      {user.role === 'project_manager' && (
        <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md">
          Create Module
        </button>
      )}
    </div>

    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {data.modules?.map((module) => (
        <div key={module.id} className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <h3 className="text-lg font-medium text-gray-900 mb-2">{module.name}</h3>
            <p className="text-sm text-gray-600 mb-4">{module.description}</p>
            {user.role === 'project_manager' && (
              <div className="flex justify-end space-x-2">
                <button className="text-indigo-600 hover:text-indigo-900 text-sm">Edit</button>
                <button className="text-red-600 hover:text-red-900 text-sm">Delete</button>
              </div>
            )}
          </div>
        </div>
      )) || (
        <div className="col-span-3 text-center py-12">
          <h3 className="mt-2 text-sm font-medium text-gray-900">No modules</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by creating a new module.</p>
        </div>
      )}
    </div>
  </div>
);

const UsersView = ({ user, data, onRefresh }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-3xl font-bold text-gray-900">Users</h2>
      <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md">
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
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      userItem.role === 'project_manager' ? 'bg-purple-100 text-purple-800' :
                      userItem.role === 'implementation_engineer' ? 'bg-blue-100 text-blue-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {userItem.role.replace('_', ' ')}
                    </span>
                    <button className="text-indigo-600 hover:text-indigo-900 text-sm">Edit</button>
                    <button className="text-red-600 hover:text-red-900 text-sm">Delete</button>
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

const MyProjectsView = ({ user, data, onRefresh }) => (
  <div className="space-y-6">
    <h2 className="text-3xl font-bold text-gray-900">My Projects</h2>
    
    <div className="space-y-6">
      {data.projects?.filter(project => 
        user.role === 'client' ? project.client_id === user.id : true
      ).map((project) => (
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
          
          <div className="mt-4">
            <h4 className="text-lg font-medium text-gray-900 mb-2">Progress</h4>
            <div className="space-y-2">
              {project.subtasks?.map((subtask, index) => (
                <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded">
                  <span className="text-sm text-gray-700">{subtask.name}</span>
                  <span className={`px-2 py-1 text-xs font-medium rounded ${
                    subtask.completed ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {subtask.completed ? 'Completed' : subtask.status?.replace('_', ' ') || 'Pending'}
                  </span>
                </div>
              )) || <p className="text-gray-500">No tasks assigned yet</p>}
            </div>
          </div>
        </div>
      )) || (
        <div className="text-center py-12">
          <h3 className="mt-2 text-sm font-medium text-gray-900">No projects assigned</h3>
          <p className="mt-1 text-sm text-gray-500">Projects will appear here when they are assigned to you.</p>
        </div>
      )}
    </div>
  </div>
);

const TasksView = ({ user, data, onRefresh }) => (
  <div className="space-y-6">
    <h2 className="text-3xl font-bold text-gray-900">My Tasks</h2>
    <div className="text-center py-12">
      <h3 className="mt-2 text-sm font-medium text-gray-900">Tasks feature coming soon</h3>
      <p className="mt-1 text-sm text-gray-500">Task management will be available here.</p>
    </div>
  </div>
);

const FilesView = ({ user, data, onRefresh }) => (
  <div className="space-y-6">
    <h2 className="text-3xl font-bold text-gray-900">My Files</h2>
    <div className="text-center py-12">
      <h3 className="mt-2 text-sm font-medium text-gray-900">Files feature coming soon</h3>
      <p className="mt-1 text-sm text-gray-500">File management will be available here.</p>
    </div>
  </div>
);

export default App;