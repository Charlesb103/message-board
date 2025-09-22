const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function() {
  const testBoard = 'testboard';
  let testThreadId = '';
  let testReplyId = '';

  test('Creating a new thread: POST /api/threads/{board}', function(done) {
    const threadData = {
      text: 'This is a test thread',
      delete_password: 'password123'
    };
    
    chai.request(server)
      .post(`/api/threads/${testBoard}`)
      .set('Content-Type', 'application/json')
      .send(threadData)
      .end(function(err, res) {
        assert.equal(res.status, 201);
        assert.property(res.body, 'message');
        assert.include(res.body.message, 'successfully');
        assert.property(res.body, 'thread');
        testThreadId = res.body.thread._id;
        done();
      });
  });

  test('Viewing the 10 most recent threads with 3 replies each: GET /api/threads/{board}', function(done) {
    chai.request(server)
      .get(`/api/threads/${testBoard}`)
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.isAtMost(res.body.length, 10);
        
        if (res.body.length > 0) {
          testThreadId = res.body[0]._id;
        }
        
        done();
      });
  });


  test('Deleting thread with wrong password: DELETE /api/threads/{board}', function(done) {
    if (!testThreadId) {
      this.skip();
    }
    
    const deleteData = {
      thread_id: testThreadId,
      delete_password: 'wrongpassword'
    };
    
    chai.request(server)
      .delete(`/api/threads/${testBoard}`)
      .send(deleteData)
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  test('Deleting thread with correct password: DELETE /api/threads/{board}', function(done) {
    const threadData = {
      text: 'Thread to be deleted',
      delete_password: 'correctpassword'
    };
    
    chai.request(server)
      .post(`/api/threads/${testBoard}`)
      .set('Content-Type', 'application/json')
      .send(threadData)
      .end(function(err, res) {
        assert.equal(res.status, 201);
        
        const threadToDelete = res.body.thread;
        
        const deleteData = {
          thread_id: threadToDelete._id,
          delete_password: 'correctpassword'
        };
        
        chai.request(server)
          .delete(`/api/threads/${testBoard}`)
          .send(deleteData)
          .end(function(err, res) {
            assert.equal(res.status, 200);
            assert.equal(res.text, 'success');
            done();
          });
      });
  });

  test('Reporting thread: PUT /api/threads/{board}', function(done) {
    if (!testThreadId) {
      this.skip();
    }
    
    const reportData = {
      thread_id: testThreadId
    };
    
    chai.request(server)
      .put(`/api/threads/${testBoard}`)
      .send(reportData)
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'reported');
        done();
      });
  });

  test('Creating reply: POST /api/replies/{board}', function(done) {
    if (!testThreadId) {
      this.skip();
    }
    
    const replyData = {
      thread_id: testThreadId,
      text: 'This is a test reply',
      delete_password: 'replypassword123'
    };
    
    chai.request(server)
      .post(`/api/replies/${testBoard}`)
      .set('Content-Type', 'application/json')
      .send(replyData)
      .end(function(err, res) {
        assert.equal(res.status, 201);
        assert.property(res.body, 'message');
        assert.include(res.body.message, 'successfully');
        assert.property(res.body, 'reply');
        testReplyId = res.body.reply._id;
        done();
      });
  });

  test('Viewing single thread: GET /api/replies/{board}', function(done) {
    if (!testThreadId) {
      this.skip();
    }
    
    chai.request(server)
      .get(`/api/replies/${testBoard}`)
      .query({ thread_id: testThreadId })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.isObject(res.body);
        assert.property(res.body, '_id');
        assert.property(res.body, 'text');
        assert.property(res.body, 'replies');
        assert.isArray(res.body.replies);
        
        if (res.body.replies.length > 0) {
          testReplyId = res.body.replies[0]._id;
        }
        
        done();
      });
  });

  test('Deleting reply with wrong password: DELETE /api/replies/{board}', function(done) {
    if (!testReplyId) {
      this.skip();
    }
    
    const deleteData = {
      thread_id: testThreadId,
      reply_id: testReplyId,
      delete_password: 'wrongpassword'
    };
    
    chai.request(server)
      .delete(`/api/replies/${testBoard}`)
      .send(deleteData)
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  test('Deleting reply with correct password: DELETE /api/replies/{board}', function(done) {
    if (!testThreadId) {
      this.skip();
    }
    
    const replyData = {
      thread_id: testThreadId,
      text: 'Reply to be deleted',
      delete_password: 'correctreplypassword'
    };
    
    chai.request(server)
      .post(`/api/replies/${testBoard}`)
      .set('Content-Type', 'application/json')
      .send(replyData)
      .end(function(err, res) {
        assert.equal(res.status, 201);
        
        const replyToDelete = res.body.reply;
        
        const deleteData = {
          thread_id: testThreadId,
          reply_id: replyToDelete._id,
          delete_password: 'correctreplypassword'
        };
        
        chai.request(server)
          .delete(`/api/replies/${testBoard}`)
          .send(deleteData)
          .end(function(err, res) {
            assert.equal(res.status, 200);
            assert.equal(res.text, 'success');
            done();
          });
      });
  });

  test('Reporting reply: PUT /api/replies/{board}', function(done) {
    if (!testReplyId) {
      this.skip();
    }
    
    const reportData = {
      thread_id: testThreadId,
      reply_id: testReplyId
    };
    
    chai.request(server)
      .put(`/api/replies/${testBoard}`)
      .send(reportData)
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.text, 'reported');
        done();
      });
  });
});
