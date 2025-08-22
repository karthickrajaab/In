const BACKEND_URL = 'http://localhost:5000';

async function login() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    if (!username || !password) {
        alert("Please enter valid username and password.");
        return;
    }

    try {
        const response = await fetch(`${BACKEND_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        if (data.token) {
            localStorage.setItem('token', data.token);
            window.location.href = 'inventory.html';  // Redirect to inventory management page
        } else {
            alert("Login failed. Please check your credentials.");
        }
    } catch (error) {
        console.error('Error logging in:', error);
    }
}
