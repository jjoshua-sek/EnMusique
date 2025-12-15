import express from "express"
import mysql from "mysql2"
import cors from 'cors'
import multer from 'multer';
import path from 'path'; // Import path module
import { fileURLToPath } from 'url'; // Import fileURLToPath for ES Modules
import fs from 'fs'; // Import fs for directory creation
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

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
    // Validate username length
    if (req.body.username && req.body.username.length > 12) {
        return res.status(400).json({ message: "Username must be 12 characters or less" });
    }
    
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

// PUT endpoint for updating albums - handles both JSON and FormData
app.put("/albums/:id", (req, res) => {
    // Handle file upload if content-type is multipart/form-data
    const isMultipart = req.headers['content-type'] && req.headers['content-type'].includes('multipart/form-data');
    
    const processRequest = (req, res) => {
        try {
            const albumId = parseInt(req.params.id, 10);
            
            if (isNaN(albumId)) {
                return res.status(400).json({ message: "Invalid album ID" });
            }
            
            console.log("=== UPDATE ALBUM REQUEST ===");
            console.log("Album ID:", albumId);
            console.log("Content-Type:", req.headers['content-type']);
            console.log("Has file:", !!req.file);
            console.log("Request body:", req.body);
            
            // Get the image - use uploaded file if provided, otherwise use existing from body
            const imageFilename = req.file ? req.file.filename : (req.body.image || null);
            
            // Parse numeric values - handle both string and number inputs
            let price = null;
            if (req.body.price !== undefined && req.body.price !== null && req.body.price !== '') {
                price = parseFloat(req.body.price);
                if (isNaN(price)) {
                    return res.status(400).json({ message: "Invalid price value" });
                }
            }
            
            let stock = null;
            if (req.body.stock !== undefined && req.body.stock !== null && req.body.stock !== '') {
                stock = parseInt(req.body.stock, 10);
                if (isNaN(stock)) {
                    return res.status(400).json({ message: "Invalid stock value" });
                }
            }
            
            // Extract and sanitize songs field - handle both array and string formats
            let songs = req.body.songs;
            if (songs === undefined || songs === null || songs === '') {
                songs = null;
            } else if (Array.isArray(songs)) {
                // If it's an array, convert to JSON string
                songs = JSON.stringify(songs);
            } else if (typeof songs === 'string') {
                // If it's already a string, check if it's valid JSON
                try {
                    // Try to parse it to validate it's JSON
                    JSON.parse(songs);
                    // If it parses, it's already valid JSON, keep it as is
                    songs = songs.trim();
                } catch (e) {
                    // If it's not JSON, it might be comma-separated, convert to JSON array
                    const songsArray = songs.split(',').map(s => s.trim()).filter(s => s !== '');
                    songs = songsArray.length > 0 ? JSON.stringify(songsArray) : null;
                }
            } else {
                // For any other type, convert to string then to JSON
                songs = JSON.stringify([String(songs)]);
            }
            
            if (songs === '') {
                songs = null;
            }
            
            // Extract other fields with proper null handling
            const prod_name = req.body.prod_name ? String(req.body.prod_name).trim() : null;
            const prod_description = req.body.prod_description ? String(req.body.prod_description).trim() : null;
            const genre = req.body.genre ? String(req.body.genre).trim() : null;
            
            // Validate required fields
            if (!prod_name) {
                return res.status(400).json({ message: "Product name is required" });
            }
            
            const q = "UPDATE albums SET `prod_name`=?, `prod_description`=?, `genre`=?, `image`=?, `price`=?, `songs`=?, `stock`=? WHERE id = ?";
            const values = [
                prod_name,
                prod_description,
                genre,
                imageFilename,
                price,
                songs,
                stock,
                albumId
            ];

            console.log("SQL Query:", q);
            console.log("Values:", values);

            db.query(q, values, (err, data) => {
                if(err) {
                    console.error("=== DATABASE ERROR ===");
                    console.error("Error:", err);
                    console.error("SQL Query:", q);
                    console.error("Values:", values);
                    console.error("Error code:", err.code);
                    console.error("Error message:", err.message);
                    console.error("SQL Message:", err.sqlMessage);
                    return res.status(500).json({ 
                        message: "Failed to update album", 
                        error: err.message,
                        sqlError: err.sqlMessage 
                    });
                }
                
                console.log("Update successful. Affected rows:", data.affectedRows);
                
                // Log product update
                const adminUserId = req.headers['user-id'] || req.body.userId;
                logAuditEvent(
                    'product_updated',
                    adminUserId,
                    null,
                    albumId,
                    `Product updated: ${prod_name}`,
                    { productName: prod_name, price: price, stock: stock, genre: genre },
                    req
                );
                
                return res.json({ message: "Item has been updated successfully" });
            });
        } catch (error) {
            console.error("Unexpected error in PUT /albums/:id:", error);
            console.error("Error stack:", error.stack);
            return res.status(500).json({ 
                message: "Unexpected error occurred", 
                error: error.message 
            });
        }
    };
    
    // If multipart, use multer, otherwise process directly
    if (isMultipart) {
        upload.single('image')(req, res, (err) => {
            if (err) {
                console.error("Multer error:", err);
                return res.status(400).json({ message: "File upload error", error: err.message });
            }
            processRequest(req, res);
        });
    } else {
        processRequest(req, res);
    }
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
    const { email, password, twoFactorToken } = req.body;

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
        
        // Check if 2FA is enabled (handle case where column might not exist)
        const has2FA = user.two_factor_secret !== null && user.two_factor_secret !== undefined && 
                      String(user.two_factor_secret).trim() !== '';
        
        if (has2FA) {
            // If 2FA is enabled but no token provided, require 2FA verification
            if (!twoFactorToken) {
                return res.status(200).json({
                    requires2FA: true,
                    message: "2FA verification required",
                    userId: user.id
                });
            }
            
            // Verify the 2FA token
            const verified = speakeasy.totp.verify({
                secret: user.two_factor_secret,
                encoding: 'base32',
                token: twoFactorToken,
                window: 2 // Allow 2 time steps (60 seconds) of tolerance
            });
            
            if (!verified) {
                return res.status(401).json({ 
                    message: "Invalid 2FA code. Please try again.",
                    requires2FA: true,
                    userId: user.id
                });
            }
        }
        
        // Return user info without password
        return res.status(200).json({
            message: "Login successful",
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                role: user.role || 'user', // Default to 'user' if role is null
                contactNumber: user.contact_number,
                homeAddress: user.home_address,
                created_at: user.created_at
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
                        // Check if error is due to missing column
                        if (err.code === 'ER_BAD_FIELD_ERROR' && err.sqlMessage.includes('instrument_id')) {
                            return res.status(500).json({ 
                                message: "Database schema error: instrument_id column not found in cart table. Please run the CART_UPDATE_FOR_INSTRUMENTS.sql migration script.",
                                error: "Missing column: instrument_id"
                            });
                        }
                        return res.status(500).json({ message: "Failed to add to cart", error: err.message || err });
                    }
                    return res.json({ message: "Item added to cart successfully" });
                });
            }
        });
    });
});

// Update cart item quantity
app.put("/cart/:id", (req, res) => {
    const cartId = req.params.id;
    const { quantity, userId } = req.body;

    if (!quantity || quantity < 1) {
        return res.status(400).json({ message: "Valid quantity is required" });
    }

    // Verify the cart item belongs to the user
    const verifyQuery = "SELECT * FROM cart WHERE id = ? AND user_id = ?";
    db.query(verifyQuery, [cartId, userId], (err, cartData) => {
        if (err) {
            console.error("Database error verifying cart item:", err);
            return res.status(500).json({ message: "Failed to verify cart item", error: err });
        }

        if (cartData.length === 0) {
            return res.status(404).json({ message: "Cart item not found" });
        }

        const cartItem = cartData[0];
        let productId, productType, stockQuery;

        // Determine if it's an album or instrument
        if (cartItem.album_id) {
            productId = cartItem.album_id;
            productType = 'album';
            stockQuery = "SELECT stock FROM albums WHERE id = ?";
        } else if (cartItem.instrument_id) {
            productId = cartItem.instrument_id;
            productType = 'instrument';
            stockQuery = "SELECT stock FROM instruments WHERE id = ?";
        } else {
            return res.status(400).json({ message: "Invalid cart item" });
        }

        // Check stock availability
        db.query(stockQuery, [productId], (err, stockData) => {
            if (err) {
                console.error("Database error checking stock:", err);
                return res.status(500).json({ message: "Failed to check stock", error: err });
            }

            if (stockData.length === 0) {
                return res.status(404).json({ message: "Product not found" });
            }

            const availableStock = stockData[0].stock;
            if (quantity > availableStock) {
                return res.status(400).json({ 
                    message: `Only ${availableStock} available in stock`,
                    availableStock: availableStock
                });
            }

            // Update quantity
            const updateQuery = "UPDATE cart SET quantity = ? WHERE id = ?";
            db.query(updateQuery, [quantity, cartId], (err, data) => {
                if (err) {
                    console.error("Database error updating cart:", err);
                    return res.status(500).json({ message: "Failed to update cart", error: err });
                }
                return res.json({ message: "Cart updated successfully" });
            });
        });
    });
});

// Delete cart item
app.delete("/cart/:id", (req, res) => {
    const cartId = req.params.id;
    const userId = req.body.userId || req.headers['user-id'];

    if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
    }

    // Verify the cart item belongs to the user
    const verifyQuery = "SELECT * FROM cart WHERE id = ? AND user_id = ?";
    db.query(verifyQuery, [cartId, userId], (err, cartData) => {
        if (err) {
            console.error("Database error verifying cart item:", err);
            return res.status(500).json({ message: "Failed to verify cart item", error: err });
        }

        if (cartData.length === 0) {
            return res.status(404).json({ message: "Cart item not found" });
        }

        const deleteQuery = "DELETE FROM cart WHERE id = ? AND user_id = ?";
        db.query(deleteQuery, [cartId, userId], (err, data) => {
            if (err) {
                console.error("Database error deleting cart item:", err);
                return res.status(500).json({ message: "Failed to delete cart item", error: err });
            }
            return res.json({ message: "Item deleted from cart successfully" });
        });
    });
});

// Create order
app.post("/orders", (req, res) => {
    const { userId, items, deliveryMode, paymentMode, address, coordinates, totalAmount } = req.body;

    if (!userId || !items || !Array.isArray(items) || items.length === 0 || !totalAmount) {
        return res.status(400).json({ message: "User ID, items, and total amount are required" });
    }

    // Generate unique order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Insert order
    const orderQuery = `
        INSERT INTO orders (user_id, order_number, total_amount, delivery_mode, delivery_address, payment_status, status)
        VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `;
    const paymentStatus = paymentMode === 'online' ? 'paid' : 'pending';
    const deliveryModeValue = deliveryMode === 'delivery' ? 'standard' : 'pickup';
    
    db.query(orderQuery, [userId, orderNumber, totalAmount, deliveryModeValue, address || null, paymentStatus], (err, orderData) => {
        if (err) {
            console.error("Database error creating order:", err);
            return res.status(500).json({ message: "Failed to create order", error: err });
        }

        const orderId = orderData.insertId;

        // Insert order items
        // Note: The order_items table structure may need to be updated to support instrument_id
        // For now, we'll insert albums and handle instruments if the table supports it
        const albumItems = items.filter(item => item.albumId);
        const instrumentItems = items.filter(item => item.instrumentId);
        
        // Helper function to insert items
        const insertOrderItems = (itemsToInsert, isInstrument = false) => {
            return new Promise((resolve, reject) => {
                if (itemsToInsert.length === 0) {
                    resolve();
                    return;
                }

                const column = isInstrument ? 'instrument_id' : 'album_id';
                const orderItemsQuery = `
                    INSERT INTO order_items (order_id, ${column}, quantity, price_at_purchase, subtotal)
                    VALUES ?
                `;
                const orderItemsValues = itemsToInsert.map(item => [
                    orderId,
                    isInstrument ? item.instrumentId : item.albumId,
                    item.quantity,
                    item.price,
                    item.price * item.quantity
                ]);

                db.query(orderItemsQuery, [orderItemsValues], (err, itemsData) => {
                    if (err) {
                        if (isInstrument) {
                            console.error("Database error creating instrument order items:", err);
                            console.error("Note: order_items table may need to be updated to support instruments");
                            console.error("Run: ALTER TABLE order_items ADD COLUMN instrument_id INT NULL AFTER album_id;");
                            console.error("Run: ALTER TABLE order_items MODIFY album_id INT NULL;");
                        } else {
                            console.error("Database error creating order items:", err);
                        }
                        reject(err);
                    } else {
                        resolve();
                    }
                });
            });
        };

        // Helper function to deduct stock
        const deductStock = (itemsToDeduct, isInstrument = false) => {
            return new Promise((resolve, reject) => {
                if (itemsToDeduct.length === 0) {
                    resolve();
                    return;
                }

                const table = isInstrument ? 'instruments' : 'albums';
                const idColumn = isInstrument ? 'instrumentId' : 'albumId';
                
                // Deduct stock for each item
                const deductPromises = itemsToDeduct.map(item => {
                    return new Promise((resolveItem, rejectItem) => {
                        const deductQuery = `UPDATE ${table} SET stock = stock - ? WHERE id = ? AND stock >= ?`;
                        db.query(deductQuery, [item.quantity, item[idColumn], item.quantity], (err, result) => {
                            if (err) {
                                rejectItem(err);
                            } else if (result.affectedRows === 0) {
                                rejectItem(new Error(`Insufficient stock for ${isInstrument ? 'instrument' : 'album'} ID ${item[idColumn]}`));
                            } else {
                                resolveItem();
                            }
                        });
                    });
                });

                Promise.all(deductPromises)
                    .then(() => resolve())
                    .catch(err => reject(err));
            });
        };

        // Save delivery address to user profile if delivery mode
        const saveDeliveryAddress = () => {
            return new Promise((resolve) => {
                // Only save address if it's a delivery (not pickup address)
                if (deliveryMode === 'delivery' && address && !address.includes('Music Store Avenue')) {
                    const updateQuery = "UPDATE users SET home_address = ? WHERE id = ?";
                    db.query(updateQuery, [address, userId], (err) => {
                        if (err) {
                            console.error("Error saving delivery address:", err);
                            // Don't fail the order if address save fails
                        }
                        resolve();
                    });
                } else {
                    resolve();
                }
            });
        };

        // Insert album items first
        insertOrderItems(albumItems, false)
            .then(() => {
                // Try to insert instrument items (may fail if table doesn't support it)
                if (instrumentItems.length > 0) {
                    return insertOrderItems(instrumentItems, true).catch(err => {
                        // If instruments fail, still proceed if albums succeeded
                        console.warn("Could not insert instrument items, but order will continue");
                        return Promise.resolve();
                    });
                }
                return Promise.resolve();
            })
            .then(() => {
                // Deduct stock for albums
                return deductStock(albumItems, false);
            })
            .then(() => {
                // Deduct stock for instruments
                if (instrumentItems.length > 0) {
                    return deductStock(instrumentItems, true).catch(err => {
                        console.warn("Could not deduct instrument stock:", err);
                        return Promise.resolve();
                    });
                }
                return Promise.resolve();
            })
            .then(() => {
                // Save delivery address to user profile
                return saveDeliveryAddress();
            })
            .then(() => {
                // Delete cart items after successful order creation
                const cartIds = items.map(item => item.cartId);
                if (cartIds.length > 0) {
                    const placeholders = cartIds.map(() => '?').join(',');
                    const deleteCartQuery = `DELETE FROM cart WHERE id IN (${placeholders}) AND user_id = ?`;
                    db.query(deleteCartQuery, [...cartIds, userId], (err) => {
                        if (err) {
                            console.error("Database error deleting cart items:", err);
                            // Don't fail the order if cart deletion fails
                        }
                    });
                }

                return res.json({ 
                    message: "Order created successfully",
                    orderId: orderId,
                    orderNumber: orderNumber
                });
            })
            .catch((err) => {
                // Rollback order if items fail
                db.query("DELETE FROM orders WHERE id = ?", [orderId], () => {});
                return res.status(500).json({ 
                    message: "Failed to create order items", 
                    error: err.message || err,
                    note: "If ordering instruments, ensure order_items table supports instrument_id column"
                });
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
    const q = "SELECT id, email, username, contact_number, home_address, role, COALESCE(active, 1) as active FROM users ORDER BY id ASC";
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
            role: user.role || 'user',
            active: user.active !== undefined ? user.active : 1 // Default to 1 (active) if field doesn't exist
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

    // Validate username length
    if (username && username.length > 12) {
        return res.status(400).json({ message: "Username must be 12 characters or less" });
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

// Get user by ID
app.get("/users/:id", (req, res) => {
    const userId = req.params.id;
    const requestingUserId = req.headers['user-id'];

    // Users can only view their own profile (unless admin)
    if (requestingUserId && parseInt(requestingUserId) === parseInt(userId)) {
        const q = "SELECT id, email, username, contact_number, home_address, role, created_at FROM users WHERE id = ?";
        db.query(q, [userId], (err, data) => {
            if (err) {
                console.error("Database error fetching user:", err);
                return res.status(500).json({ message: "Failed to fetch user", error: err });
            }
            if (data.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }
            // Map database fields to frontend format
            const userResponse = {
                id: data[0].id,
                email: data[0].email,
                username: data[0].username,
                contactNumber: data[0].contact_number,
                homeAddress: data[0].home_address,
                role: data[0].role,
                created_at: data[0].created_at
            };
            return res.json(userResponse);
        });
    } else {
        return res.status(403).json({ message: "You can only view your own profile" });
    }
});

// Update user profile (username, home address, password)
app.put("/users/:id", (req, res) => {
    const userId = req.params.id;
    const requestingUserId = req.headers['user-id'] || req.body.userId;
    const { username, homeAddress, password, currentPassword } = req.body;

    // Users can only update their own profile
    if (!requestingUserId || parseInt(requestingUserId) !== parseInt(userId)) {
        return res.status(403).json({ message: "You can only update your own profile" });
    }

    // Validate username if provided
    if (username !== undefined) {
        if (!username || username.trim().length === 0) {
            return res.status(400).json({ message: "Username cannot be empty" });
        }
        if (username.trim().length > 12) {
            return res.status(400).json({ message: "Username must be 12 characters or less" });
        }
    }

    // Validate password if provided
    if (password !== undefined) {
        if (!password || password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters long" });
        }
        // Require current password when changing password
        if (!currentPassword) {
            return res.status(400).json({ message: "Current password is required to change password" });
        }
    }

    // Verify current password if password is being updated
    if (password !== undefined && currentPassword) {
        const verifyPasswordQuery = "SELECT password FROM users WHERE id = ?";
        db.query(verifyPasswordQuery, [userId], (err, userData) => {
            if (err) {
                console.error("Database error verifying password:", err);
                return res.status(500).json({ message: "Failed to verify current password" });
            }
            if (userData.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }
            // Compare current password with stored password
            if (userData[0].password !== currentPassword) {
                return res.status(401).json({ message: "Current password is incorrect" });
            }
            // Password verified, proceed with username check or update
            proceedWithUpdate();
        });
        return; // Exit early, proceedWithUpdate will handle the rest
    }

    // Check if username is already taken (if username is being updated)
    if (username !== undefined) {
        const checkUsernameQuery = "SELECT id FROM users WHERE username = ? AND id != ?";
        db.query(checkUsernameQuery, [username.trim(), userId], (err, existingUser) => {
            if (err) {
                console.error("Database error checking username:", err);
                return res.status(500).json({ message: "Failed to check username availability" });
            }
            if (existingUser.length > 0) {
                return res.status(400).json({ message: "Username is already taken" });
            }

            // Proceed with update
            proceedWithUpdate();
        });
    } else {
        // No username check needed, proceed directly
        proceedWithUpdate();
    }

    function proceedWithUpdate() {
        // Check if username is already taken (if username is being updated)
        if (username !== undefined) {
            const checkUsernameQuery = "SELECT id FROM users WHERE username = ? AND id != ?";
            db.query(checkUsernameQuery, [username.trim(), userId], (err, existingUser) => {
                if (err) {
                    console.error("Database error checking username:", err);
                    return res.status(500).json({ message: "Failed to check username availability" });
                }
                if (existingUser.length > 0) {
                    return res.status(400).json({ message: "Username is already taken" });
                }
                // Proceed with update
                performUpdate();
            });
        } else {
            // No username check needed, proceed directly
            performUpdate();
        }
    }

    function performUpdate() {
        // Build update query dynamically based on what fields are provided
        const updates = [];
        const values = [];

        if (username !== undefined) {
            updates.push("username = ?");
            values.push(username.trim());
        }

        if (homeAddress !== undefined) {
            updates.push("home_address = ?");
            values.push(homeAddress.trim() || null);
        }

        if (password !== undefined) {
            updates.push("password = ?");
            values.push(password);
        }

        if (updates.length === 0) {
            return res.status(400).json({ message: "No valid fields to update" });
        }

        values.push(userId);
        const q = `UPDATE users SET ${updates.join(", ")} WHERE id = ?`;
        
        db.query(q, values, (err, data) => {
            if (err) {
                console.error("Database error updating user profile:", err);
                return res.status(500).json({ message: "Failed to update profile", error: err });
            }

            if (data.affectedRows === 0) {
                return res.status(404).json({ message: "User not found" });
            }

            // Get updated user info
            const getUserQuery = "SELECT id, email, username, contact_number, home_address, role, created_at FROM users WHERE id = ?";
            db.query(getUserQuery, [userId], (err, userData) => {
                if (err) {
                    console.error("Database error fetching updated user:", err);
                    return res.status(500).json({ message: "Profile updated but failed to fetch updated data" });
                }

                // Log profile update
                logAuditEvent(
                    'profile_updated',
                    userId,
                    userId,
                    userId,
                    `Profile updated: ${username ? 'username' : ''} ${homeAddress !== undefined ? 'home address' : ''} ${password ? 'password' : ''}`,
                    { userId, updatedFields: { username: !!username, homeAddress: homeAddress !== undefined, password: !!password } },
                    req
                );

                // Map database fields to frontend format
                const userResponse = {
                    id: userData[0].id,
                    email: userData[0].email,
                    username: userData[0].username,
                    contactNumber: userData[0].contact_number,
                    homeAddress: userData[0].home_address,
                    role: userData[0].role,
                    created_at: userData[0].created_at
                };

                return res.json(userResponse);
            });
        });
    }
});

// Generate 2FA secret and QR code
app.post("/users/:id/2fa/generate", (req, res) => {
    const userId = req.params.id;
    const requestingUserId = req.headers['user-id'] || req.body.userId;

    // Users can only generate 2FA for their own account
    if (!requestingUserId || parseInt(requestingUserId) !== parseInt(userId)) {
        return res.status(403).json({ message: "You can only set up 2FA for your own account" });
    }

    // Get user email/username for QR code label
    const getUserQuery = "SELECT email, username FROM users WHERE id = ?";
    db.query(getUserQuery, [userId], (err, userData) => {
        if (err) {
            console.error("Database error fetching user:", err);
            return res.status(500).json({ message: "Failed to fetch user data" });
        }

        if (userData.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        const userEmail = userData[0].email;
        const serviceName = "En Musique";

        // Generate a secret
        const secret = speakeasy.generateSecret({
            name: `${serviceName} (${userEmail})`,
            issuer: serviceName,
            length: 32
        });

        // Generate QR code
        const otpauthUrl = secret.otpauth_url;
        
        QRCode.toDataURL(otpauthUrl, (err, qrCodeDataUrl) => {
            if (err) {
                console.error("Error generating QR code:", err);
                return res.status(500).json({ message: "Failed to generate QR code" });
            }

            // Return the secret (temporary, will be saved after verification) and QR code
            res.json({
                secret: secret.base32,
                qrCode: qrCodeDataUrl,
                manualEntryKey: secret.base32
            });
        });
    });
});

// Verify and enable 2FA
app.post("/users/:id/2fa/verify", (req, res) => {
    const userId = req.params.id;
    const requestingUserId = req.headers['user-id'] || req.body.userId;
    const { token, secret } = req.body;

    // Users can only enable 2FA for their own account
    if (!requestingUserId || parseInt(requestingUserId) !== parseInt(userId)) {
        return res.status(403).json({ message: "You can only enable 2FA for your own account" });
    }

    if (!token || !secret) {
        return res.status(400).json({ message: "Token and secret are required" });
    }

    // Verify the token
    const verified = speakeasy.totp.verify({
        secret: secret,
        encoding: 'base32',
        token: token,
        window: 2 // Allow 2 time steps (60 seconds) of tolerance
    });

    if (!verified) {
        return res.status(400).json({ message: "Invalid verification code. Please try again." });
    }

    // Save the secret to database
    // First check if two_factor_secret column exists, if not we'll handle it gracefully
    const updateQuery = "UPDATE users SET two_factor_secret = ? WHERE id = ?";
    db.query(updateQuery, [secret, userId], (err, data) => {
        if (err) {
            // If column doesn't exist, we need to add it
            if (err.code === 'ER_BAD_FIELD_ERROR' || err.sqlMessage.includes('two_factor_secret')) {
                // Try to add the column
                const alterQuery = "ALTER TABLE users ADD COLUMN two_factor_secret VARCHAR(255) NULL";
                db.query(alterQuery, (alterErr) => {
                    if (alterErr) {
                        console.error("Error adding two_factor_secret column:", alterErr);
                        return res.status(500).json({ message: "Database schema update failed. Please add two_factor_secret column manually." });
                    }
                    // Retry the update
                    db.query(updateQuery, [secret, userId], (retryErr, retryData) => {
                        if (retryErr) {
                            console.error("Database error saving 2FA secret:", retryErr);
                            return res.status(500).json({ message: "Failed to save 2FA secret" });
                        }
                        return res.json({ message: "2FA enabled successfully" });
                    });
                });
            } else {
                console.error("Database error saving 2FA secret:", err);
                return res.status(500).json({ message: "Failed to save 2FA secret" });
            }
        } else {
            return res.json({ message: "2FA enabled successfully" });
        }
    });
});

// Check if 2FA is enabled for a user
app.get("/users/:id/2fa/status", (req, res) => {
    const userId = req.params.id;
    const requestingUserId = req.headers['user-id'];

    // Users can only check their own 2FA status
    if (!requestingUserId || parseInt(requestingUserId) !== parseInt(userId)) {
        return res.status(403).json({ message: "You can only check your own 2FA status" });
    }

    const query = "SELECT two_factor_secret FROM users WHERE id = ?";
    db.query(query, [userId], (err, data) => {
        if (err) {
            // If column doesn't exist, 2FA is not enabled
            if (err.code === 'ER_BAD_FIELD_ERROR' || err.sqlMessage.includes('two_factor_secret')) {
                return res.json({ enabled: false });
            }
            console.error("Database error checking 2FA status:", err);
            return res.status(500).json({ message: "Failed to check 2FA status" });
        }

        if (data.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        const enabled = data[0].two_factor_secret !== null && data[0].two_factor_secret !== '';
        return res.json({ enabled });
    });
});

// Disable 2FA
app.post("/users/:id/2fa/disable", (req, res) => {
    const userId = req.params.id;
    const requestingUserId = req.headers['user-id'] || req.body.userId;

    // Users can only disable 2FA for their own account
    if (!requestingUserId || parseInt(requestingUserId) !== parseInt(userId)) {
        return res.status(403).json({ message: "You can only disable 2FA for your own account" });
    }

    const updateQuery = "UPDATE users SET two_factor_secret = NULL WHERE id = ?";
    db.query(updateQuery, [userId], (err, data) => {
        if (err) {
            console.error("Database error disabling 2FA:", err);
            return res.status(500).json({ message: "Failed to disable 2FA" });
        }

        return res.json({ message: "2FA disabled successfully" });
    });
});

// Deactivate user account (user can deactivate their own account)
app.put("/users/:id/deactivate", (req, res) => {
    const userId = req.params.id;
    const requestingUserId = req.headers['user-id'] || req.body.userId;

    // Users can only deactivate their own account
    if (!requestingUserId || parseInt(requestingUserId) !== parseInt(userId)) {
        return res.status(403).json({ message: "You can only deactivate your own account" });
    }

        // Check if active column exists, if not just mark as deleted with a flag
        const q = "UPDATE users SET active = 0, deleted_at = NOW() WHERE id = ?";
    db.query(q, [userId], (err, data) => {
        if (err) {
            console.error("Database error deactivating user:", err);
            return res.status(500).json({ message: "Failed to deactivate account", error: err });
        }

        if (data.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        // Log account deactivation
        logAuditEvent(
            'account_deactivated',
            userId,
            userId,
            userId,
            `Account deactivated by user`,
            { userId },
            req
        );

        return res.json({ message: "Account deactivated successfully" });
    });
});

// Delete user account (user can delete their own account, admin can delete any)
app.delete("/users/:id", (req, res) => {
    const userId = req.params.id;
    const requestingUserId = req.headers['user-id'] || req.body.userId;

    if (!requestingUserId) {
        return res.status(401).json({ message: "Authentication required" });
    }

    // Check if user is admin
    const checkAdminQuery = "SELECT role FROM users WHERE id = ?";
    db.query(checkAdminQuery, [requestingUserId], (err, adminData) => {
        if (err) {
            return res.status(500).json({ message: "Failed to verify permissions" });
        }

        if (!adminData || adminData.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        const isAdmin = adminData[0].role === 'admin';

        // Users can only delete their own account, admins can delete any account
        if (!isAdmin && parseInt(requestingUserId) !== parseInt(userId)) {
            return res.status(403).json({ message: "You can only delete your own account" });
        }

        // Prevent admin from deleting themselves
        if (isAdmin && parseInt(requestingUserId) === parseInt(userId)) {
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
            const logUserId = isAdmin ? requestingUserId : userId;
            logAuditEvent(
                'user_deletion',
                logUserId,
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

// Get sales statistics (admin only)
app.get("/sales/stats", checkAdmin, (req, res) => {
    const { startDate, endDate } = req.query;
    
    let whereClause = '';
    const params = [];
    
    if (startDate) {
        whereClause += ' WHERE created_at >= ?';
        params.push(startDate);
    }
    
    if (endDate) {
        whereClause += whereClause ? ' AND created_at <= ?' : ' WHERE created_at <= ?';
        params.push(endDate);
    }
    
    // Get overall sales statistics
    const salesQuery = `
        SELECT 
            COUNT(*) as total_orders,
            SUM(total_amount) as total_revenue,
            AVG(total_amount) as average_order_value,
            COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as paid_orders,
            COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending_orders,
            SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) as paid_revenue,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_status,
            COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped_status,
            COUNT(CASE WHEN status = 'received' THEN 1 END) as received_status,
            COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_status
        FROM orders
        ${whereClause}
    `;
    
    // Get sales by status
    const statusQuery = `
        SELECT 
            status,
            COUNT(*) as count,
            SUM(total_amount) as revenue
        FROM orders
        ${whereClause}
        GROUP BY status
        ORDER BY count DESC
    `;
    
    // Get sales by payment status
    const paymentQuery = `
        SELECT 
            payment_status,
            COUNT(*) as count,
            SUM(total_amount) as revenue
        FROM orders
        ${whereClause}
        GROUP BY payment_status
        ORDER BY count DESC
    `;
    
    // Get sales by delivery mode
    const deliveryQuery = `
        SELECT 
            delivery_mode,
            COUNT(*) as count,
            SUM(total_amount) as revenue
        FROM orders
        ${whereClause}
        GROUP BY delivery_mode
        ORDER BY count DESC
    `;
    
    // Get daily sales (last 30 days)
    const dailySalesQuery = `
        SELECT 
            DATE(created_at) as date,
            COUNT(*) as orders,
            SUM(total_amount) as revenue
        FROM orders
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        ${whereClause ? 'AND' + whereClause.replace('WHERE', '') : ''}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
    `;
    
    db.query(salesQuery, params, (err, salesData) => {
        if (err) {
            console.error("Database error fetching sales stats:", err);
            if (err.code === 'ER_NO_SUCH_TABLE' || err.code === '42S02') {
                return res.json({
                    overall: null,
                    byStatus: [],
                    byPayment: [],
                    byDelivery: [],
                    dailySales: []
                });
            }
            return res.status(500).json({ message: "Failed to fetch sales statistics", error: err.message });
        }
        
        const overall = salesData[0] || {};
        
        // Fetch status breakdown
        db.query(statusQuery, params, (err, statusData) => {
            if (err) {
                console.error("Database error fetching status stats:", err);
                statusData = [];
            }
            
            // Fetch payment breakdown
            db.query(paymentQuery, params, (err, paymentData) => {
                if (err) {
                    console.error("Database error fetching payment stats:", err);
                    paymentData = [];
                }
                
                // Fetch delivery breakdown
                db.query(deliveryQuery, params, (err, deliveryData) => {
                    if (err) {
                        console.error("Database error fetching delivery stats:", err);
                        deliveryData = [];
                    }
                    
                    // Fetch daily sales
                    const dailyParams = params.filter(p => !p.includes('DATE_SUB'));
                    db.query(dailySalesQuery, dailyParams, (err, dailyData) => {
                        if (err) {
                            console.error("Database error fetching daily sales:", err);
                            dailyData = [];
                        }
                        
                        return res.json({
                            overall: {
                                totalOrders: parseInt(overall.total_orders) || 0,
                                totalRevenue: parseFloat(overall.total_revenue) || 0,
                                averageOrderValue: parseFloat(overall.average_order_value) || 0,
                                paidOrders: parseInt(overall.paid_orders) || 0,
                                pendingOrders: parseInt(overall.pending_orders) || 0,
                                paidRevenue: parseFloat(overall.paid_revenue) || 0,
                                pendingStatus: parseInt(overall.pending_status) || 0,
                                shippedStatus: parseInt(overall.shipped_status) || 0,
                                receivedStatus: parseInt(overall.received_status) || 0,
                                cancelledStatus: parseInt(overall.cancelled_status) || 0
                            },
                            byStatus: statusData || [],
                            byPayment: paymentData || [],
                            byDelivery: deliveryData || [],
                            dailySales: dailyData || []
                        });
                    });
                });
            });
        });
    });
});

// Get all orders (admin only)
app.get("/orders", checkAdmin, (req, res) => {
    const q = `
        SELECT 
            o.id,
            o.order_number,
            o.user_id,
            o.total_amount,
            o.delivery_mode,
            o.delivery_address,
            o.payment_status,
            o.status,
            o.created_at,
            u.username,
            u.email
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
    `;

    db.query(q, (err, data) => {
        if (err) {
            console.error("Database error fetching orders:", err);
            // If table doesn't exist, return empty array instead of error
            if (err.code === 'ER_NO_SUCH_TABLE' || err.code === '42S02') {
                return res.json([]);
            }
            return res.status(500).json({ message: "Failed to fetch orders", error: err.message });
        }
        return res.json(data);
    });
});

// Search products (albums and instruments)
app.get("/search", (req, res) => {
    const { q } = req.query;

    if (!q || q.trim().length === 0) {
        return res.json({ albums: [], instruments: [] });
    }

    const searchTerm = `%${q.trim()}%`;

    // Search albums
    const albumQuery = `
        SELECT 
            id,
            prod_name as name,
            image,
            price,
            genre,
            'album' as type
        FROM albums
        WHERE prod_name LIKE ? OR genre LIKE ? OR prod_description LIKE ?
        LIMIT 10
    `;

    // Search instruments
    const instrumentQuery = `
        SELECT 
            id,
            name,
            image,
            price,
            type,
            'instrument' as type
        FROM instruments
        WHERE name LIKE ? OR description LIKE ? OR type LIKE ?
        LIMIT 10
    `;

    db.query(albumQuery, [searchTerm, searchTerm, searchTerm], (err, albumResults) => {
        if (err) {
            console.error("Database error searching albums:", err);
            albumResults = [];
        }

        db.query(instrumentQuery, [searchTerm, searchTerm, searchTerm], (err, instrumentResults) => {
            if (err) {
                console.error("Database error searching instruments:", err);
                instrumentResults = [];
            }

            return res.json({
                albums: albumResults || [],
                instruments: instrumentResults || []
            });
        });
    });
});

// Get user's own orders
app.get("/orders/user/:userId", (req, res) => {
    const userId = req.params.userId;
    const requestingUserId = req.headers['user-id'];

    // Users can only view their own orders
    if (!requestingUserId || parseInt(requestingUserId) !== parseInt(userId)) {
        return res.status(403).json({ message: "Access denied. You can only view your own orders." });
    }

    const q = `
        SELECT 
            o.id,
            o.order_number,
            o.user_id,
            o.total_amount,
            o.delivery_mode,
            o.delivery_address,
            o.payment_status,
            o.status,
            o.created_at
        FROM orders o
        WHERE o.user_id = ?
        ORDER BY o.created_at DESC
    `;

    db.query(q, [userId], (err, data) => {
        if (err) {
            console.error("Database error fetching user orders:", err);
            // If table doesn't exist, return empty array instead of error
            if (err.code === 'ER_NO_SUCH_TABLE' || err.code === '42S02') {
                return res.json([]);
            }
            return res.status(500).json({ message: "Failed to fetch orders", error: err.message });
        }
        return res.json(data);
    });
});

// Get order items for a specific order
app.get("/orders/:orderId/items", (req, res) => {
    const orderId = req.params.orderId;
    const userId = req.headers['user-id'];

    if (!userId) {
        return res.status(401).json({ message: "User ID is required" });
    }

    // First verify the order belongs to the user
    const verifyQuery = "SELECT user_id FROM orders WHERE id = ?";
    db.query(verifyQuery, [orderId], (err, orderData) => {
        if (err) {
            console.error("Database error verifying order:", err);
            return res.status(500).json({ message: "Failed to verify order", error: err.message });
        }

        if (orderData.length === 0) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (parseInt(orderData[0].user_id) !== parseInt(userId)) {
            return res.status(403).json({ message: "Access denied. You can only view your own orders." });
        }

        // Get order items (both albums and instruments)
        const q = `
            SELECT 
                oi.id,
                oi.order_id,
                oi.album_id,
                oi.instrument_id,
                oi.quantity,
                oi.price_at_purchase,
                oi.subtotal,
                a.prod_name as album_name,
                a.image as album_image,
                i.name as instrument_name,
                i.image as instrument_image
            FROM order_items oi
            LEFT JOIN albums a ON oi.album_id = a.id
            LEFT JOIN instruments i ON oi.instrument_id = i.id
            WHERE oi.order_id = ?
        `;

        db.query(q, [orderId], (err, data) => {
            if (err) {
                console.error("Database error fetching order items:", err);
                return res.status(500).json({ message: "Failed to fetch order items", error: err.message });
            }
            return res.json(data);
        });
    });
});

// Update order status (users can only mark as received from shipped status)
app.put("/orders/:orderId/status", (req, res) => {
    const orderId = parseInt(req.params.orderId, 10);
    const { status } = req.body;
    const userId = req.headers['user-id'] || req.body.userId;

    console.log("=== UPDATE ORDER STATUS REQUEST ===");
    console.log("Order ID:", orderId);
    console.log("Status:", status);
    console.log("User ID from header:", req.headers['user-id']);
    console.log("User ID from body:", req.body.userId);
    console.log("Final User ID:", userId);

    if (!userId) {
        console.error("No user ID provided");
        return res.status(401).json({ message: "User ID is required. Please make sure you are logged in." });
    }

    if (isNaN(orderId)) {
        return res.status(400).json({ message: "Invalid order ID" });
    }

    if (!status) {
        return res.status(400).json({ message: "Status is required" });
    }

    // Users can only mark orders as 'received'
    if (status !== 'received') {
        return res.status(400).json({ message: "Users can only mark orders as 'received'" });
    }

    // Verify the order belongs to the user
    const verifyQuery = "SELECT user_id, status as current_status, payment_status FROM orders WHERE id = ?";
    db.query(verifyQuery, [orderId], (err, orderData) => {
        if (err) {
            console.error("Database error verifying order:", err);
            return res.status(500).json({ message: "Failed to verify order", error: err.message });
        }

        if (orderData.length === 0) {
            return res.status(404).json({ message: "Order not found" });
        }

        const orderUserId = parseInt(orderData[0].user_id);
        const requestUserId = parseInt(userId);

        console.log("Order user ID:", orderUserId);
        console.log("Request user ID:", requestUserId);
        console.log("Match:", orderUserId === requestUserId);

        if (orderUserId !== requestUserId) {
            return res.status(403).json({ message: "Access denied. You can only update your own orders." });
        }

        const oldStatus = orderData[0].current_status;
        const currentPaymentStatus = orderData[0].payment_status || 'pending';

        console.log("Current order status:", oldStatus);

        // Users can only mark orders as received if they are in 'shipped' status
        if (oldStatus !== 'shipped') {
            return res.status(400).json({ 
                message: `Order must be shipped before it can be marked as received. Current status: ${oldStatus}`,
                currentStatus: oldStatus
            });
        }

        // When status is "received", automatically set payment_status to "paid"
        const newPaymentStatus = 'paid';

        // Update order status and payment status
        const updateQuery = "UPDATE orders SET status = ?, payment_status = ? WHERE id = ?";
        const updateValues = [status, newPaymentStatus, orderId];

        console.log("Updating order with query:", updateQuery);
        console.log("Values:", updateValues);

        db.query(updateQuery, updateValues, (err, updateResult) => {
            if (err) {
                console.error("Database error updating order status:", err);
                console.error("SQL Error:", err.sqlMessage);
                
                // Check if error is due to invalid status value
                if (err.code === 'WARN_DATA_TRUNCATED' || err.errno === 1265 || err.sqlMessage?.includes('Data truncated')) {
                    return res.status(500).json({ 
                        message: "Database schema error: The 'status' column does not support 'received' value. Please run the UPDATE_ORDERS_STATUS.sql migration script to update the database schema.",
                        error: err.message,
                        sqlError: err.sqlMessage || err.message,
                        fix: "Run: ALTER TABLE orders MODIFY COLUMN status ENUM('pending', 'shipped', 'received', 'cancelled', 'delivered') DEFAULT 'pending';"
                    });
                }
                
                return res.status(500).json({ 
                    message: "Failed to update order status", 
                    error: err.message,
                    sqlError: err.sqlMessage || err.message
                });
            }

            console.log("Update successful. Affected rows:", updateResult.affectedRows);

            // Log the status change in order_log (if table exists)
            const logQuery = `
                INSERT INTO order_log (order_id, user_id, old_status, new_status, changed_by_user_id, notes)
                VALUES (?, ?, ?, ?, ?, ?)
            `;
            const notes = 'Order marked as received by user. Payment automatically set to paid.';
            db.query(logQuery, [orderId, userId, oldStatus, status, userId, notes], (err, logResult) => {
                if (err) {
                    console.error("Database error logging order status change:", err);
                    // Don't fail the update if logging fails - order_log table might not exist
                }
            });

            // Log in audit log
            logAuditEvent(
                'order_status_updated',
                userId,
                userId,
                orderId,
                `Order ${orderId} marked as received by user`,
                { orderId, oldStatus, newStatus: status },
                req
            );

            return res.json({ 
                message: "Order marked as received successfully",
                orderId: orderId,
                newStatus: status,
                paymentStatus: newPaymentStatus,
                paymentAutoUpdated: true
            });
        });
    });
});

// Admin endpoint to update order status (can set to shipped)
app.put("/orders/:orderId/status/admin", checkAdmin, (req, res) => {
    const orderId = req.params.orderId;
    const { status } = req.body;
    const adminUserId = req.headers['user-id'] || req.body.userId;

    if (!status) {
        return res.status(400).json({ message: "Status is required" });
    }

    // Admin can set status to: pending, shipped, received, cancelled
    const validStatuses = ['pending', 'shipped', 'received', 'cancelled'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ 
            message: `Invalid status. Valid statuses are: ${validStatuses.join(', ')}` 
        });
    }

    // Verify the order exists
    const verifyQuery = "SELECT id, user_id, status as current_status, payment_status FROM orders WHERE id = ?";
    db.query(verifyQuery, [orderId], (err, orderData) => {
        if (err) {
            console.error("Database error verifying order:", err);
            return res.status(500).json({ message: "Failed to verify order", error: err.message });
        }

        if (orderData.length === 0) {
            return res.status(404).json({ message: "Order not found" });
        }

        const order = orderData[0];
        const oldStatus = order.current_status;
        const currentPaymentStatus = order.payment_status || 'pending';

        // If status is "received", automatically set payment_status to "paid"
        let newPaymentStatus = currentPaymentStatus;
        let shouldUpdatePayment = false;
        if (status === 'received') {
            newPaymentStatus = 'paid';
            shouldUpdatePayment = true;
        }

        // Update order status and payment status if needed
        const updateQuery = shouldUpdatePayment
            ? "UPDATE orders SET status = ?, payment_status = ? WHERE id = ?"
            : "UPDATE orders SET status = ? WHERE id = ?";
        
        const updateValues = shouldUpdatePayment
            ? [status, newPaymentStatus, orderId]
            : [status, orderId];

        db.query(updateQuery, updateValues, (err, updateResult) => {
            if (err) {
                console.error("Database error updating order status:", err);
                return res.status(500).json({ 
                    message: "Failed to update order status", 
                    error: err.message
                });
            }

            // Log the status change in order_log (if table exists)
            const logQuery = `
                INSERT INTO order_log (order_id, user_id, old_status, new_status, changed_by_user_id, notes)
                VALUES (?, ?, ?, ?, ?, ?)
            `;
            const notes = `Status changed from ${oldStatus} to ${status} by admin`;
            db.query(logQuery, [orderId, order.user_id || null, oldStatus, status, adminUserId, notes], (err, logResult) => {
                if (err) {
                    console.error("Database error logging order status change:", err);
                    // Don't fail the update if logging fails
                }
            });

            // Log in audit log
            logAuditEvent(
                'order_status_updated',
                adminUserId,
                order.user_id || null,
                orderId,
                `Order ${orderId} status changed from ${oldStatus} to ${status} by admin`,
                { orderId, oldStatus, newStatus: status },
                req
            );

            return res.json({ 
                message: "Order status updated successfully",
                orderId: orderId,
                newStatus: status,
                paymentStatus: shouldUpdatePayment ? newPaymentStatus : currentPaymentStatus,
                paymentAutoUpdated: shouldUpdatePayment
            });
        });
    });
});

// Update payment status (admin only, for delivered products)
app.put("/orders/:orderId/payment-status", checkAdmin, (req, res) => {
    const orderId = req.params.orderId;
    const { payment_status } = req.body;
    const adminUserId = req.headers['user-id'] || req.body.userId;

    if (!payment_status) {
        return res.status(400).json({ message: "Payment status is required" });
    }

    if (payment_status !== 'paid' && payment_status !== 'pending') {
        return res.status(400).json({ message: "Payment status must be either 'paid' or 'pending'" });
    }

    // Verify the order exists and is delivered
    const verifyQuery = "SELECT id, user_id, status, payment_status FROM orders WHERE id = ?";
    db.query(verifyQuery, [orderId], (err, orderData) => {
        if (err) {
            console.error("Database error verifying order:", err);
            return res.status(500).json({ message: "Failed to verify order", error: err.message });
        }

        if (orderData.length === 0) {
            return res.status(404).json({ message: "Order not found" });
        }

        const order = orderData[0];
        
        // Only allow updating payment status for delivered products
        if (order.status !== 'delivered' && order.status !== 'received') {
            return res.status(400).json({ 
                message: "Payment status can only be updated for delivered products",
                currentStatus: order.status
            });
        }

        const oldPaymentStatus = order.payment_status;

        // Update payment status
        const updateQuery = "UPDATE orders SET payment_status = ? WHERE id = ?";
        db.query(updateQuery, [payment_status, orderId], (err, updateResult) => {
            if (err) {
                console.error("Database error updating payment status:", err);
                return res.status(500).json({ message: "Failed to update payment status", error: err.message });
            }

            // Log the payment status change in order_log (if table exists)
            const logQuery = `
                INSERT INTO order_log (order_id, user_id, old_status, new_status, changed_by_user_id, notes)
                VALUES (?, ?, ?, ?, ?, ?)
            `;
            const notes = `Payment status changed from ${oldPaymentStatus} to ${payment_status} by admin`;
            db.query(logQuery, [orderId, order.user_id || null, order.status, order.status, adminUserId, notes], (err, logResult) => {
                if (err) {
                    console.error("Database error logging payment status change:", err);
                    // Don't fail the update if logging fails - order_log table might not exist
                }
            });

            // Log in audit log
            logAuditEvent(
                'payment_status_updated',
                adminUserId,
                order.user_id || null,
                orderId,
                `Payment status updated for order ${orderId}: ${oldPaymentStatus} → ${payment_status}`,
                { orderId, oldPaymentStatus, newPaymentStatus: payment_status },
                req
            );

            return res.json({ 
                message: "Payment status updated successfully",
                orderId: orderId,
                oldPaymentStatus: oldPaymentStatus,
                newPaymentStatus: payment_status
            });
        });
    });
});

app.listen(8800, ()=>{
    console.log("connected to backend")
})