const API_URL = 'http://127.0.0.1:8000/api';

class Api {
    static getToken() {
        return localStorage.getItem('token');
    }

    static setAuth(token, user) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
    }

    static logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'auth.html';
    }

    static getHeaders(isFormData = false) {
        const headers = {};
        if (!isFormData) {
            headers['Content-Type'] = 'application/json';
        }
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Token ${token}`;
        }
        return headers;
    }

    static async request(endpoint, options = {}) {
        const isFormData = options.body instanceof FormData;
        const config = {
            method: options.method || 'GET',
            headers: this.getHeaders(isFormData),
            cache: 'no-store',
            ...options,
        };

        try {
            const response = await fetch(`${API_URL}${endpoint}`, config);
            const contentType = response.headers.get("content-type");
            let data = null;
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await response.json();
            }

            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    this.logout();
                }
                throw { status: response.status, data };
            }
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Auth
    static login(username, password) {
        return this.request('/auth/login/', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
    }

    static register(username, email, password) {
        return this.request('/auth/register/', {
            method: 'POST',
            body: JSON.stringify({ username, email, password })
        });
    }

    // Posts
    static getFeed() {
        // We use ?feed=true to trigger timeline logic if authenticated
        return this.request('/posts/?feed=true');
    }

    static getUserPosts(username) {
        return this.request(`/posts/?user=${username}`);
    }

    static createPost(content, imageFile) {
        const formData = new FormData();
        formData.append('content', content);
        if (imageFile) {
            formData.append('image', imageFile);
        }
        
        return this.request('/posts/', {
            method: 'POST',
            body: formData
        });
    }

    static toggleLike(postId) {
        return this.request(`/posts/${postId}/like/`, { method: 'POST' });
    }

    static getComments(postId) {
        return this.request(`/posts/${postId}/comments/`);
    }

    static addComment(postId, text) {
        return this.request(`/posts/${postId}/comments/`, {
            method: 'POST',
            body: JSON.stringify({ text })
        });
    }

    // User Profile
    static searchUsers(query) {
        return this.request(`/users/?search=${query}`);
    }

    static getProfile(username) {
        return this.request(`/users/${username}/profile/`);
    }

    static toggleFollow(username) {
        return this.request(`/users/${username}/follow/`, { method: 'POST' });
    }
    
    static updateProfile(username, bio, avatarFile) {
        const formData = new FormData();
        if (bio !== undefined) formData.append('bio', bio);
        if (avatarFile) formData.append('avatar', avatarFile);
        
        return this.request(`/users/${username}/profile/`, {
            method: 'PATCH',
            body: formData
        });
    }
}
