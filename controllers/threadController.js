const Thread = require('../models/Thread');
const Reply = require('../models/Reply');

const createThread = async (req, res) => {
  try {
    const { board } = req.params;
    const { text, delete_password } = req.body;

    if (!text || !delete_password) {
      return res.status(400).json({ error: 'Thread text and password to delete are required' });
    }

    const thread = new Thread({
      board: board,
      text: text,
      delete_password: delete_password
    });

    await thread.save();
    
    // API Call returns JSON, form submission redirects to board
    if (req.get('Content-Type') === 'application/json' || req.get('Accept') === 'application/json') {
      res.status(201).json({ message: 'Thread created successfully', thread });
    } else {
      res.redirect(`/b/${board}/`);
    }
  } catch (error) {
    console.error('Error creating thread:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getThreads = async (req, res) => {
  try {
    const { board } = req.params;

    const threads = await Thread.find({ board: board })
      .sort({ bumped_on: -1 })
      .limit(10)
      .populate({
        path: 'replies',
        options: { limit: 3, sort: { created_on: -1 } },
        select: '-delete_password -reported'
      })
      .select('-delete_password -reported');

    let threadsWithCount = [];
    threads.forEach(thread => {
      threadsWithCount.push({
        ...thread.toObject(),
        replycount: thread.replies ? thread.replies.length : 0
      });
    });

    res.json(threadsWithCount);
  } catch (error) {
    console.error('Error fetching threads:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createReply = async (req, res) => {
  try {
    const { board } = req.params;
    const { thread_id, text, delete_password } = req.body;
    const date = new Date();

    if (!text || !delete_password) {
      return res.status(400).json({ error: 'Reply text and password to delete are required' });
    }

    const reply = new Reply({
      thread: thread_id,
      text: text,
      delete_password: delete_password
    });
    await reply.save();

    const thread = await Thread.findById(thread_id);
    thread.replies.push(reply._id);
    thread.bumped_on = date;
    
    await thread.save();
    
    // API Call returns JSON, form submission redirects to board
    if (req.get('Content-Type') === 'application/json' || req.get('Accept') === 'application/json') {
      res.status(201).json({ message: 'Reply created successfully', reply });
    } else {
      res.redirect(`/b/${board}/${thread_id}`);
    }
  } catch (error) {
    console.error('Error creating reply:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getReplies = async (req, res) => {
  try {
    const { board } = req.params;
    const { thread_id } = req.query;

    if (!thread_id) {
      return res.status(400).json({ error: 'Thread ID is required' });
    }

    const thread = await Thread.findOne({ board: board, _id: thread_id })
      .populate({
        path: 'replies',
        options: { sort: { created_on: 1 } },
        select: '-delete_password -reported'
      })
      .select('-delete_password -reported');

    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }

    res.json(thread);
  } catch (error) {
    console.error('Error fetching replies:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getSingleThread = async (req, res) => {
  try {
    const { board, thread_id } = req.params;

    const thread = await Thread.findOne({ board, _id: thread_id })
      .populate({
        path: 'replies',
        options: { sort: { created_on: 1 } }
      })
      .select('-delete_password -reported');

    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }

    res.json(thread);
  } catch (error) {
    console.error('Error fetching thread:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteThread = async (req, res) => {
  try {
    const { board } = req.params;
    const { thread_id, delete_password } = req.body;

    if (!thread_id || !delete_password) {
      return res.status(400).json({ error: 'Thread ID and password are required' });
    }

    const thread = await Thread.findById(thread_id);
    
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }

    if (thread.delete_password !== delete_password) {
      return res.send('incorrect password');
    }

    await Thread.findByIdAndDelete(thread_id);
    res.send('success');
  } catch (error) {
    console.error('Error deleting thread:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteReply = async (req, res) => {
  try {
    const { board } = req.params;
    const { thread_id, reply_id, delete_password } = req.body;

    if (!thread_id || !reply_id || !delete_password) {
      return res.status(400).json({ error: 'Thread ID, reply ID and password are required' });
    }

    const reply = await Reply.findById(reply_id);
    
    if (!reply) {
      return res.status(404).json({ error: 'Reply not found' });
    }

    if (reply.delete_password !== delete_password) {
      return res.send('incorrect password');
    }

    // Mark reply as deleted
    await Reply.findByIdAndUpdate(reply_id, { text: '[deleted]' });
    res.send('success');
  } catch (error) {
    console.error('Error deleting reply:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const reportThread = async (req, res) => {
  try {
    const { board } = req.params;
    const { thread_id } = req.body;

    if (!thread_id) {
      return res.status(400).json({ error: 'Thread ID is required' });
    }

    const thread = await Thread.findById(thread_id);
    
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }

    thread.reported = true;
    await thread.save();

    res.send('reported');
  } catch (error) {
    console.error('Error reporting thread:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const reportReply = async (req, res) => {
  try {
    const { board } = req.params;
    const { thread_id, reply_id } = req.body;

    if (!thread_id || !reply_id) {
      return res.status(400).json({ error: 'Thread ID and reply ID are required' });
    }

    const reply = await Reply.findById(reply_id);
    
    if (!reply) {
      return res.status(404).json({ error: 'Reply not found' });
    }

    reply.reported = true;
    await reply.save();

    res.send('reported');
  } catch (error) {
    console.error('Error reporting reply:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  createThread,
  getThreads,
  createReply,
  getReplies,
  getSingleThread,
  deleteThread,
  deleteReply,
  reportThread,
  reportReply
};
