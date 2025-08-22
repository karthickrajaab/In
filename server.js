const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./userModel');
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

mongoose
    .connect('mongodb://127.0.0.1:27017/inventoryDBB', { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log('MongoDB connected...'))
    .catch(err => console.error('Connection error:', err));

// User Registration
app.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ username, password: hashedPassword });
        await user.save();
        res.send('User registered successfully!');
    } catch (error) {
        res.status(500).send('Error registering user.');
    }
});

// User Login
app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user) return res.status(400).send('User not found.');

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).send('Invalid credentials.');

        const token = jwt.sign({ userId: user._id }, 'your_jwt_secret', { expiresIn: '1h' });
        res.json({ token });
    } catch (error) {
        res.status(500).send('Error logging in.');
    }
});

// Middleware to verify token
const authenticate = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(401).send('Access denied.');

    try {
        const verified = jwt.verify(token, 'your_jwt_secret');
        req.user = verified;
        next();
    } catch (error) {
        res.status(400).send('Invalid token.');
    }
};

// Inventory Schema and Model
const inventorySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: String,
    quantity: Number,
    quantityType: String,
    totalPriceInINR: Number,
    priceHistory: [
        {
            quantity: Number,
            price: Number,
        },
    ],
});

const Inventory = mongoose.model('Inventory', inventorySchema);

// Protected API Endpoints
app.get('/inventory', authenticate, async (req, res) => {
    try {
        const inventory = await Inventory.find({ userId: req.user.userId });
        res.json(inventory);
    } catch (error) {
        res.status(500).send('Error fetching inventory.');
    }
});

app.post('/add', authenticate, async (req, res) => {
    try {
        const { name, quantity, quantityType, priceSingle } = req.body;
        const userId = req.user.userId;
        const existingProduct = await Inventory.findOne({ name, quantityType, userId });

        if (existingProduct) {
            const existingBatch = existingProduct.priceHistory.find(batch => batch.price === priceSingle);

            if (existingBatch) {
                existingBatch.quantity += quantity;
            } else {
                existingProduct.priceHistory.push({ quantity, price: priceSingle });
            }

            existingProduct.quantity += quantity;
            existingProduct.totalPriceInINR += priceSingle * quantity;
            await existingProduct.save();
            res.send('Product batch added successfully!');
        } else {
            const totalPriceInINR = priceSingle * quantity;
            const product = new Inventory({
                userId,
                name,
                quantity,
                quantityType,
                totalPriceInINR,
                priceHistory: [{ quantity, price: priceSingle }],
            });
            await product.save();
            res.send('Product added successfully!');
        }
    } catch (error) {
        res.status(500).send('Error adding product.');
    }
});

app.delete('/delete', authenticate, async (req, res) => {
    try {
        const { name, quantity, quantityType } = req.body;
        const userId = req.user.userId;

        console.log('Delete request received:', { name, quantity, quantityType, userId });

        // Validate input
        if (!name || quantity <= 0 || !quantityType) {
            console.log('Invalid input:', { name, quantity, quantityType });
            return res.status(400).send('Invalid input. Ensure name, quantity, and quantityType are provided.');
        }

        // Find product
        const product = await Inventory.findOne({ name, quantityType, userId });
        if (!product) {
            console.log('Product not found:', { name, quantityType, userId });
            return res.status(404).send('Product not found.');
        }

        console.log('Product found:', product);

        // Deduct quantity
        let remainingQuantity = quantity;
        for (let batch of product.priceHistory) {
            if (remainingQuantity <= 0) break;

            if (batch.quantity >= remainingQuantity) {
                batch.quantity -= remainingQuantity;
                product.totalPriceInINR -= batch.price * remainingQuantity;
                remainingQuantity = 0;
            } else {
                remainingQuantity -= batch.quantity;
                product.totalPriceInINR -= batch.price * batch.quantity;
                batch.quantity = 0;
            }
        }

        console.log('Batches after deduction:', product.priceHistory);

        // Remove empty batches
        product.priceHistory = product.priceHistory.filter(batch => batch.quantity > 0);
        product.quantity = product.priceHistory.reduce((sum, batch) => sum + batch.quantity, 0);

        console.log('Product quantity after recalculation:', product.quantity);

        // Remove product if no quantity remains
        if (product.quantity <= 0) {
            console.log('Removing product completely:', product.name);
            await Inventory.deleteOne({ _id: product._id });
            return res.send('Product completely removed from inventory.');
        }

        // Save updates
        await product.save();
        console.log('Product updated successfully:', product);
        res.send('Product quantity updated successfully.');
    } catch (error) {
        console.error('Error in /delete route:', error);
        res.status(500).send('Server error while deleting the product.');
    }
});

// Start the server
app.listen(port, () => console.log(`Server running on port ${port}`));
