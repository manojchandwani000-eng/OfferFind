import { Router } from "express";
import { z } from "zod";
import { generateToken, hashPassword, verifyPassword, authenticateToken, AuthRequest } from "./auth";
import { storage } from "./storage";

const router = Router();

// Validation schemas
const signupSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional(),
  userType: z.enum(["customer", "merchant", "admin"]).default("customer"),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email format"),
});

const resetPasswordSchema = z.object({
  token: z.string(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// Signup endpoint
router.post("/signup", async (req, res) => {
  try {
    const validatedData = signupSchema.parse(req.body);
    
    // Check if user already exists
    const existingUser = await storage.getUserByEmail(validatedData.email);
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    // Hash password
    const hashedPassword = await hashPassword(validatedData.password);

    // Create user
    const newUser = await storage.createUser({
      ...validatedData,
      password: hashedPassword,
      isVerified: false,
    });

    // Generate token
    const token = generateToken(newUser.id, newUser.email!, newUser.userType!);

    // Return user without password
    const { password, ...userWithoutPassword } = newUser;
    
    res.status(201).json({
      message: "User created successfully",
      user: userWithoutPassword,
      token,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    console.error("Signup error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const validatedData = loginSchema.parse(req.body);

    // Find user by email
    const user = await storage.getUserByEmail(validatedData.email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Verify password
    const isValidPassword = await verifyPassword(validatedData.password, user.password!);
    if (!isValidPassword) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Update last login
    await storage.updateUserLastLogin(user.id);

    // Generate token
    const token = generateToken(user.id, user.email!, user.userType!);

    // Return user without password
    const { password, ...userWithoutPassword } = user;

    res.json({
      message: "Login successful",
      user: userWithoutPassword,
      token,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get current user profile
router.get("/profile", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const user = await storage.getUserById(req.user!.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update user profile
router.put("/profile", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const updateSchema = z.object({
      name: z.string().min(2).optional(),
      phone: z.string().optional(),
      location: z.string().optional(),
      preferences: z.record(z.any()).optional(),
      notificationPreferences: z.record(z.boolean()).optional(),
    });

    const validatedData = updateSchema.parse(req.body);
    
    const updatedUser = await storage.updateUser(req.user!.id, validatedData);
    const { password, ...userWithoutPassword } = updatedUser;
    
    res.json({
      message: "Profile updated successfully",
      user: userWithoutPassword,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    console.error("Profile update error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Change password
router.post("/change-password", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const changePasswordSchema = z.object({
      currentPassword: z.string(),
      newPassword: z.string().min(6, "Password must be at least 6 characters"),
    });

    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    
    // Get current user
    const user = await storage.getUserById(req.user!.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password
    const isValidPassword = await verifyPassword(currentPassword, user.password!);
    if (!isValidPassword) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);
    
    // Update password
    await storage.updateUser(user.id, { password: hashedNewPassword });

    res.json({ message: "Password changed successfully" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    console.error("Change password error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Logout (client-side token removal, but we can log it)
router.post("/logout", authenticateToken, async (req: AuthRequest, res) => {
  // In a real app, you might want to blacklist the token
  // For now, just return success as token removal happens client-side
  res.json({ message: "Logged out successfully" });
});

// Forgot password (placeholder - would need email service)
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    
    const user = await storage.getUserByEmail(email);
    if (!user) {
      // Don't reveal if user exists or not for security
      return res.json({ message: "If the email exists, a reset link has been sent" });
    }

    // TODO: Implement email service and reset token logic
    // For now, just return success message
    res.json({ message: "If the email exists, a reset link has been sent" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    console.error("Forgot password error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;