import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../../config/env.ts";




export const chatRouter = Router()


const env = getGeminiKey()

const ai = new GoogleGenAI({apiKey: env.gemini_api_key})


chatRouter.get('/general', async(req,res) =>{

    const interactions = await ai.interactions.create({
        model: env.gemini_model || "",
        input: 'How earth rotates'
    })


    console.log(interactions.output_text)


    res.send(
        {
            message: interactions.output_text
        }
    )

})


chatRouter.post('/general', async(req,res) =>{

    const message = req.body?.message || req.body?.text;

    if (!message || typeof message !== "string") {
        res.status(400).send({ message: "message is required" });
        return;
    }

    const interactions = await ai.interactions.create({
        model: env.gemini_model || "",
        input: message
    })


    console.log(interactions.output_text)


    res.send(
        {
            message: interactions.output_text
        }
    )

})


chatRouter.get('/stream', async(req,res) =>{
    res.setHeader('Content-Type', 'text/plain');


    const stream = await ai.interactions.create({
        model: env.gemini_model || "",
        input: 'explain in one line: is potato fries healthy or not',
        stream: true
    })

    for await (const event of stream){
        console.log(event)
    }

    console.log('streaming completed')
    res.end()

})