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

app.post("/register", (req, res) => {
    const q = "INSERT INTO users (`email`, `username`, `password`, `contact_number`, `home_address`) VALUES (?, ?, ?, ?, ?)";
    const values = [
        req.body.email,
        req.body.username,
        req.body.password,
        req.body.contactNumber,
        req.body.homeAddress,
    ];

    db.query(q, values, (err, data) => {
        if (err) {
            console.error("Database error on user registration:", err);
            return res.status(500).json(err);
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

app.listen(8800, ()=>{
    console.log("connected to backend")
})