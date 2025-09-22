'use strict';

const { createThread, getThreads, deleteThread, createReply, getReplies, getSingleThread, deleteReply, reportThread, reportReply } = require('../controllers/threadController');

module.exports = function (app) {
  
  app.route('/api/threads/:board')
    .post(createThread)
    .get(getThreads)
    .put(reportThread)
    .delete(deleteThread);
    
  app.route('/api/threads/:board/:thread_id')
    .get(getSingleThread);
    
  app.route('/api/replies/:board')
    .post(createReply)
    .get(getReplies)
    .put(reportReply)
    .delete(deleteReply);

};
