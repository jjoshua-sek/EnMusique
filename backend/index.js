import express from "express"
import mysql from "mysql2"
import cors from 'cors'
import multer from 'multer';
import path from 'path'; // Import path module
import { fileURLToPath } from 'url'; // Import fileURLToPath for ES Modules
import fs from 'fs'; // Import fs for directory creation

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app= express()    

const db= mysql.createConnection({
    host:"localhost",
    user:"root",
    password:"admin",
    database:"marketplace"
})

// Multer storage configuration for albums
const albumStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, '../frontend/public/albumCovers'); // Relative path to save images
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname)); // Unique filename
    }
});

// Multer storage configuration for instruments
const instrumentStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../frontend/public/instrumentImages');
        // Create directory if it doesn't exist
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir); // Relative path to save instrument images
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname)); // Unique filename
    }
});

const upload = multer({ storage: albumStorage });
const uploadInstrument = multer({ storage: instrumentStorage });

app.use(express.json())
app.use(cors())
// Serve uploaded images from the frontend public folder
app.use('/albumCovers', express.static(path.join(__dirname, '../frontend/public/albumCovers')));
app.use('/instrumentImages', express.static(path.join(__dirname, '../frontend/public/instrumentImages')));

// Helper function to log audit events
const logAuditEvent = (actionType, userId, targetUserId, targetId, description, details, req) => {
    const ipAddress = req.headers['x-forwarded-for'] || req.connection.remoteAddress || req.ip;
    const userAgent = req.headers['user-agent'] || '';
    
    const detailsJson = details ? JSON.stringify(details) : null;
    
    const q = "INSERT INTO audit_log (`action_type`, `user_id`, `target_user_id`, `target_id`, `description`, `details`, `ip_address`, `user_agent`) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
    const values = [actionType, userId, targetUserId, targetId, description, detailsJson, ipAddress, userAgent];
    
    db.query(q, values, (err) => {
        if (err) {
            // Only log error if table doesn't exist, otherwise it's a real error
            if (err.code !== 'ER_NO_SUCH_TABLE' && err.code !== '42S02') {
                console.error("Error logging audit event:", err);
            }
            // Silently fail if audit_log table doesn't exist yet
        }
    });
};

app.get("/", (req, res)=>{
    res.json("hello, this is the backend ")
})
 
app.get("/albums", (req, res)=>{
    const q="SELECT * FROM albums"
    db.query(q,(err, data )=>{
        if(err) return res.json(err)
            return res.json(data)
    })
})

app.post("/albums", upload.single('image'), (req, res) => {
    console.log("Received POST request for /albums");
    console.log("Request body:", req.body);
    console.log("Uploaded file:", req.file);

    // Get all current IDs to find the next available one
    const getIdsQuery = "SELECT id FROM albums ORDER BY id ASC";
    db.query(getIdsQuery, (err, data) => {
        if (err) {
            console.error("Database error on getting IDs:", err);
            return res.status(500).json(err);
        }

        const ids = data.map(row => row.id);
        let newId = 1;
        for (let i = 0; i < ids.length; i++) {
            if (ids[i] !== newId) {
                break; // Found a gap
            }
            newId++;
        }

        const insertQuery = "INSERT INTO albums (`id`, `prod_name`, `prod_description`, `genre`, `image`, `price`, `songs`, `stock`) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        const values = [
            newId,
            req.body.prod_name,
            req.body.prod_description,
            req.body.genre || null,
            req.file ? req.file.filename : null, // Use filename from multer
            req.body.price,
            req.body.songs,
            req.body.stock
        ];

        db.query(insertQuery, values, (err, data) => {
            if (err) {
                console.error("Database error on insert:", err);
                return res.status(500).json(err);
            }
            console.log("Database insert successful:", data);
            
            // Log product addition
            const adminUserId = req.headers['user-id'] || req.body.userId;
            logAuditEvent(
                'product_added',
                adminUserId,
                null,
                newId,
                `Product added: ${req.body.prod_name}`,
                { productName: req.body.prod_name, price: req.body.price, stock: req.body.stock, genre: req.body.genre },
                req
            );
            
            return res.status(201).json({ message: "Successfully executed", insertedId: newId, imagePath: req.file ? `/albumCovers/${req.file.filename}` : null });
        });
    });
});

// Get instruments by type
app.get("/instruments", (req, res) => {
    const { type } = req.query;
    let q = "SELECT * FROM instruments";
    const params = [];
    
    if (type) {
        q += " WHERE type = ?";
        params.push(type);
    }
    
    q += " ORDER BY id ASC";
    
    db.query(q, params, (err, data) => {
        if (err) {
            console.error("Database error fetching instruments:", err);
            return res.status(500).json({ message: "Failed to fetch instruments", error: err });
        }
        return res.json(data);
    });
});

// Check if email exists
app.get("/check-email", (req, res) => {
    const email = req.query.email;
    if (!email) {
        return res.status(400).json({ exists: false, message: "Email parameter is required" });
    }

    const q = "SELECT * FROM users WHERE email = ?";
    db.query(q, [email], (err, data) => {
        if (err) {
            console.error("Database error checking email:", err);
            return res.status(500).json({ exists: false, error: err });
        }
        return res.json({ exists: data.length > 0 });
    });
});

// Check if username exists
app.get("/check-username", (req, res) => {
    const username = req.query.username;
    if (!username) {
        return res.status(400).json({ exists: false, message: "Username parameter is required" });
    }

    const q = "SELECT * FROM users WHERE username = ?";
    db.query(q, [username], (err, data) => {
        if (err) {
            console.error("Database error checking username:", err);
            return res.status(500).json({ exists: false, error: err });
        }
        return res.json({ exists: data.length > 0 });
    });
});

// Check if contact number exists
app.get("/check-contact", (req, res) => {
    const contactNumber = req.query.contactNumber;
    if (!contactNumber) {
        return res.status(400).json({ exists: false, message: "Contact number parameter is required" });
    }

    const q = "SELECT * FROM users WHERE contact_number = ?";
    db.query(q, [contactNumber], (err, data) => {
        if (err) {
            console.error("Database error checking contact number:", err);
            return res.status(500).json({ exists: false, error: err });
        }
        return res.json({ exists: data.length > 0 });
    });
});

app.post("/register", (req, res) => {
    // Always set role to 'user' for normal registration - admin accounts can only be created through admin interface
    // Any role field sent in the request body is ignored for security
    const role = 'user';
    const q = "INSERT INTO users (`email`, `username`, `password`, `contact_number`, `home_address`, `role`) VALUES (?, ?, ?, ?, ?, ?)";
    const values = [
        req.body.email,
        req.body.username,
        req.body.password,
        req.body.contactNumber,
        req.body.homeAddress,
        role, // Always 'user' - any role sent in req.body is ignored
    ];

    db.query(q, values, (err, data) => {
        if (err) {
            console.error("Database error on user registration:", err);
            // Check for duplicate entry errors
            if (err.code === 'ER_DUP_ENTRY') {
                if (err.sqlMessage.includes('email')) {
                    return res.status(400).json({ message: "This email is already registered" });
                } else if (err.sqlMessage.includes('username')) {
                    return res.status(400).json({ message: "This username is already taken" });
                } else if (err.sqlMessage.includes('contact_number')) {
                    return res.status(400).json({ message: "This contact number is already registered" });
                }
                return res.status(400).json({ message: "Duplicate entry. Email, username, or contact number already exists" });
            }
            return res.status(500).json({ message: "Registration failed", error: err });
        }
        
        // Log user registration
        logAuditEvent(
            'user_registration',
            data.insertId, // The newly created user
            data.insertId,
            data.insertId,
            `New user registered: ${req.body.email} (${req.body.username})`,
            { email: req.body.email, username: req.body.username },
            req
        );
        
        return res.status(201).json({ message: "User registered successfully" });
    });
});

app.get("/albums/:id", (req, res) => {
    const albumId = req.params.id;
    const q = "SELECT * FROM albums WHERE id = ?";

    db.query(q, [albumId], (err, data) => {
        if (err) return res.json(err);
        return res.json(data);
    });
});

app.put("/albums/:id", (req, res)=>{
    const albumId = req.params.id;
    const q = "UPDATE albums SET `prod_name`=?, `prod_description`=?, `genre`=?, `image`=?, `price`=?, `songs`=?, `stock`=? WHERE id = ?";
    const values = [
        req.body.prod_name,
        req.body.prod_description,
        req.body.genre || null,
        req.body.image, // For PUT, image might be a URL or filename if not re-uploading
        req.body.price,
        req.body.songs,
        req.body.stock,
    ];

    db.query(q, [...values, albumId], (err, data)=>{
        if(err) return res.json(err);
        
        // Log product update
        const adminUserId = req.headers['user-id'] || req.body.userId;
        logAuditEvent(
            'product_updated',
            adminUserId,
            null,
            albumId,
            `Product updated: ${req.body.prod_name}`,
            { productName: req.body.prod_name, price: req.body.price, stock: req.body.stock, genre: req.body.genre },
            req
        );
        
        return res.json("Item has been updated successfully");
    })
})

app.delete("/albums/:id", (req, res) => {
    const albumId = req.params.id;
    const q = "DELETE FROM albums WHERE id = ?";

    db.query(q, [albumId], (err, data) => {
        if (err) return res.send(err);
        
        // Log product deletion
        const adminUserId = req.headers['user-id'] || req.body.userId;
        logAuditEvent(
            'product_deleted',
            adminUserId,
            null,
            albumId,
            `Product deleted: ID ${albumId}`,
            { productId: albumId },
            req
        );
        
        return res.json("Item has been deleted successfully.");
    });
});

// Login endpoint
app.post("/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
    }

    const q = "SELECT * FROM users WHERE email = ? AND password = ?";
    db.query(q, [email, password], (err, data) => {
        if (err) {
            console.error("Database error on login:", err);
            return res.status(500).json({ message: "Login failed", error: err });
        }

        if (data.length === 0) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const user = data[0];
        // Return user info without password
        return res.status(200).json({
            message: "Login successful",
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                role: user.role || 'user', // Default to 'user' if role is null
                contactNumber: user.contact_number,
                homeAddress: user.home_address
            }
        });
    });
});

// Get user's cart items
app.get("/cart", (req, res) => {
    const userId = req.query.userId;
    
    if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
    }

    const q = `
        SELECT 
            c.id,
            c.quantity,
            c.price_at_time,
            a.id as album_id,
            a.prod_name,
            a.image,
            a.price,
            a.stock,
            i.id as instrument_id,
            i.name as instrument_name,
            i.image as instrument_image,
            i.price as instrument_price,
            i.stock as instrument_stock
        FROM cart c
        LEFT JOIN albums a ON c.album_id = a.id
        LEFT JOIN instruments i ON c.instrument_id = i.id
        WHERE c.user_id = ?
        ORDER BY c.created_at DESC
    `;

    db.query(q, [userId], (err, data) => {
        if (err) {
            console.error("Database error fetching cart:", err);
            return res.status(500).json({ message: "Failed to fetch cart", error: err });
        }
        return res.json(data);
    });
});

// Get cart item count (for quick preview)
app.get("/cart/count", (req, res) => {
    const userId = req.query.userId;
    
    if (!userId) {
        return res.json({ count: 0 });
    }

    const q = "SELECT COUNT(*) as count FROM cart WHERE user_id = ?";
    db.query(q, [userId], (err, data) => {
        if (err) {
            console.error("Database error fetching cart count:", err);
            return res.json({ count: 0 });
        }
        return res.json({ count: data[0].count || 0 });
    });
});

// Add item to cart
app.post("/cart/add", (req, res) => {
    const { userId, albumId, quantity = 1 } = req.body;

    if (!userId || !albumId) {
        return res.status(400).json({ message: "User ID and Album ID are required" });
    }

    // First, get the album price and stock
    const getAlbumQuery = "SELECT price, stock FROM albums WHERE id = ?";
    db.query(getAlbumQuery, [albumId], (err, albumData) => {
        if (err) {
            console.error("Database error fetching album:", err);
            return res.status(500).json({ message: "Failed to fetch album", error: err });
        }

        if (albumData.length === 0) {
            return res.status(404).json({ message: "Album not found" });
        }

        const price = albumData[0].price;
        const availableStock = albumData[0].stock;

        // Check if item already exists in cart
        const checkQuery = "SELECT id, quantity FROM cart WHERE user_id = ? AND album_id = ?";
        db.query(checkQuery, [userId, albumId], (err, existingItem) => {
            if (err) {
                console.error("Database error checking cart:", err);
                return res.status(500).json({ message: "Failed to check cart", error: err });
            }

            let requestedQuantity = quantity;
            if (existingItem.length > 0) {
                // If item exists, calculate new total quantity
                requestedQuantity = existingItem[0].quantity + quantity;
            }

            // Check if requested quantity exceeds available stock
            if (requestedQuantity > availableStock) {
                const availableMessage = existingItem.length > 0 
                    ? `You already have ${existingItem[0].quantity} in your cart. Only ${availableStock} available in stock.`
                    : `Only ${availableStock} available in stock.`;
                return res.status(400).json({ 
                    message: `Insufficient stock. ${availableMessage}`,
                    availableStock: availableStock,
                    requestedQuantity: requestedQuantity
                });
            }

            if (existingItem.length > 0) {
                // Update quantity if item exists
                const newQuantity = existingItem[0].quantity + quantity;
                const updateQuery = "UPDATE cart SET quantity = ?, price_at_time = ? WHERE id = ?";
                db.query(updateQuery, [newQuantity, price, existingItem[0].id], (err, data) => {
                    if (err) {
                        console.error("Database error updating cart:", err);
                        return res.status(500).json({ message: "Failed to update cart", error: err });
                    }
                    return res.json({ message: "Cart updated successfully" });
                });
            } else {
                // Insert new item
                const insertQuery = "INSERT INTO cart (user_id, album_id, quantity, price_at_time) VALUES (?, ?, ?, ?)";
                db.query(insertQuery, [userId, albumId, quantity, price], (err, data) => {
                    if (err) {
                        console.error("Database error adding to cart:", err);
                        return res.status(500).json({ message: "Failed to add to cart", error: err });
                    }
                    return res.json({ message: "Item added to cart successfully" });
                });
            }
        });
    });
});

// Add instrument to cart
app.post("/cart/add-instrument", (req, res) => {
    const { userId, instrumentId, quantity = 1 } = req.body;

    if (!userId || !instrumentId) {
        return res.status(400).json({ message: "User ID and Instrument ID are required" });
    }

    // First, get the instrument price and stock
    const getInstrumentQuery = "SELECT price, stock FROM instruments WHERE id = ?";
    db.query(getInstrumentQuery, [instrumentId], (err, instrumentData) => {
        if (err) {
            console.error("Database error fetching instrument:", err);
            return res.status(500).json({ message: "Failed to fetch instrument", error: err });
        }

        if (instrumentData.length === 0) {
            return res.status(404).json({ message: "Instrument not found" });
        }

        const price = instrumentData[0].price;
        const availableStock = instrumentData[0].stock;

            // Check if item already exists in cart (only instruments, not albums)
            const checkQuery = "SELECT id, quantity FROM cart WHERE user_id = ? AND instrument_id = ? AND album_id IS NULL";
            db.query(checkQuery, [userId, instrumentId], (err, existingItem) => {
            if (err) {
                console.error("Database error checking cart:", err);
                return res.status(500).json({ message: "Failed to check cart", error: err });
            }

            let requestedQuantity = quantity;
            if (existingItem.length > 0) {
                // If item exists, calculate new total quantity
                requestedQuantity = existingItem[0].quantity + quantity;
            }

            // Check if requested quantity exceeds available stock
            if (requestedQuantity > availableStock) {
                const availableMessage = existingItem.length > 0 
                    ? `You already have ${existingItem[0].quantity} in your cart. Only ${availableStock} available in stock.`
                    : `Only ${availableStock} available in stock.`;
                return res.status(400).json({ 
                    message: `Insufficient stock. ${availableMessage}`,
                    availableStock: availableStock,
                    requestedQuantity: requestedQuantity
                });
            }

            if (existingItem.length > 0) {
                // Update quantity if item exists
                const newQuantity = existingItem[0].quantity + quantity;
                const updateQuery = "UPDATE cart SET quantity = ?, price_at_time = ? WHERE id = ?";
                db.query(updateQuery, [newQuantity, price, existingItem[0].id], (err, data) => {
                    if (err) {
                        console.error("Database error updating cart:", err);
                        return res.status(500).json({ message: "Failed to update cart", error: err });
                    }
                    return res.json({ message: "Cart updated successfully" });
                });
            } else {
                // Insert new item
                const insertQuery = "INSERT INTO cart (user_id, instrument_id, quantity, price_at_time) VALUES (?, ?, ?, ?)";
                db.query(insertQuery, [userId, instrumentId, quantity, price], (err, data) => {
                    if (err) {
                        console.error("Database error adding to cart:", err);
                        return res.status(500).json({ message: "Failed to add to cart", error: err });
                    }
                    return res.json({ message: "Item added to cart successfully" });
                });
            }
        });
    });
});

// Middleware to check if user is admin
const checkAdmin = (req, res, next) => {
    const userId = req.headers['user-id'] || req.body.userId || req.query.userId;
    
    if (!userId) {
        return res.status(401).json({ message: "User ID is required" });
    }

    const q = "SELECT role FROM users WHERE id = ?";
    db.query(q, [userId], (err, data) => {
        if (err) {
            console.error("Database error checking admin:", err);
            return res.status(500).json({ message: "Failed to verify admin status", error: err });
        }

        if (data.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        if (data[0].role !== 'admin') {
            return res.status(403).json({ message: "Access denied. Admin privileges required." });
        }

        next();
    });
};

// Get all users (admin only)
app.get("/users", checkAdmin, (req, res) => {
    const q = "SELECT id, email, username, contact_number, home_address, role FROM users ORDER BY id ASC";
    db.query(q, (err, data) => {
        if (err) {
            console.error("Database error fetching users:", err);
            return res.status(500).json({ message: "Failed to fetch users", error: err });
        }
        // Format the response to match frontend expectations
        const formattedUsers = data.map(user => ({
            id: user.id,
            email: user.email,
            username: user.username,
            contactNumber: user.contact_number,
            homeAddress: user.home_address,
            role: user.role || 'user'
        }));
        return res.json(formattedUsers);
    });
});

// Create admin account (admin only)
app.post("/users/admin", checkAdmin, (req, res) => {
    const { email, username, password, contactNumber, homeAddress } = req.body;

    if (!email || !username || !password) {
        return res.status(400).json({ message: "Email, username, and password are required" });
    }

    const q = "INSERT INTO users (`email`, `username`, `password`, `contact_number`, `home_address`, `role`) VALUES (?, ?, ?, ?, ?, 'admin')";
    const values = [
        email,
        username,
        password,
        contactNumber || null,
        homeAddress || null,
    ];

    db.query(q, values, (err, data) => {
        if (err) {
            console.error("Database error creating admin:", err);
            if (err.code === 'ER_DUP_ENTRY') {
                if (err.sqlMessage.includes('email')) {
                    return res.status(400).json({ message: "This email is already registered" });
                } else if (err.sqlMessage.includes('username')) {
                    return res.status(400).json({ message: "This username is already taken" });
                } else if (err.sqlMessage.includes('contact_number')) {
                    return res.status(400).json({ message: "This contact number is already registered" });
                }
                return res.status(400).json({ message: "Duplicate entry. Email, username, or contact number already exists" });
            }
            return res.status(500).json({ message: "Failed to create admin account", error: err });
        }
        
        // Log admin creation
        const adminUserId = req.headers['user-id'] || req.body.userId;
        logAuditEvent(
            'admin_created',
            adminUserId,
            data.insertId,
            data.insertId,
            `Admin account created: ${email} (${username})`,
            { email, username, createdBy: adminUserId },
            req
        );
        
        return res.status(201).json({ message: "Admin account created successfully", userId: data.insertId });
    });
});

// Update user role (admin only)
app.put("/users/:id/role", checkAdmin, (req, res) => {
    const userId = req.params.id;
    const { role } = req.body;

    if (!role || (role !== 'user' && role !== 'admin')) {
        return res.status(400).json({ message: "Valid role (user or admin) is required" });
    }

    // Prevent admin from removing their own admin status
    const adminUserId = req.headers['user-id'] || req.body.userId;
    if (adminUserId && parseInt(adminUserId) === parseInt(userId) && role !== 'admin') {
        return res.status(400).json({ message: "You cannot remove your own admin privileges" });
    }

    const q = "UPDATE users SET role = ? WHERE id = ?";
    db.query(q, [role, userId], (err, data) => {
        if (err) {
            console.error("Database error updating user role:", err);
            return res.status(500).json({ message: "Failed to update user role", error: err });
        }

        if (data.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        // Get user info for logging
        const getUserQuery = "SELECT email, username FROM users WHERE id = ?";
        db.query(getUserQuery, [userId], (err, userData) => {
            if (!err && userData.length > 0) {
                const adminUserId = req.headers['user-id'] || req.body.userId;
                logAuditEvent(
                    'role_change',
                    adminUserId,
                    userId,
                    userId,
                    `User role changed to ${role}: ${userData[0].email} (${userData[0].username})`,
                    { userId, oldRole: 'unknown', newRole: role, userEmail: userData[0].email },
                    req
                );
            }
        });

        return res.json({ message: "User role updated successfully" });
    });
});

// Delete user (admin only)
app.delete("/users/:id", checkAdmin, (req, res) => {
    const userId = req.params.id;
    const adminUserId = req.headers['user-id'] || req.body.userId;

    // Prevent admin from deleting themselves
    if (adminUserId && parseInt(adminUserId) === parseInt(userId)) {
        return res.status(400).json({ message: "You cannot delete your own account" });
    }

    // Get user info before deletion for logging
    const getUserQuery = "SELECT email, username FROM users WHERE id = ?";
    db.query(getUserQuery, [userId], (err, userData) => {
        if (err) {
            console.error("Database error fetching user for deletion:", err);
        }

        const userEmail = userData && userData.length > 0 ? userData[0].email : 'unknown';
        const username = userData && userData.length > 0 ? userData[0].username : 'unknown';

        const q = "DELETE FROM users WHERE id = ?";
        db.query(q, [userId], (err, data) => {
            if (err) {
                console.error("Database error deleting user:", err);
                return res.status(500).json({ message: "Failed to delete user", error: err });
            }

            if (data.affectedRows === 0) {
                return res.status(404).json({ message: "User not found" });
            }

            // Log user deletion
            logAuditEvent(
                'user_deletion',
                adminUserId,
                userId,
                userId,
                `User deleted: ${userEmail} (${username})`,
                { deletedUserId: userId, email: userEmail, username },
                req
            );

            return res.json({ message: "User deleted successfully" });
        });
    });
});

// Add instrument (admin only)
app.post("/instruments", checkAdmin, uploadInstrument.single('image'), (req, res) => {
    console.log("Received POST request for /instruments");
    console.log("Request body:", req.body);
    console.log("Uploaded file:", req.file);

    const { name, type, description, price, stock } = req.body;

    if (!name || !type || !description || !price || stock === undefined) {
        return res.status(400).json({ message: "Name, type, description, price, and stock are required" });
    }

    if (type !== 'guitar' && type !== 'piano') {
        return res.status(400).json({ message: "Type must be either 'guitar' or 'piano'" });
    }

    // Get all current IDs to find the next available one
    const getIdsQuery = "SELECT id FROM instruments ORDER BY id ASC";
    db.query(getIdsQuery, (err, data) => {
        if (err) {
            console.error("Database error on getting IDs:", err);
            // Check if table doesn't exist
            if (err.code === 'ER_NO_SUCH_TABLE' || err.code === '42S02') {
                return res.status(500).json({ 
                    message: "Instruments table does not exist. Please run the SQL setup script to create it.",
                    error: err.message 
                });
            }
            return res.status(500).json({ message: "Database error", error: err.message });
        }

        const ids = data.map(row => row.id);
        let newId = 1;
        for (let i = 0; i < ids.length; i++) {
            if (ids[i] !== newId) {
                break; // Found a gap
            }
            newId++;
        }

        const insertQuery = "INSERT INTO instruments (`id`, `name`, `type`, `description`, `image`, `price`, `stock`) VALUES (?, ?, ?, ?, ?, ?, ?)";
        const values = [
            newId,
            name,
            type,
            description,
            req.file ? req.file.filename : null,
            parseFloat(price),
            parseInt(stock)
        ];

        db.query(insertQuery, values, (err, data) => {
            if (err) {
                console.error("Database error on insert:", err);
                // Check if table doesn't exist
                if (err.code === 'ER_NO_SUCH_TABLE' || err.code === '42S02') {
                    return res.status(500).json({ 
                        message: "Instruments table does not exist. Please run the SQL setup script to create it.",
                        error: err.message 
                    });
                }
                return res.status(500).json({ message: "Database error", error: err.message });
            }
            console.log("Database insert successful:", data);
            
            // Log instrument addition
            const adminUserId = req.headers['user-id'] || req.body.userId;
            logAuditEvent(
                'instrument_added',
                adminUserId,
                null,
                newId,
                `Instrument added: ${name}`,
                { instrumentName: name, type, price: parseFloat(price), stock: parseInt(stock) },
                req
            );
            
            return res.status(201).json({ 
                message: "Instrument added successfully", 
                insertedId: newId, 
                imagePath: req.file ? `/instrumentImages/${req.file.filename}` : null 
            });
        });
    });
});

// Update instrument (admin only)
app.put("/instruments/:id", checkAdmin, uploadInstrument.single('image'), (req, res) => {
    const instrumentId = req.params.id;
    const { name, type, description, price, stock, image } = req.body;

    if (!name || !type || !description || !price || stock === undefined) {
        return res.status(400).json({ message: "Name, type, description, price, and stock are required" });
    }

    if (type !== 'guitar' && type !== 'piano') {
        return res.status(400).json({ message: "Type must be either 'guitar' or 'piano'" });
    }

    // Use uploaded file if provided, otherwise use the image from body (existing image)
    const imageFilename = req.file ? req.file.filename : (image || null);

    const q = "UPDATE instruments SET `name`=?, `type`=?, `description`=?, `image`=?, `price`=?, `stock`=? WHERE id = ?";
    const values = [
        name,
        type,
        description,
        imageFilename,
        parseFloat(price),
        parseInt(stock),
        instrumentId
    ];

    db.query(q, values, (err, data) => {
        if (err) {
            console.error("Database error updating instrument:", err);
            return res.status(500).json({ message: "Database error", error: err });
        }

        // Log instrument update
        const adminUserId = req.headers['user-id'] || req.body.userId;
        logAuditEvent(
            'product_updated',
            adminUserId,
            null,
            instrumentId,
            `Instrument updated: ${name}`,
            { instrumentName: name, type, price: parseFloat(price), stock: parseInt(stock) },
            req
        );

        return res.json("Instrument has been updated successfully");
    });
});

// Delete instrument (admin only)
app.delete("/instruments/:id", checkAdmin, (req, res) => {
    const instrumentId = req.params.id;
    const q = "DELETE FROM instruments WHERE id = ?";

    db.query(q, [instrumentId], (err, data) => {
        if (err) {
            console.error("Database error deleting instrument:", err);
            return res.status(500).json({ message: "Database error", error: err });
        }
        
        // Log instrument deletion
        const adminUserId = req.headers['user-id'] || req.body.userId;
        logAuditEvent(
            'product_deleted',
            adminUserId,
            null,
            instrumentId,
            `Instrument deleted: ID ${instrumentId}`,
            { productId: instrumentId },
            req
        );
        
        return res.json("Instrument has been deleted successfully.");
    });
});

// Get audit logs (admin only)
app.get("/audit-logs", checkAdmin, (req, res) => {
    const { limit = 100, offset = 0, actionType, userId, startDate, endDate } = req.query;
    
    let q = `
        SELECT 
            al.id,
            al.action_type,
            al.user_id,
            al.target_user_id,
            al.target_id,
            al.description,
            al.details,
            al.ip_address,
            al.user_agent,
            al.created_at,
            u1.email as user_email,
            u1.username as user_username,
            u2.email as target_user_email,
            u2.username as target_user_username
        FROM audit_log al
        LEFT JOIN users u1 ON al.user_id = u1.id
        LEFT JOIN users u2 ON al.target_user_id = u2.id
        WHERE 1=1
    `;
    const params = [];

    if (actionType) {
        q += " AND al.action_type = ?";
        params.push(actionType);
    }

    if (userId) {
        q += " AND (al.user_id = ? OR al.target_user_id = ?)";
        params.push(userId, userId);
    }

    if (startDate) {
        q += " AND al.created_at >= ?";
        params.push(startDate);
    }

    if (endDate) {
        q += " AND al.created_at <= ?";
        params.push(endDate);
    }

    q += " ORDER BY al.created_at DESC LIMIT ? OFFSET ?";
    params.push(parseInt(limit), parseInt(offset));

    db.query(q, params, (err, data) => {
        if (err) {
            console.error("Database error fetching audit logs:", err);
            // If table doesn't exist, return empty array instead of error
            if (err.code === 'ER_NO_SUCH_TABLE' || err.code === '42S02') {
                return res.json([]);
            }
            return res.status(500).json({ message: "Failed to fetch audit logs", error: err.message });
        }

        // Parse JSON details safely
        const formattedLogs = data.map(log => {
            try {
                return {
                    ...log,
                    details: log.details ? JSON.parse(log.details) : null
                };
            } catch (parseErr) {
                return {
                    ...log,
                    details: null
                };
            }
        });

        return res.json(formattedLogs);
    });
});

// Get audit log statistics (admin only)
app.get("/audit-logs/stats", checkAdmin, (req, res) => {
    const q = `
        SELECT 
            action_type,
            COUNT(*) as count
        FROM audit_log
        GROUP BY action_type
        ORDER BY count DESC
    `;

    db.query(q, (err, data) => {
        if (err) {
            console.error("Database error fetching audit stats:", err);
            // If table doesn't exist, return empty array instead of error
            if (err.code === 'ER_NO_SUCH_TABLE' || err.code === '42S02') {
                return res.json([]);
            }
            return res.status(500).json({ message: "Failed to fetch audit statistics", error: err.message });
        }
        return res.json(data);
    });
});

app.listen(8800, ()=>{
    console.log("connected to backend")
})