import React from 'react'
import {useState} from 'react'
import axios from 'axios';
import {useNavigate} from 'react-router-dom';

const Add = ()=>{   
    const [shoes, setShoes]= useState({
        prod_name:"",
        prod_description:"",
        image:"",
        price:null
});

const navigate=useNavigate()

const handleChange=(e)=>{
    setShoes((prev) => ({
      ...prev,
      [e.target.name]:
        e.target.type === "number" ? Number(e.target.value) : e.target.value,
    }));
};

const handleClick=async e=>{
    e.preventDefault()
    try{
        await axios.post("http://localhost:8800/Shoes", shoes)
        navigate("/")
    }catch(err){
        console.log(err)
    }
}

console.log(shoes)
    return(
        <div className='form'>
            <h1> Add New Item</h1>
            <input type ="text" placeholder='name' onChange={handleChange} name = "prod_name"></input>
            <input type ="text" placeholder='description' onChange={handleChange} name = "prod_description"></input>
            <input type ="text" placeholder='image' onChange={handleChange} name = "image"></input>
            <input type ="number" placeholder='price' onChange={handleChange} name = "price"></input>
        <button type="button" onClick={handleClick}>Add</button>
    </div>
    )
}

export default Add