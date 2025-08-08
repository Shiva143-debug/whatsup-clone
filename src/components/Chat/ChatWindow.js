import React, { useState, useEffect, useRef } from 'react';
import { Card, Form, Button, Spinner, Alert } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { messagesAPI } from '../../services/api';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import moment from 'moment';

const ChatWindow = ({ selectedUser }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  
  const messagesEndRef = useRef(null);
  const { user: currentUser } = useAuth();
  const { socket, sendMessage, startTyping, stopTyping, markMessagesAsRead, typingUsers, onlineUsers } = useSocket();

  // Load messages when user is selected
  useEffect(() => {
    if (selectedUser) {
      loadMessages();
      // Mark messages as read when opening chat
      markMessagesAsRead(selectedUser.id);
    }
  }, [selectedUser, markMessagesAsRead]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      if (
        (message.sender_id === selectedUser?.id && message.receiver_id === currentUser?.id) ||
        (message.sender_id === currentUser?.id && message.receiver_id === selectedUser?.id)
      ) {
        setMessages(prev => [...prev, message]);
        
        // Mark as read if it's from the selected user
        if (message.sender_id === selectedUser?.id) {
          markMessagesAsRead(selectedUser.id);
        }
      }
    };

    const handleMessageSent = (message) => {
      if (message.receiver_id === selectedUser?.id) {
        setMessages(prev => [...prev, message]);
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('message_sent', handleMessageSent);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('message_sent', handleMessageSent);
    };
  }, [socket, selectedUser, currentUser, markMessagesAsRead]);

  // Auto scroll to bottom
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    if (!selectedUser) return;

    try {
      setLoading(true);
      setError(null);
      const response = await messagesAPI.getMessages(selectedUser.id);
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Error loading messages:', error);
      setError('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !selectedUser) return;

    const messageText = newMessage.trim();
    setNewMessage('');
    
    // Stop typing indicator
    if (isTyping) {
      stopTyping(selectedUser.id);
      setIsTyping(false);
    }

    // Send message via socket
    sendMessage(selectedUser.id, messageText);
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setNewMessage(value);

    if (!selectedUser) return;

    // Handle typing indicator
    if (value.trim() && !isTyping) {
      setIsTyping(true);
      startTyping(selectedUser.id);
    }

    // Clear existing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    // Set new timeout to stop typing
    const timeout = setTimeout(() => {
      if (isTyping) {
        setIsTyping(false);
        stopTyping(selectedUser.id);
      }
    }, 1000);

    setTypingTimeout(timeout);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  // Group messages by date
  const groupMessagesByDate = (messages) => {
    const groups = {};
    messages.forEach(message => {
      const date = moment(message.created_at).format('YYYY-MM-DD');
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    });
    return groups;
  };

  const formatDateHeader = (date) => {
    const today = moment().format('YYYY-MM-DD');
    const yesterday = moment().subtract(1, 'day').format('YYYY-MM-DD');
    
    if (date === today) return 'Today';
    if (date === yesterday) return 'Yesterday';
    return moment(date).format('MMMM D, YYYY');
  };

  if (!selectedUser) {
    return (
      <div className="chat-window h-100 d-flex align-items-center justify-content-center bg-light">
        <div className="text-center">
          <i className="fas fa-comments fa-4x text-muted mb-3"></i>
          <h4 className="text-muted">Select a user to start chatting</h4>
          <p className="text-muted">Choose someone from the sidebar to begin a conversation</p>
        </div>
      </div>
    );
  }

  const isUserOnline = onlineUsers.has(selectedUser.id);
  const isUserTyping = typingUsers.has(selectedUser.id);
  const messageGroups = groupMessagesByDate(messages);

  return (
    <div className="chat-window h-100 d-flex flex-column">
      {/* Chat Header */}
      <Card.Header className="chat-header bg-success text-white p-3">
        <div className="d-flex align-items-center">
          <img src={selectedUser.avatar_url || `https://i.pravatar.cc/40?u=${selectedUser.email}`} alt={selectedUser.username} className="rounded-circle me-3" width="40"
            height="40"
          />
          <div className="flex-grow-1">
            <h6 className="mb-0 fw-bold">{selectedUser.username}</h6>
            <small className="opacity-75">
              {isUserTyping ? (
                <span>
                  <i className="fas fa-circle text-warning me-1" style={{ fontSize: '8px' }}></i>
                  typing...
                </span>
              ) : isUserOnline ? (
                <span>
                  <i className="fas fa-circle text-success me-1" style={{ fontSize: '8px' }}></i>
                  online
                </span>
              ) : (
                `last seen ${moment(selectedUser.last_seen).fromNow()}`
              )}
            </small>
          </div>
        </div>
      </Card.Header>

      {/* Messages Area */}
      <div className="chat-messages flex-grow-1 overflow-auto p-3">
        {loading ? (
          <div className="text-center p-4">
            <Spinner animation="border" variant="success" />
            <p className="mt-2 text-muted">Loading messages...</p>
          </div>
        ) : error ? (
          <Alert variant="danger">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
            <Button variant="outline-danger" size="sm" className="ms-2" onClick={loadMessages}>
              Retry
            </Button>
          </Alert>
        ) : Object.keys(messageGroups).length === 0 ? (
          <div className="text-center p-4">
            <i className="fas fa-comment-dots fa-2x text-muted mb-2"></i>
            <p className="text-muted">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          Object.entries(messageGroups).map(([date, dateMessages]) => (
            <div key={date}>
              {/* Date Header */}
              <div className="text-center my-3">
                <span className="badge bg-light text-dark px-3 py-1">
                  {formatDateHeader(date)}
                </span>
              </div>
              
              {/* Messages for this date */}
              {dateMessages.map((message, index) => (
                <MessageBubble key={message.id} message={message} isOwn={message.sender_id === currentUser?.id}
                  showAvatar={index === 0 || dateMessages[index - 1].sender_id !== message.sender_id}
                />
              ))}
            </div>
          ))
        )}
        
        {/* Typing indicator */}
        {isUserTyping && (
          <div className="d-flex align-items-center mb-2">
            <img src={selectedUser.avatar_url || `https://i.pravatar.cc/30?u=${selectedUser.email}`} alt={selectedUser.username} className="rounded-circle me-2" width="30" height="30"/>
            <div className="typing-indicator bg-light rounded-pill px-3 py-2">
              <div className="typing-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <Card.Footer className="chat-input p-3 bg-light">
        <ChatInput
          newMessage={newMessage}
          setNewMessage={setNewMessage}
          onSendMessage={handleSendMessage}
          onInputChange={handleInputChange}
          onKeyPress={handleKeyPress}
          loading={loading}
        />
      </Card.Footer>
    </div>
  );
};

export default ChatWindow;