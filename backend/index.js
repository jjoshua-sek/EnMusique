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

app.post("/Shoes", (req, res)=>{
    console.log("Received POST request for /Shoes");
    console.log("Request body:", req.body);

    const q="INSERT INTO shoes (`prod_name`, `prod_description`, `image`, `price`) VALUES (?, ?, ?, ?)";
    const values= [
        req.body.prod_name,
        req.body.prod_description,
        req.body.image,
        req.body.price
    ];

    db.query(q, values, (err, data) => {
        if(err) {
            console.error("Database error:", err);
            return res.json(err);
        }
        console.log("Database insert successful:", data);
        return res.json("Successfully executed");
    })
})

app.listen(8800, ()=>{
    console.log("connected to backend")
})