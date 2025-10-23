// server.js
const express = require('express');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

// Load environment variables (for SECRET KEY)
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse JSON bodies
app.use(express.json());

// --- Configuration and Mock Data ---

// JWT Secret Key - MUST be stored securely in .env in a real application
const JWT_SECRET = process.env.JWT_SECRET || 'SUPER_SECURE_DEFAULT_KEY_PLEASE_CHANGE';

// Mock User Credentials (Hardcoded)
const MOCK_USER = { username: 'bankuser', password: 'securepassword', id: 101 };

// Mock Account Data (Simple state management for this exercise)
let accountBalance = 5000; 

// --- 1. Middleware: JWT Verification ---
const authenticateJWT = (req, res, next) => {
    // 1. Check for Authorization header
    const authHeader = req.headers.authorization;

    if (authHeader) {
        // Expected format: Bearer <token>
        const token = authHeader.split(' ')[1];

        // 2. Verify the token
        jwt.verify(token, JWT_SECRET, (err, user) => {
            if (err) {
                // Token is invalid, expired, or tampered with
                return res.status(403).json({ success: false, message: 'Forbidden: Invalid or expired token.' });
            }
            
            // Token is valid: Attach the decoded payload (user data) to the request
            req.user = user;
            next(); // Proceed to the protected route handler
        });
    } else {
        // 3. No token provided
        res.status(401).json({ success: false, message: 'Unauthorized: Access token is missing.' });
    }
};

// --- 2. Public Route: Login (Token Generation) ---
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    // Check mock credentials
    if (username === MOCK_USER.username && password === MOCK_USER.password) {
        // Payload for the token (usually non-sensitive user ID, role, etc.)
        const payload = { userId: MOCK_USER.id, username: MOCK_USER.username };
        
        // Sign the token
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
        
        return res.json({
            success: true,
            message: 'Login successful',
            token: token // Send the JWT back to the client
        });
    } else {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
});

// --- 3. Protected Banking Routes (Using the Middleware) ---

// Route 1: View Account Balance
app.get('/balance', authenticateJWT, (req, res) => {
    // If we reach here, the user is authenticated (req.user is available)
    res.json({
        success: true,
        message: `Balance for user ${req.user.username}`,
        balance: accountBalance
    });
});

// Route 2: Deposit Money
app.post('/deposit', authenticateJWT, (req, res) => {
    const { amount } = req.body;

    if (typeof amount !== 'number' || amount <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid deposit amount.' });
    }

    accountBalance += amount;
    res.json({
        success: true,
        message: `Deposited ${amount}.`,
        newBalance: accountBalance
    });
});

// Route 3: Withdraw Money
app.post('/withdraw', authenticateJWT, (req, res) => {
    const { amount } = req.body;

    if (typeof amount !== 'number' || amount <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid withdrawal amount.' });
    }
    
    // Check for insufficient balance
    if (amount > accountBalance) {
        return res.status(400).json({ 
            success: false, 
            message: 'Insufficient balance for withdrawal.' 
        });
    }

    accountBalance -= amount;
    res.json({
        success: true,
        message: `Withdrew ${amount}.`,
        newBalance: accountBalance
    });
});

// --- Start Server ---
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Mock User: ${MOCK_USER.username}/${MOCK_USER.password}`);
});