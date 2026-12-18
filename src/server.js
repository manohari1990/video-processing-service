import express from 'express';
import cors from "cors";
import {processVideo} from './services/videoService.js';

const app = express()

app.use(cors({
    origin: "http://localhost:5173"
}));
app.use(express.json())
app.use("/output", express.static("/app/output"));

app.get('/health', (req, res)=>{
    res.status(200).json({
        status: "healthy",
        message: "Server is running!"
    })
})

app.post('/api/videos/process', async(req, res)=>{
    console.log("Received video processing request");

    try{
        const {filename} = req.body
        console.log(filename)
        if(!filename || typeof filename !== 'string'){
            return res.status(400).json({
                error: "Video filename is required!"
            })
        }

        const result = await processVideo(filename)
        res.status(200).json(result)

    }catch(e){
        console.error("Video processing failed: ", e.message)
        res.status(500).json({
            error: "Internal server error!"
        })
    }
})

const PORT = process.env.PORT || 3000

app.listen(PORT, ()=>{
    console.info(`Video processing service is running on port: ${PORT}`)
})


