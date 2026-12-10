const express = require('express');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const protect = require('../middleware/auth');

const router = express.Router();

const populatePost = query =>
  query
    .populate('author', 'name username avatar')
    .populate('comments.user', 'name username avatar');

router.get('/', protect, async (req, res) => {
  try {
    const posts = await populatePost(
      Post.find().sort({ createdAt: -1 }).limit(100)
    );

    res.json({ posts });
  } catch (error) {
    res.status(500).json({ message: 'Could not load posts.' });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const text = String(req.body.text || '').trim();
    const image = String(req.body.image || '').trim();

    if (!text && !image) {
      return res.status(400).json({
        message: 'Write something or add an image URL.'
      });
    }

    const post = await Post.create({
      author: req.user._id,
      text: text.slice(0, 2000),
      image: image.slice(0, 1000)
    });

    const result = await populatePost(Post.findById(post._id));

    res.status(201).json({ post: result });
  } catch (error) {
    res.status(500).json({ message: 'Could not create post.' });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (String(post.author) !== String(req.user._id)) {
      return res.status(403).json({
        message: 'You can delete only your own posts.'
      });
    }

    await post.deleteOne();

    res.json({ message: 'Post deleted.' });
  } catch (error) {
    res.status(500).json({ message: 'Could not delete post.' });
  }
});

router.post('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const alreadyLiked = post.likes.some(
      id => String(id) === String(req.user._id)
    );

    if (alreadyLiked) {
      post.likes.pull(req.user._id);
    } else {
      post.likes.addToSet(req.user._id);

      if (String(post.author) !== String(req.user._id)) {
        await Notification.create({
          recipient: post.author,
          sender: req.user._id,
          type: 'like',
          message: 'liked your post.',
          post: post._id
        });
      }
    }

    await post.save();

    res.json({
      liked: !alreadyLiked,
      likesCount: post.likes.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not update like.' });
  }
});

router.post('/:id/comments', protect, async (req, res) => {
  try {
    const text = String(req.body.text || '').trim();

    if (!text) {
      return res.status(400).json({
        message: 'Comment cannot be empty.'
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    // Save the ID of the user who is actually logged in.
    post.comments.push({
      user: req.user._id,
      text: text.slice(0, 500)
    });

    await post.save();

    // Notify the post owner when another user comments.
    if (String(post.author) !== String(req.user._id)) {
      await Notification.create({
        recipient: post.author,
        sender: req.user._id,
        type: 'comment',
        message: `commented on your post: "${text.slice(0, 80)}"`,
        post: post._id
      });
    }

    // Populate the actual commenter, not the post owner.
    const result = await populatePost(Post.findById(post._id));

    res.status(201).json({ post: result });
  } catch (error) {
    console.error('Comment error:', error);
    res.status(500).json({ message: 'Could not add comment.' });
  }
});

module.exports = router;