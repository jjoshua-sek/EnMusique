import express from "express"
import mysql from "mysql2"
import cors from 'cors'
import multer from 'multer';
import path from 'path'; // Import path module
import { fileURLToPath } from 'url'; // Import fileURLToPath for ES Modules

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app= express()    

const db= mysql.createConnection({
    host:"localhost",
    user:"root",
    password:"admin",
    database:"marketplace"
})

// Multer storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, '../frontend/public/albumCovers'); // Relative path to save images
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname)); // Unique filename
    }
});

const upload = multer({ storage: storage });

app.use(express.json())
app.use(cors())
// Serve uploaded images from the frontend public folder
app.use('/albumCovers', express.static(path.join(__dirname, '../frontend/public/albumCovers')));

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

        const insertQuery = "INSERT INTO albums (`id`, `prod_name`, `prod_description`, `image`, `price`, `songs`, `stock`) VALUES (?, ?, ?, ?, ?, ?, ?)";
        const values = [
            newId,
            req.body.prod_name,
            req.body.prod_description,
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
            return res.status(201).json({ message: "Successfully executed", insertedId: newId, imagePath: req.file ? `/albumCovers/${req.file.filename}` : null });
        });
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
    // Default role to 'user' if not provided
    const role = req.body.role || 'user';
    const q = "INSERT INTO users (`email`, `username`, `password`, `contact_number`, `home_address`, `role`) VALUES (?, ?, ?, ?, ?, ?)";
    const values = [
        req.body.email,
        req.body.username,
        req.body.password,
        req.body.contactNumber,
        req.body.homeAddress,
        role,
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
    const q = "UPDATE albums SET `prod_name`=?, `prod_description`=?, `image`=?, `price`=?, `songs`=?, `stock`=? WHERE id = ?";
    const values = [
        req.body.prod_name,
        req.body.prod_description,
        req.body.image, // For PUT, image might be a URL or filename if not re-uploading
        req.body.price,
        req.body.songs,
        req.body.stock,
    ];

    db.query(q, [...values, albumId], (err, data)=>{
        if(err) return res.json(err);
        return res.json("Item has been updated successfully");
    })
})

app.delete("/albums/:id", (req, res) => {
    const albumId = req.params.id;
    const q = "DELETE FROM albums WHERE id = ?";

    db.query(q, [albumId], (err, data) => {
        if (err) return res.send(err);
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
            a.stock
        FROM cart c
        JOIN albums a ON c.album_id = a.id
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

app.listen(8800, ()=>{
    console.log("connected to backend")
})