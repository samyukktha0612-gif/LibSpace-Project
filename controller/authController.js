import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import BlackList from "../models/blackListerToken.js";


const userController = {
  registerUser: async (req, res) => {
    const { name, email, password } = req.body;
    try {
      if (!name || !email || !password) {
        return res.json({
          success: false,
          message: "All details are required...",
        });
      }

      const checkExists = await User.find({ email: email });
      console.log(checkExists);
      if (checkExists.length !== 0) {
        return res.json({
          success: false,
          message: "Account already exists, please login",
        });
      }
      const hashPassword = await bcrypt.hash(password, 10);
      const newUser = new User({
        name,
        email,
        password: hashPassword,
      });
      await newUser.save();

      return res.status(201).json({
        success: true,
        message: "User registered successfully!",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  },
  loginUser: async (req, res) => {
    const { email, password } = req.body;

    console.log("Login attempt:", email);
    try {
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "All fields are required.",
        });
      }
      const existingUser = await User.findOne({ email: email });
      if (!existingUser) {
        return res.status(401).json({
          success: false,
          message: "Account does not exist.",
        });
      }

      const isPasswordValid = await bcrypt.compare(password, existingUser.password);
      if (isPasswordValid) {
        const token = jwt.sign(
          { id: existingUser._id, email: existingUser.email },
          process.env.SECRET_KEY,
          {
            expiresIn: "1h",
          },
        );
        return res.status(200).send({
          msg: "Logged In Successfully",
          token: token,
          user: {
            id: existingUser._id,
            name: existingUser.name,
            email: existingUser.email
          },
        });
      } else {
        return res.status(401).send({ msg: "Invalid credentials" });
      }
    } catch (error) {
      return res.status(500).send({ error: error.message });
    }
  },
  deleteUser: async (req, res) => {
    try {
      const userId = req.user.id;
      let findUser = await User.findById(userId);

      if (!findUser) {
        return res.status(404).send({ msg: "User not found" });
      }

      await User.findByIdAndDelete(userId);
      res.status(200).send({ msg: "User account deleted successfully" });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  },
  logoutUser: async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).send({ msg: "Token required for logout" });
      }
      let token = authHeader.split(" ")[1];
      let blackList = await BlackList.findOne({ token: token });
      if (blackList) {
        return res
          .status(401)
          .send({ msg: "User has already logged out, please login" });
      } else {
        let blackListedToken = new BlackList({
          token: token,
        });
        await blackListedToken.save();
        res.status(200).send({ msg: "User has logged out successfully" });
      }
    } catch (error) {
      res.status(500).send({ error: error.message });
    }
  },
};

export default userController;
