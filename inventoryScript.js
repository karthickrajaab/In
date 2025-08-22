const BACKEND_URL = 'http://localhost:5000';
let inventory = [];

// Fetch inventory data from the backend when the page loads
window.onload = fetchInventory;

async function fetchInventory() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${BACKEND_URL}/inventory`, {
            headers: { 'Authorization': token }
        });
        inventory = await response.json();
        updateInventoryTable();
    } catch (error) {
        console.error('Error fetching inventory:', error);
    }
}

async function addProduct() {
    const name = document.getElementById('productName').value.trim();
    const quantity = parseInt(document.getElementById('productQuantity').value);
    const quantityType = document.getElementById('quantityType').value;
    const priceSingle = parseFloat(document.getElementById('productPriceSingle').value);

    if (!name || quantity <= 0 || isNaN(priceSingle) || priceSingle <= 0) {
        alert("Please enter valid product name, quantity, and price.");
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${BACKEND_URL}/add`, {
            method: 'POST',
            headers: { 'Authorization': token, 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, quantity, quantityType, priceSingle })
        });
        const result = await response.text();
        alert(result);
        fetchInventory();
    } catch (error) {
        console.error('Error:', error);
    }

    document.getElementById('productName').value = '';
    document.getElementById('productQuantity').value = '';
    document.getElementById('quantityType').value = 'kg';
    document.getElementById('productPriceSingle').value = '';
    document.getElementById('totalPrice').value = '';
}

async function deleteProduct() {
    const name = document.getElementById('delProductName').value.trim();
    const quantity = parseInt(document.getElementById('delProductQuantity').value);
    const quantityType = document.getElementById('delQuantityType').value;

    if (!name || quantity <= 0) {
        alert("Please enter a valid product name and quantity.");
        return;
    }

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('User is not logged in. Please log in again.');
            return;
        }

        const response = await fetch(`${BACKEND_URL}/delete`, {
            method: 'DELETE',
            headers: { 'Authorization': token, 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, quantity, quantityType }),
        });

        const result = await response.text();
        if (response.ok) {
            alert(result);
            fetchInventory(); // Refresh inventory
        } else {
            alert(`Error: ${result}`);
        }
    } catch (error) {
        console.error('Error in deleteProduct function:', error);
        alert('An error occurred while deleting the product.');
    }

    // Clear input fields
    document.getElementById('delProductName').value = '';
    document.getElementById('delProductQuantity').value = '';
    document.getElementById('delQuantityType').value = 'kg';
}

function updateInventoryTable() {
    const tableBody = document.getElementById('inventoryTable').getElementsByTagName('tbody')[0];
    tableBody.innerHTML = '';

    inventory.forEach(product => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = product.name;
        row.insertCell(1).textContent = product.quantity;
        row.insertCell(2).textContent = product.quantityType;

        const totalProductPrice = product.priceHistory.reduce((total, batch) => {
            return total + (batch.quantity * batch.price);
        }, 0);
        row.insertCell(3).textContent = `₹${totalProductPrice.toFixed(2)}`;

        const priceHistoryCell = row.insertCell(4);
        priceHistoryCell.innerHTML = product.priceHistory.map(batch =>
            `Quantity: ${batch.quantity}, Price: ₹${batch.price}`).join('<br>');
    });
}

document.getElementById('productQuantity').addEventListener('input', updateTotalPrice);
document.getElementById('productPriceSingle').addEventListener('input', updateTotalPrice);

function updateTotalPrice() {
    const quantity = parseInt(document.getElementById('productQuantity').value);
    const priceSingle = parseFloat(document.getElementById('productPriceSingle').value);

    if (quantity > 0 && !isNaN(priceSingle)) {
        const totalPriceInINR = (priceSingle * quantity).toFixed(2);
        document.getElementById('totalPrice').value = `₹${totalPriceInINR}`;
    } else {
        document.getElementById('totalPrice').value = '';
    }
}
