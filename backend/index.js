import express from "express"
import mysql from "mysql2"
import cors from 'cors'
const app= express()    

const db= mysql.createConnection({
    host:"localhost",
    user:"root",
    password:"admin",
    database:"marketplace"

})

app.use(express.json())
app.use(cors())

app.get("/", (req, res)=>{
    res.json("hello, this is the backend ")
})
 
app.get("/Shoes", (req, res)=>{
    const q="SELECT * FROM shoes"
    db.query(q,(err, data )=>{
        if(err) return res.json(err)
            return res.json(data)
    })
})

app.post("/Shoes", (req, res) => {
    console.log("Received POST request for /Shoes");
    console.log("Request body:", req.body);

    // Get all current IDs to find the next available one
    const getIdsQuery = "SELECT id FROM shoes ORDER BY id ASC";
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

        const insertQuery = "INSERT INTO shoes (`id`, `prod_name`, `prod_description`, `image`, `price`) VALUES (?, ?, ?, ?, ?)";
        const values = [
            newId,
            req.body.prod_name,
            req.body.prod_description,
            req.body.image,
            req.body.price
        ];

        db.query(insertQuery, values, (err, data) => {
            if (err) {
                console.error("Database error on insert:", err);
                return res.status(500).json(err);
            }
            console.log("Database insert successful:", data);
            return res.status(201).json({ message: "Successfully executed", insertedId: newId });
        });
    });
});

app.get("/Shoes/:id", (req, res) => {
    const shoeId = req.params.id;
    const q = "SELECT * FROM shoes WHERE id = ?";

    db.query(q, [shoeId], (err, data) => {
        if (err) return res.json(err);
        return res.json(data);
    });
});

app.put("/Shoes/:id", (req, res)=>{
    const shoeId = req.params.id;
    const q = "UPDATE shoes SET `prod_name`=?, `prod_description`=?, `image`=?, `price`=? WHERE id = ?";
    const values = [
        req.body.prod_name,
        req.body.prod_description,
        req.body.image,
        req.body.price,
    ];

    db.query(q, [...values, shoeId], (err, data)=>{
        if(err) return res.json(err);
        return res.json("Shoe has been updated successfully");
    })
})

app.delete("/Shoes/:id", (req, res) => {
    const shoeId = req.params.id;
    const q = "DELETE FROM shoes WHERE id = ?";

    db.query(q, [shoeId], (err, data) => {
        if (err) return res.send(err);
        return res.json("Shoe has been deleted successfully.");
    });
});

app.put("/Shoes/:id", (req, res) => {
    const shoeId = req.params.id;
    const q = "UPDATE shoes SET `prod_name`= ?, `prod_description`= ?, `image`= ?, `price`= ? WHERE id = ?";

    const values = [
        req.body.prod_name,
        req.body.prod_description,
        req.body.image,
        req.body.price,
    ];

    db.query(q, [...values, shoeId], (err, data) => {
        if (err) return res.send(err);
        return res.json(data);
    });
});

app.get("/Shoes/:id", (req, res) => {
    const shoeId = req.params.id;
    const q = "SELECT * FROM shoes WHERE id = ?";

    db.query(q, [shoeId], (err, data) => {
        if (err) return res.json(err);
        return res.json(data);
    });
});

app.listen(8800, ()=>{
    console.log("connected to backend")
})