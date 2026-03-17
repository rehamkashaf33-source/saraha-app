export const validateRegister = (req, res, next) => {

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.json({ message: "All fields required" });
    }

    next();

};