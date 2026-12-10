const express = require('express');
const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const protect = require('../middleware/auth');

const router = express.Router();

// SAVED POSTS
router.get('/saved/posts', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    const posts = await Post.find({
      _id: { $in: user.savedPosts || [] }
    })
      .populate('author', 'name username avatar')
      .populate('comments.user', 'name username avatar')
      .sort({ createdAt: -1 });

    res.json({ posts });
  } catch (error) {
    res.status(500).json({ message: 'Could not load saved posts.' });
  }
});

// SAVE / UNSAVE POST
router.post('/saved/:postId/toggle', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const user = await User.findById(req.user._id);

    const alreadySaved = user.savedPosts.some(
      id => String(id) === String(post._id)
    );

    if (alreadySaved) {
      user.savedPosts.pull(post._id);
    } else {
      user.savedPosts.addToSet(post._id);
    }

    await user.save();

    res.json({
      saved: !alreadySaved,
      message: alreadySaved
        ? 'Post removed from saved posts.'
        : 'Post saved successfully.'
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not save post.' });
  }
});

// USER PROFILE
router.get('/:username', protect, async (req, res) => {
  try {
    const user = await User.findOne({
      username: req.params.username.toLowerCase()
    })
      .select('-password')
      .populate('followers', 'name username')
      .populate('following', 'name username');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const posts = await Post.find({ author: user._id })
      .populate('author', 'name username avatar')
      .sort({ createdAt: -1 });

    res.json({ user, posts });
  } catch (error) {
    res.status(500).json({ message: 'Could not load profile.' });
  }
});

// UPDATE PROFILE
router.put('/profile/me', protect, async (req, res) => {
  try {
    const { name, bio, avatar } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        name: String(name || req.user.name).trim().slice(0, 60),
        bio: String(bio || '').trim().slice(0, 180),
        avatar: String(avatar || '').trim().slice(0, 500)
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ user });
  } catch (error) {
    res.status(400).json({ message: 'Could not update profile.' });
  }
});

// FOLLOW / UNFOLLOW
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === String(req.user._id)) {
      return res.status(400).json({
        message: 'You cannot follow yourself.'
      });
    }

    const target = await User.findById(req.params.id);
    const current = await User.findById(req.user._id);

    if (!target) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const alreadyFollowing = current.following.some(
      id => String(id) === String(target._id)
    );

    if (alreadyFollowing) {
      current.following.pull(target._id);
      target.followers.pull(current._id);
    } else {
      current.following.addToSet(target._id);
      target.followers.addToSet(current._id);

      await Notification.create({
        recipient: target._id,
        sender: current._id,
        type: 'follow',
        message: 'started following you.'
      });
    }

    await Promise.all([current.save(), target.save()]);

    res.json({
      following: !alreadyFollowing,
      followersCount: target.followers.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not update follow status.' });
  }
});

// GET ALL USERS
router.get('/', protect, async (req, res) => {
  try {
    const users = await User.find({
      _id: { $ne: req.user._id }
    })
      .select('name username bio avatar followers')
      .sort({ createdAt: -1 })
      .limit(30);

    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Could not load users.' });
  }
});

module.exports = router;