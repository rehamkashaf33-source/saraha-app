import User from "../models/user.model.js";

// Upload user profile image
export const uploadImage = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    user.profileImage = req.file.filename;
    await user.save();

    const profileImageUrl = `${req.protocol}://${req.get("host")}/uploads/${user.profileImage}`;

    res.status(200).json({
      message: "Image uploaded successfully",
      profileImage: profileImageUrl,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get user profile
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const profileImageUrl = user.profileImage
      ? `${req.protocol}://${req.get("host")}/uploads/${user.profileImage}`
      : null;

    res.status(200).json({ ...user.toObject(), profileImage: profileImageUrl });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};