import React from 'react'
import {useState} from 'react'
import axios from 'axios';
import {useNavigate} from 'react-router-dom';

const Add = ()=>{   
    const [album, setAlbum]= useState({
        prod_name:"",
        prod_description:"",
        image:null, // Initialize image as null for file object
        price:null,
        songs:"",
        stock:0
});

const navigate=useNavigate()

const handleChange=(e)=>{
    if (e.target.name === "image") {
        setAlbum((prev) => ({
            ...prev,
            image: e.target.files[0], // Set the file object directly
        }));
    } else {
        setAlbum((prev) => ({
          ...prev,
          [e.target.name]:
            e.target.type === "number" ? Number(e.target.value) : e.target.value,
        }));
    }
};

const handleClick=async e=>{
    e.preventDefault()
    try{
        const formData = new FormData();
        formData.append("prod_name", album.prod_name);
        formData.append("prod_description", album.prod_description);
        formData.append("price", album.price);
        formData.append("songs", JSON.stringify(album.songs.split(',').map(s => s.trim())));
        formData.append("stock", album.stock);
        if (album.image) {
            formData.append("image", album.image); // Append the file object
        }
        
        await axios.post("http://localhost:8800/albums", formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        navigate("/");
    }catch(err){
        console.log(err)
    }
}

console.log(album)
    return(
        <div className='form'>
            <h1> Add New Item</h1>
            <input type ="text" placeholder='name' onChange={handleChange} name = "prod_name"></input>
            <input type ="text" placeholder='description' onChange={handleChange} name = "prod_description"></input>
            <input type ="file" onChange={handleChange} name = "image"></input>
            <input type ="number" placeholder='price' onChange={handleChange} name = "price"></input>
            <input type ="text" placeholder='Songs (comma-separated)' onChange={handleChange} name = "songs"></input>
            <input type ="number" placeholder='Stock' onChange={handleChange} name = "stock"></input>
        <button type="button" onClick={handleClick}>Add</button>
    </div>
    )
}

export default Add