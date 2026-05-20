const API_BASE = '/api/v1';

class APIClient {
    constructor() {
        this.tokenKey = 'ttm_token';
    }

    getToken() {
        return localStorage.getItem(this.tokenKey);
    }

    setToken(token) {
        localStorage.setItem(this.tokenKey, token);
    }

    clearToken() {
        localStorage.removeItem(this.tokenKey);
    }

    isAuthenticated() {
        return !!this.getToken();
    }

    async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        
        // Initialize headers
        const headers = { ...options.headers };
        
        // Inject JWT access token if authenticated
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        // Set default Content-Type to JSON unless we are uploading multipart or customized
        if (!headers['Content-Type'] && !(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        const config = {
            ...options,
            headers
        };

        try {
            const response = await fetch(url, config);
            
            // Handle 204 No Content
            if (response.status === 204) {
                return null;
            }

            const data = await response.json();

            if (!response.ok) {
                // If unauthorized (401), trigger logout event
                if (response.status === 401) {
                    this.clearToken();
                    window.dispatchEvent(new CustomEvent('api-unauthorized'));
                }
                const errorMsg = data.detail || 'Something went wrong';
                throw new Error(errorMsg);
            }

            return data;
        } catch (error) {
            console.error(`API Error on ${endpoint}:`, error);
            throw error;
        }
    }

    // --- Authentication ---
    async login(username, password) {
        // Standard OAuth2 form request (x-www-form-urlencoded)
        const params = new URLSearchParams();
        params.append('username', username);
        params.append('password', password);

        const data = await this.request('/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params
        });

        if (data && data.access_token) {
            this.setToken(data.access_token);
        }
        return data;
    }

    async signup(username, email, password) {
        return this.request('/auth/signup', {
            method: 'POST',
            body: JSON.stringify({ username, email, password })
        });
    }

    logout() {
        this.clearToken();
        window.dispatchEvent(new CustomEvent('api-unauthorized'));
    }

    async getCurrentUser() {
        return this.request('/auth/me');
    }

    // --- Projects ---
    async getProjects() {
        return this.request('/projects/');
    }

    async createProject(name, description) {
        return this.request('/projects/', {
            method: 'POST',
            body: JSON.stringify({ name, description })
        });
    }

    async getProjectDetails(projectId) {
        return this.request(`/projects/${projectId}`);
    }

    async deleteProject(projectId) {
        return this.request(`/projects/${projectId}`, {
            method: 'DELETE'
        });
    }

    async addProjectMember(projectId, email, role = 'Member') {
        return this.request(`/projects/${projectId}/members`, {
            method: 'POST',
            body: JSON.stringify({ email, role })
        });
    }

    async removeProjectMember(projectId, userId) {
        return this.request(`/projects/${projectId}/members/${userId}`, {
            method: 'DELETE'
        });
    }

    // --- Tasks ---
    async getTasks(projectId) {
        return this.request(`/projects/${projectId}/tasks`);
    }

    async createTask(projectId, taskData) {
        return this.request(`/projects/${projectId}/tasks`, {
            method: 'POST',
            body: JSON.stringify(taskData)
        });
    }

    async updateTask(taskId, taskUpdateData) {
        return this.request(`/tasks/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify(taskUpdateData)
        });
    }

    async deleteTask(taskId) {
        return this.request(`/tasks/${taskId}`, {
            method: 'DELETE'
        });
    }
}

// Export a single instance to be used globally
const api = new APIClient();
window.api = api;
