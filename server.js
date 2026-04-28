require('dotenv').config();
const express=require('express');
const app=express();
app.use(express.json());

app.post('/notify',(req,res)=>{
 console.log(req.body);
 res.send("ok");
});

app.listen(3000,()=>console.log("Server running"));
