const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const { generateToken } = require('../utils/jwt');

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { username, email, password, displayName } = req.body;

  // Check if user exists
  const userExists = await User.findOne({
    $or: [{ email }, { username }],
  });

  if (userExists) {
    res.status(400);
    throw new Error(
      userExists.email === email
        ? 'Email already registered'
        : 'Username already taken'
    );
  }

  // Create user
  const user = await User.create({
    username,
    email,
    password,
    displayName: displayName || username,
  });

  if (user) {
    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        profileUrl: user.profileUrl,
        token: generateToken(user._id),
      },
    });
  } else {
    res.status(400);
    throw new Error('Invalid user data');
  }
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Check for user email
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  // Check if user is active
  if (!user.isActive) {
    res.status(401);
    throw new Error('Account is deactivated');
  }

  // Check password
  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  // Update last active
  user.lastActive = Date.now();
  await user.save();

  res.json({
    success: true,
    data: {
      _id: user._id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      avatar: user.avatar,
      bio: user.bio,
      profileUrl: user.profileUrl,
      allowAnonymous: user.allowAnonymous,
      allowMessages: user.allowMessages,
      unreadCount: user.unreadCount,
      token: generateToken(user._id),
    },
  });
});

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  res.json({
    success: true,
    data: {
      _id: user._id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      avatar: user.avatar,
      bio: user.bio,
      profileUrl: user.profileUrl,
      isPublic: user.isPublic,
      allowAnonymous: user.allowAnonymous,
      allowMessages: user.allowMessages,
      socialLinks: user.socialLinks,
      messageCount: user.messageCount,
      unreadCount: user.unreadCount,
      lastActive: user.lastActive,
      createdAt: user.createdAt,
    },
  });
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const { displayName, bio, avatar, isPublic, allowAnonymous, allowMessages, socialLinks } = req.body;

  const user = await User.findById(req.user._id);

  if (user) {
    user.displayName = displayName || user.displayName;
    user.bio = bio !== undefined ? bio : user.bio;
    user.avatar = avatar || user.avatar;
    user.isPublic = isPublic !== undefined ? isPublic : user.isPublic;
    user.allowAnonymous = allowAnonymous !== undefined ? allowAnonymous : user.allowAnonymous;
    user.allowMessages = allowMessages !== undefined ? allowMessages : user.allowMessages;
    
    if (socialLinks) {
      user.socialLinks = { ...user.socialLinks, ...socialLinks };
    }

    const updatedUser = await user.save();

    res.json({
      success: true,
      data: updatedUser,
    });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});

// @desc    Change password
// @route   PUT /api/auth/password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Check current password
  const isMatch = await user.comparePassword(currentPassword);

  if (!isMatch) {
    res.status(401);
    throw new Error('Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully',
  });
});

// @desc    Check username availability
// @route   GET /api/auth/check-username/:username
// @access  Public
const checkUsername = asyncHandler(async (req, res) => {
  const { username } = req.params;

  const userExists = await User.findOne({ username: username.toLowerCase() });

  res.json({
    success: true,
    data: {
      available: !userExists,
    },
  });
});

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  checkUsername,
};
