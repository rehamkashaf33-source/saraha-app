// controllers/message.controller.js
import Message from "../models/message.model.js";

// send message
export const sendMessage = async (req, res) => {
    const { message, receiverId } = req.body;

    const newMessage = await Message.create({
        message,
        receiverId
    });

    res.json({
        message: "Message sent successfully",
        data: newMessage
    });
};

// get my messages with optional pagination
export const getMyMessages = async (req, res) => {
    const page = parseInt(req.query.page) || 1; // page number from query
    const limit = 5;
    const skip = (page - 1) * limit;

    const messages = await Message.find({ receiverId: req.userId })
        .skip(skip)
        .limit(limit);

    res.json({
        page,
        results: messages.length,
        data: messages
    });
};

// search messages
export const searchMessages = async (req, res) => {
    const { keyword } = req.query;

    const messages = await Message.find({
        receiverId: req.userId,
        message: { $regex: keyword, $options: "i" }
    });

    res.json(messages);
};