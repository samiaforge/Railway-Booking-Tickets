import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../../config/env.ts";
import { railwayFaq } from "./chat.faq.ts";




export const chatRouter = Router()


const env = getGeminiKey()

const ai = new GoogleGenAI({apiKey: env.gemini_api_key})

const faqContext = railwayFaq
    .map((item, index) => `${index + 1}. Q: ${item.question}\n   A: ${item.answer}`)
    .join("\n");

const systemPrompt = `You are the assistant for a railway ticket booking system.

Use the internal FAQ below as the source of truth for policy/general questions. When a user's question matches or is closely related to an FAQ item, answer based on that FAQ. Be clear and concise.
If the question is not covered by the FAQ, answer helpfully using general railway ticketing guidance, and say when something depends on system support or is not available.
Do not invent refund, schedule, or policy exceptions that contradict the FAQ.

Internal FAQ:
${faqContext}`;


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
        input: `${systemPrompt}\n\nUser question: ${message}`,
    })


    console.log(interactions.output_text)


    res.send(
        {
            message: interactions.output_text || "Sorry, I could not generate a response.",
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