const router = require("express").Router();
const user = require("../model/userModel");

//get al users
router.get("/", async (req, res) => {
  try {
    const users = await user.find();
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({
      message: "Unable to retrieve users",
      error: error.message,
    });
  }
});

// Create a New User
router.post("/create", async (request, response) => {
  try {
    const { email, name, password } = request.body;

    const existingUser = await user.findOne({ email: email });
    if (existingUser) {
      response.status(409).json({
        message: "User with this email already exists",
        success: false,
      });
    }

    const newUser = new user({
      email: email,
      name: name,
      password: password,
    });

    await newUser.save();
    response.status(201).json({
      message: "User Created Successfully",
      success: true,
      user: newUser,
    });
  } catch (error) {
    response.status(500).json({
      message: "Unable to Create User",
      error: error.message,
    });
  }
});

router.put("/update/:id", async (request, response) => {
    try {
        const user = await ser.findById(request.params.id);
        if (!user) {
            response.status(404).json({
                message: "User not found",
                success: false,
            });
        }
        const { email, name, password } = request.body;

        user.email = email;
        user.name = name;
        user.password = password;

        await user.save();
        response.status(200).json({
            message: "User updated successfully",
            success: true,
            user: user,
        });

    } catch (error) {
        response.status(500).json({
            message: "Unable to update user",
            error: error.message,
        });
    }
})

router.delete("/delete/:id", async (request, response) => {
    try {
        await User.findByIdAndDelete(request.params.id);
        response.status(200).json({
            message: "User deleted successfully",
            success: true,
        });
    } catch (error) {
        response.status(500).json({
            message: "Unable to delete user",
            error: error.message,
        });
    }
});

module.exports = router;