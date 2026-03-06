const API_BASE_URL = '/api';

// DOM Elements
const authContainer = document.getElementById('auth-container');
const dashboardContainer = document.getElementById('dashboard-container');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const showRegister = document.getElementById('show-register');
const showLogin = document.getElementById('show-login');
const logoutBtn = document.getElementById('logout-btn');
const booksGrid = document.getElementById('books-grid');
const openAddModal = document.getElementById('open-add-modal');
const bookModal = document.getElementById('book-modal');
const bookForm = document.getElementById('book-form');
const closeModalBtns = document.querySelectorAll('.close-modal');
const userDisplayName = document.getElementById('user-display-name');
const toast = document.getElementById('toast');

// State
let currentUser = null;
let token = localStorage.getItem('token');

// Initialize
function init() {
    if (token) {
        checkAuth();
    } else {
        showAuth();
    }
}

// Authentication Functions
async function checkAuth() {
    // In this backend, we don't have a /me endpoint, 
    // but we can try fetching books to see if token is valid
    try {
        const response = await fetch(`${API_BASE_URL}/book/`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            showDashboard();
            loadBooks();
        } else {
            logout();
        }
    } catch (err) {
        console.error('Auth check failed', err);
        showAuth();
    }
}

function showAuth() {
    authContainer.classList.remove('hidden');
    dashboardContainer.classList.add('hidden');
}

function showDashboard() {
    authContainer.classList.add('hidden');
    dashboardContainer.classList.remove('hidden');
}

// Event Listeners for switching auth forms
showRegister.addEventListener('click', (e) => {
    e.preventDefault();
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    document.getElementById('auth-subtitle').textContent = 'Create your digital library account';
});

showLogin.addEventListener('click', (e) => {
    e.preventDefault();
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    document.getElementById('auth-subtitle').textContent = 'Login to access your library';
});

// Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            token = data.token;
            localStorage.setItem('token', token);
            showToast('Login successful! Welcome back.');
            showDashboard();
            loadBooks();
        } else {
            showToast(data.message || 'Login failed', true);
        }
    } catch (err) {
        showToast('Network error, please try again', true);
    }
});

// Register
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            showToast('Account created! Please login.');
            showLogin.click(); // Switch to login form
        } else {
            showToast(data.message || 'Registration failed', true);
        }
    } catch (err) {
        showToast('Network error, please try again', true);
    }
});

// Logout
logoutBtn.addEventListener('click', () => {
    logout();
});

function logout() {
    localStorage.removeItem('token');
    token = null;
    showAuth();
    showToast('Logged out successfully');
}

// Book CRUD Functions
async function loadBooks() {
    booksGrid.innerHTML = '<div class="loader-container"><div class="loader"></div></div>';

    try {
        const response = await fetch(`${API_BASE_URL}/book/`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (response.ok) {
            displayBooks(data.books || data); // Adjust based on API structure
        } else {
            showToast('Failed to load books', true);
        }
    } catch (err) {
        showToast('Error loading library', true);
    }
}

function displayBooks(books) {
    if (!books || books.length === 0) {
        booksGrid.innerHTML = `
            <div class="loader-container" style="flex-direction: column; gap: 1rem;">
                <i class="fas fa-book-open" style="font-size: 3rem; color: var(--text-dim);"></i>
                <p style="color: var(--text-dim);">Your library is empty. Add your first book!</p>
            </div>`;
        return;
    }

    booksGrid.innerHTML = books.map(book => `
        <div class="book-card glass">
            <div class="book-cover">
                <img src="${book.url || 'https://via.placeholder.com/200x300?text=No+Cover'}" alt="${book.title}" onerror="this.src='https://via.placeholder.com/200x300?text=No+Cover'">
            </div>
            <div class="book-info">
                <h3>${book.title}</h3>
                <p><i class="fas fa-user-edit"></i> ${book.author}</p>
                <div class="book-actions">
                    <button class="action-btn edit-btn" onclick="editBook('${book._id || book.id}', '${book.title}', '${book.author}', '${book.url}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteBook('${book._id || book.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Modal Handlers
openAddModal.addEventListener('click', () => {
    document.getElementById('modal-title').textContent = 'Add New Book';
    bookForm.reset();
    document.getElementById('book-id').value = '';
    bookModal.classList.remove('hidden');
});

closeModalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        bookModal.classList.add('hidden');
    });
});

window.addEventListener('click', (e) => {
    if (e.target === bookModal) bookModal.classList.add('hidden');
});

// Save Book (Add/Edit)
bookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('book-id').value;
    const title = document.getElementById('book-title').value;
    const author = document.getElementById('book-author').value;
    const url = document.getElementById('book-url').value;

    const isEdit = id !== '';
    const urlPath = isEdit ? `${API_BASE_URL}/book/${id}` : `${API_BASE_URL}/book/add`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
        const response = await fetch(urlPath, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ title, author, url })
        });

        if (response.ok) {
            showToast(isEdit ? 'Book updated!' : 'Book added to collection!');
            bookModal.classList.add('hidden');
            loadBooks();
        } else {
            const data = await response.json();
            showToast(data.message || 'Operation failed', true);
        }
    } catch (err) {
        showToast('Network error', true);
    }
});

// Delete Book
window.deleteBook = async (id) => {
    if (!confirm('Are you sure you want to remove this book from your collection?')) return;

    try {
        const response = await fetch(`${API_BASE_URL}/book/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            showToast('Book removed');
            loadBooks();
        } else {
            showToast('Failed to delete book', true);
        }
    } catch (err) {
        showToast('Error deleting book', true);
    }
};

// Edit Book
window.editBook = (id, title, author, url) => {
    document.getElementById('modal-title').textContent = 'Edit Book Details';
    document.getElementById('book-id').value = id;
    document.getElementById('book-title').value = title;
    document.getElementById('book-author').value = author;
    document.getElementById('book-url').value = url;
    bookModal.classList.remove('hidden');
};

// Toast Notification
function showToast(message, isError = false) {
    toast.textContent = message;
    toast.className = `toast ${isError ? 'error' : ''}`;
    toast.classList.remove('hidden');

    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Start App
init();
