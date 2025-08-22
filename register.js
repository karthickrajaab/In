const BACKEND_URL = 'http://localhost:5000';

async function register() {
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value;

    if (!username || !password) {
        alert("Please enter a valid username and password.");
        return;
    }

    try {
        const response = await fetch(`${BACKEND_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (response.ok) {
            alert("Registration successful! Please login.");
            window.location.href = 'index.html';  // Redirect to login page
        } else {
            alert("Registration failed. Please try again.");
        }
    } catch (error) {
        console.error('Error registering:', error);
    }
}
